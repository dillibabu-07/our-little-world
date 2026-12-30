import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext(null);
const ACTIVE_PROFILE_KEY = 'olw_active_person_v1';

export function AuthProvider({ children }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [supabaseReady, setSupabaseReady] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);

  // Display label only ("Added by Jaanu Akka" / "Added by Thambi Dilli") — equal permissions for both!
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

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session', { credentials: 'include' });
      if (!res.ok) throw new Error('session check failed');
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setSupabaseReady(Boolean(data.supabaseReady));
      setPinConfigured(data.pinConfigured !== false);
    } catch {
      setAuthenticated(false);
      setSupabaseReady(false);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const verifyPin = useCallback(async (pin) => {
    const res = await fetch('/api/auth/pin', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Oops! That's not the right key to this little world 😅💗");
    }
    setAuthenticated(true);
    setSupabaseReady(Boolean(data.supabaseReady));
    return data;
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authenticated,
        supabaseReady,
        isSupabaseConfigured: supabaseReady,
        pinConfigured,
        authLoading,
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
