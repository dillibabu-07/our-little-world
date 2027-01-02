import { useState, useEffect, useCallback } from 'react';
import { Lock, Unlock, Hourglass, Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import { listCollection, addCollectionItem, deleteCollectionItem, isUuid } from '../lib/sharedStore';

const CAPSULE_OPEN_DATE = '2027-12-30T00:00:00+05:30';

export default function TimeCapsuleSection() {
  const { activePerson, authenticated } = useAuth();
  const [now, setNow] = useState(Date.now());
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const loadCapsule = useCallback(async () => {
    try {
      const all = await listCollection('future_messages', []);
      setItems(all.filter((x) => x.category === 'time_capsule'));
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load time capsule notes.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) loadCapsule();
  }, [authenticated, loadCapsule]);

  useVisibilityRefresh(loadCapsule, authenticated, 30000);

  const targetMs = new Date(CAPSULE_OPEN_DATE).getTime();
  const diff = Math.max(0, targetMs - now);
  const isUnlocked = diff === 0;

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const created = await addCollectionItem('future_messages', {
        title: title.trim(),
        body: body.trim(),
        category: 'time_capsule',
        target_date: '2027-12-30',
        added_by: activePerson,
      });
      setItems((prev) => [created, ...prev]);
      setTitle('');
      setBody('');
      setNotice('Sealed safely inside the 2027 Time Capsule! ⏳');
      setTimeout(() => setNotice(''), 3500);
    } catch (err) {
      setError(err?.message || 'Could not seal your capsule message.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!isUuid(id)) return;
    setError('');
    try {
      await deleteCollectionItem('future_messages', id);
      setItems((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err?.message || 'Could not remove capsule note.');
    }
  };

  return (
    <section id="time-capsule" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-5xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="opening december 30, 2027"
          title="Our Little Time Capsule ⏳"
          subtitle="Seal messages today and let future Jaanu Akka and Thambi Dilli open them together when the countdown hits zero."
        />

        {/* Countdown */}
        <div className="scrap-card tape-strip p-5 sm:p-8 mb-8 text-center bg-gradient-to-br from-[#FFF8FB] to-[#F4EDFC] dark:from-[#261823] dark:to-[#211930]">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent-pink)] mb-4">
            {isUnlocked ? <Unlock className="w-4 h-4" /> : <Hourglass className="w-4 h-4" />}
            <span>{isUnlocked ? 'The Time Capsule Is Open!' : 'Countdown to December 30, 2027'}</span>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-md mx-auto">
            {[
              { label: 'Days', val: days },
              { label: 'Hours', val: hours },
              { label: 'Mins', val: mins },
              { label: 'Secs', val: secs },
            ].map((u) => (
              <div key={u.label} className="rounded-2xl bg-white/90 dark:bg-[#2E1E2B] p-2.5 sm:p-3 shadow-sm border border-pink-200/50 dark:border-pink-400/15 min-w-0">
                <p className="font-serif-display text-xl sm:text-3xl font-bold text-[var(--text-primary)]">
                  {String(u.val).padStart(2, '0')}
                </p>
                <p className="text-[10px] sm:text-[11px] text-[var(--text-muted)]">{u.label}</p>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-500/25 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <p className="mb-6 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/60 rounded-2xl px-4 py-2 text-center">
            {notice}
          </p>
        )}

        <div className="grid md:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSave} className="md:col-span-5 scrap-card p-5 sm:p-6 space-y-3 min-w-0">
            <h3 className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
              Drop a Note Inside
            </h3>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g. To Us in 2027)"
              className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
            />
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write something we'll smile reading next year..."
              className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              {saving ? 'Sealing...' : 'Seal in Time Capsule'}
            </button>
          </form>

          <div className="md:col-span-7 space-y-3 min-w-0">
            {items.length === 0 ? (
              <div className="scrap-card p-8 text-center text-sm text-[var(--text-secondary)]">
                No capsule messages yet — seal the very first note for December 30, 2027!
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="scrap-card p-5 flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--accent-pink)] mb-1">
                      <span className="inline-flex items-center gap-1.5">
                        {isUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        {isUnlocked ? 'Unlocked!' : 'Locked until Dec 30, 2027'}
                      </span>
                      <span className="text-[var(--text-muted)] font-normal">
                        By {item.added_by}
                      </span>
                    </div>
                    <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] break-words">
                      {item.title}
                    </h4>
                    <p className="text-sm text-[var(--text-secondary)] mt-1 break-words">
                      {isUnlocked ? item.body : '🔒 Sealed safely until December 30, 2027.'}
                    </p>
                  </div>
                  {isUuid(item.id) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                      aria-label="Delete capsule note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
