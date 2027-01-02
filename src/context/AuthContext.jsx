import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

const AuthContext = createContext(null);
// Non-sensitive display label preference ("Added by Jaanu Akka" / "Added by Thambi Dilli")
const ACTIVE_PROFILE_KEY = 'olw_active_person_v1';
// Non-sensitive marker ONLY to tell a refreshed active tab apart from a brand-new tab.
// NEVER acts as authentication — the server verifies the signed HttpOnly cookie & 30-min expiry on every request.
const TAB_MARKER_KEY = 'olw_tab_active';

export function AuthProvider({ children }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [supabaseReady, setSupabaseReady] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState('');
  const expiryTimerRef = useRef(null);

  const [activePerson, setActivePersonState] = useState(() => {
    try {
      return localStorage.getItem(ACTIVE_PROFILE_KEY) || 'Thambi Dilli';
    } catch {
      return 'Thambi Dilli';
    }
  });

  const setActivePerson = useCallback((person) => {
    const normalized = person === 'Jaanu Akka' ? 'Jaanu Akka' : 'Thambi Dilli';
    setActivePersonState(normalized);
    try {
      localStorage.setItem(ACTIVE_PROFILE_KEY, normalized);
    } catch {
      // ignore storage errors
    }
  }, []);

  const clearTabMarker = useCallback(() => {
    try {
      sessionStorage.removeItem(TAB_MARKER_KEY);
    } catch {
      // ignore
    }
  }, []);

  const markTabActive = useCallback(() => {
    try {
      sessionStorage.setItem(TAB_MARKER_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const hasTabMarker = useCallback(() => {
    try {
      return sessionStorage.getItem(TAB_MARKER_KEY) === '1';
    } catch {
      return false;
    }
  }, []);

  const invalidateClientSession = useCallback(
    (msg = '') => {
      if (expiryTimerRef.current) {
        clearTimeout(expiryTimerRef.current);
        expiryTimerRef.current = null;
      }
      clearTabMarker();
      setAuthenticated(false);
      setExpiresAt(null);
      if (msg) setSessionMessage(msg);
    },
    [clearTabMarker]
  );

  const checkSession = useCallback(
    async ({ allowAutoRestore = true } = {}) => {
      // On a brand-new tab/window, require PIN authentication again even if another tab has a cookie
      if (allowAutoRestore && !hasTabMarker()) {
        try {
          const res = await fetch('/api/auth/session', { credentials: 'include' });
          if (res.ok) {
            const data = await res.json();
            setSupabaseReady(Boolean(data.supabaseReady));
            setPinConfigured(data.pinConfigured !== false);
          }
        } catch {
          // ignore probe error
        } finally {
          setAuthenticated(false);
          setExpiresAt(null);
          setAuthLoading(false);
        }
        return false;
      }

      try {
        const res = await fetch('/api/auth/session', { credentials: 'include' });
        if (!res.ok) throw new Error('session check failed');
        const data = await res.json();
        setSupabaseReady(Boolean(data.supabaseReady));
        setPinConfigured(data.pinConfigured !== false);

        if (data.authenticated) {
          setAuthenticated(true);
          setExpiresAt(data.expiresAt || null);
          setSessionMessage('');
          return true;
        }
        invalidateClientSession(
          hasTabMarker() ? 'Your 30-minute session expired. Please enter the PIN again. 💗' : ''
        );
        return false;
      } catch {
        setAuthenticated(false);
        setExpiresAt(null);
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [hasTabMarker, invalidateClientSession]
  );

  // Initial mount check
  useEffect(() => {
    checkSession({ allowAutoRestore: true });
  }, [checkSession]);

  // Listen for 401 session-expired events dispatched by sharedStore API requests
  useEffect(() => {
    const onUnauthorized = (ev) => {
      invalidateClientSession(
        ev?.detail?.message || 'Your 30-minute session expired. Please enter the PIN again. 💗'
      );
    };
    window.addEventListener('olw:unauthorized', onUnauthorized);
    return () => window.removeEventListener('olw:unauthorized', onUnauthorized);
  }, [invalidateClientSession]);

  // When returning to an authenticated tab, re-validate against the server immediately
  useEffect(() => {
    if (!authenticated) return;
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        checkSession({ allowAutoRestore: false });
      }
    };
    document.addEventListener('visibilitychange', onFocusOrVisible);
    window.addEventListener('focus', onFocusOrVisible);
    return () => {
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.removeEventListener('focus', onFocusOrVisible);
    };
  }, [authenticated, checkSession]);

  // Gentle expiry re-check timer (server ALWAYS enforces expiry independently)
  useEffect(() => {
    if (expiryTimerRef.current) {
      clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }
    if (!authenticated || !expiresAt) return;
    const msLeft = Math.max(0, expiresAt - Date.now());
    expiryTimerRef.current = setTimeout(() => {
      checkSession({ allowAutoRestore: false });
    }, msLeft + 500);
    return () => {
      if (expiryTimerRef.current) clearTimeout(expiryTimerRef.current);
    };
  }, [authenticated, expiresAt, checkSession]);

  const verifyPin = useCallback(
    async (pin) => {
      let res;
      try {
        res = await fetch('/api/auth/pin', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin }),
        });
      } catch {
        throw new Error('Unable to reach the server right now. Please try again in a moment.');
      }

      const contentType = res.headers.get('content-type') || '';
      const isJson = contentType.includes('application/json');
      const data = isJson ? await res.json().catch(() => ({})) : {};

      if (!res.ok) {
        if (res.status === 401 && data.error) {
          throw new Error(data.error);
        }
        if (res.status === 404 || !isJson) {
          throw new Error(
            'Authentication API is unavailable on this deployment. Please check the server configuration and redeploy.'
          );
        }
        throw new Error(
          data.error ||
            `Server error (${res.status}). Please check Vercel environment variables and try again.`
        );
      }

      markTabActive();
      setAuthenticated(true);
      setExpiresAt(data.expiresAt || null);
      setSupabaseReady(Boolean(data.supabaseReady));
      setSessionMessage('');
      return data;
    },
    [markTabActive]
  );

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    invalidateClientSession('');
  }, [invalidateClientSession]);

  return (
    <AuthContext.Provider
      value={{
        authenticated,
        expiresAt,
        supabaseReady,
        isSupabaseConfigured: supabaseReady,
        pinConfigured,
        authLoading,
        sessionMessage,
        activePerson,
        setActivePerson,
        verifyPin,
        logout,
        checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
