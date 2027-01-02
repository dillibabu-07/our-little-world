import { useState, useEffect, useCallback } from 'react';
import { Bell, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getPresence, sendHeartbeat, formatDisplayTimestamp } from '../lib/sharedStore';

const ACTIVE_WINDOW_MS = 5 * 60 * 1000; // Consider "here" if active within last 5 minutes
const POLL_INTERVAL_MS = 45 * 1000;

export default function PresenceBar() {
  const { activePerson, authenticated } = useAuth();
  const [presenceList, setPresenceList] = useState([]);
  const [latestActivity, setLatestActivity] = useState(null);
  const [serverTime, setServerTime] = useState(Date.now());
  const [showNotif, setShowNotif] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const sync = useCallback(
    async ({ ping = false } = {}) => {
      if (!authenticated) return;
      setSyncing(true);
      try {
        if (ping) {
          await sendHeartbeat({ person: activePerson });
        }
        const data = await getPresence();
        setPresenceList(data?.presence || []);
        setServerTime(data?.serverTime ? Date.parse(data.serverTime) : Date.now());
        if (data?.latestActivity) {
          setLatestActivity((prev) => {
            if (prev && prev.created_at !== data.latestActivity.created_at) {
              setHasUnread(true);
            }
            return data.latestActivity;
          });
        }
        setError('');
      } catch (err) {
        setError(err?.message || 'Presence sync unavailable');
      } finally {
        setSyncing(false);
      }
    },
    [authenticated, activePerson]
  );

  useEffect(() => {
    if (!authenticated) return;
    sync({ ping: true });

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        sync({ ping: true });
      }
    }, POLL_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        sync({ ping: true });
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authenticated, sync]);

  if (!authenticated) return null;

  const findPerson = (name) => presenceList.find((p) => p.person === name);
  const isOnline = (row) =>
    row?.last_seen_at && serverTime - Date.parse(row.last_seen_at) <= ACTIVE_WINDOW_MS;

  const akka = findPerson('Jaanu Akka');
  const thambi = findPerson('Thambi Dilli');

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-20 -mb-6 relative z-20">
      <div className="scrap-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          {[
            { name: 'Jaanu Akka', label: 'Akka is here 💗', row: akka },
            { name: 'Thambi Dilli', label: 'Thambi is here 💗', row: thambi },
          ].map((p) => {
            const online = isOnline(p.row);
            return (
              <span
                key={p.name}
                className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]"
                title={
                  p.row?.last_seen_at
                    ? `Last seen: ${formatDisplayTimestamp(p.row.last_seen_at)}`
                    : 'Not seen yet'
                }
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    online ? 'bg-emerald-400 animate-pulse' : 'bg-pink-300/70'
                  }`}
                />
                <span className={online ? 'font-semibold text-[var(--text-primary)]' : ''}>
                  {online ? p.label : p.name === 'Jaanu Akka' ? 'Akka away' : 'Thambi away'}
                </span>
              </span>
            );
          })}
          {error && (
            <span className="text-[10px] text-rose-500 hidden sm:inline" title={error}>
              (Sync pending DB setup)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowNotif((v) => !v);
                setHasUnread(false);
              }}
              aria-label="Recent shared activity"
              className="w-8 h-8 rounded-full bg-[var(--bg-soft)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-pink)] cursor-pointer relative"
            >
              <Bell className="w-3.5 h-3.5" />
              {hasUnread && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>
            {showNotif && (
              <div className="absolute right-0 mt-2 w-64 scrap-card p-3.5 z-50 text-left shadow-xl">
                <p className="text-[11px] font-bold text-[var(--accent-pink)] flex items-center gap-1 mb-1.5">
                  <Sparkles className="w-3 h-3" /> Latest Shared Activity
                </p>
                {latestActivity ? (
                  <div className="text-xs text-[var(--text-primary)] space-y-0.5">
                    <p className="font-semibold break-words">{latestActivity.label}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      Added by {latestActivity.added_by} ·{' '}
                      {formatDisplayTimestamp(latestActivity.created_at)}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    No new shared activity yet. Syncs every 45s while tab is open.
                  </p>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => sync({ ping: true })}
            aria-label="Refresh presence and activity"
            title="Updates every 45s while visible (tap to refresh now)"
            className="w-8 h-8 rounded-full bg-[var(--bg-soft)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-pink)] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
