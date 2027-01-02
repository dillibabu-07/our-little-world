import { useEffect } from 'react';

/**
 * Automatically refreshes shared Supabase data when:
 * - the user returns to this tab (visibilitychange -> visible)
 * - the browser window regains focus
 * - every `intervalMs` while the tab is visible (for effortless cross-device sync)
 */
export function useVisibilityRefresh(callback, enabled = true, intervalMs = 30000) {
  useEffect(() => {
    if (!enabled || typeof callback !== 'function') return;

    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        callback();
      }
    };

    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('focus', handleVisible);

    const timer =
      intervalMs > 0
        ? setInterval(() => {
            if (document.visibilityState === 'visible') {
              callback();
            }
          }, intervalMs)
        : null;

    return () => {
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('focus', handleVisible);
      if (timer) clearInterval(timer);
    };
  }, [callback, enabled, intervalMs]);
}
