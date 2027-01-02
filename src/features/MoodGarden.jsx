import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import { listCollection, addCollectionItem, updateCollectionItem } from '../lib/sharedStore';

const MOODS = [
  { id: 'Happy', flower: '🌻', color: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200' },
  { id: 'Excited', flower: '🌺', color: 'bg-rose-50 dark:bg-rose-950/30 border-rose-200' },
  { id: 'Calm', flower: '🪷', color: 'bg-purple-50 dark:bg-purple-950/30 border-purple-200' },
  { id: 'Sad', flower: '🪻', color: 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200' },
  { id: 'Tired', flower: '🌼', color: 'bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200' },
  { id: 'Stressed', flower: '🌷', color: 'bg-pink-50 dark:bg-pink-950/30 border-pink-200' },
  { id: 'Grateful', flower: '🌸', color: 'bg-pink-50 dark:bg-pink-950/30 border-pink-300' },
  { id: 'Loved', flower: '🌹', color: 'bg-rose-50 dark:bg-rose-950/30 border-rose-300' },
];

export default function MoodGarden() {
  const { activePerson, authenticated } = useAuth();
  const todayISO = new Date().toISOString().slice(0, 10);

  const [entries, setEntries] = useState([]);
  const [selectedMood, setSelectedMood] = useState('Happy');
  const [note, setNote] = useState('');
  const [shareNote, setShareNote] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const rows = await listCollection('mood_garden', []);
      setEntries(rows);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load mood garden.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  useVisibilityRefresh(load, authenticated, 30000);

  const myToday = entries.find((e) => e.target_date === todayISO && e.added_by === activePerson);
  const akkaToday = entries.find((e) => e.target_date === todayISO && e.added_by === 'Jaanu Akka');
  const thambiToday = entries.find((e) => e.target_date === todayISO && e.added_by === 'Thambi Dilli');

  const getFlower = (mood) => MOODS.find((m) => m.id === mood)?.flower || '🌸';

  const handleBloom = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (myToday) {
        const updated = await updateCollectionItem('mood_garden', myToday.id, {
          category: selectedMood,
          body: note.trim(),
          is_private: !shareNote,
        });
        setEntries((prev) => prev.map((r) => (r.id === myToday.id ? updated : r)));
        setNotice('Your flower updated for today! 🌸');
      } else {
        const created = await addCollectionItem('mood_garden', {
          title: selectedMood,
          category: selectedMood,
          body: note.trim(),
          target_date: todayISO,
          is_private: !shareNote,
          added_by: activePerson,
        });
        setEntries((prev) => [created, ...prev]);
        setNotice('A new flower bloomed in our garden! 🌸');
      }
      setNote('');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err?.message || 'Could not save mood.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          <span className="flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 underline font-semibold cursor-pointer shrink-0">
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}
      {notice && (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 rounded-2xl px-4 py-2">
          {notice}
        </p>
      )}

      {/* Current Moods */}
      <div className="grid sm:grid-cols-2 gap-4">
        {[
          { label: 'Jaanu Akka', row: akkaToday },
          { label: 'Thambi Dilli', row: thambiToday },
        ].map((p) => (
          <div key={p.label} className="scrap-card p-5 text-center">
            <p className="text-xs font-semibold text-[var(--accent-pink)] mb-2">{p.label} Today</p>
            <motion.div
              key={p.row?.category || 'empty'}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220 }}
              className="text-5xl mb-2"
            >
              {p.row ? getFlower(p.row.category) : '🌱'}
            </motion.div>
            <p className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
              {p.row ? p.row.category : 'Waiting to bloom'}
            </p>
            {p.row && p.row.body && (!p.row.is_private || p.row.added_by === activePerson) && (
              <p className="text-xs text-[var(--text-secondary)] mt-1 italic break-words">
                &ldquo;{p.row.body}&rdquo;
              </p>
            )}
            {p.row?.is_private && p.row.added_by !== activePerson && (
              <p className="text-[11px] text-[var(--text-muted)] mt-1">Private mood note</p>
            )}
          </div>
        ))}
      </div>

      {/* Pick Mood */}
      <form onSubmit={handleBloom} className="scrap-card p-5 space-y-4">
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          How are you feeling today, {activePerson}?
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMood(m.id)}
              className={`p-3 rounded-2xl border text-center transition cursor-pointer ${
                selectedMood === m.id
                  ? `${m.color} ring-2 ring-pink-400 scale-[1.03]`
                  : 'bg-[var(--bg-canvas)] border-pink-200/40 dark:border-pink-400/15'
              }`}
            >
              <span className="text-2xl block mb-1">{m.flower}</span>
              <span className="text-xs font-medium text-[var(--text-primary)]">{m.id}</span>
            </button>
          ))}
        </div>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note about your mood..."
          className="w-full min-w-0 px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={shareNote}
              onChange={(e) => setShareNote(e.target.checked)}
              className="accent-pink-400"
            />
            Share this note with the other person
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {myToday ? 'Update My Flower' : 'Bloom Flower 🌸'}
          </button>
        </div>
      </form>

      {/* Growing Garden Visual */}
      <div className="scrap-card p-5">
        <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] mb-3">
          Our Growing Garden ({entries.length} blooms)
        </h4>
        {entries.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            Every daily mood adds a flower right here.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {entries.slice(0, 36).map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ scale: 0, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.5) }}
                title={`${item.added_by} · ${item.category} (${item.target_date})`}
                className="flex flex-col items-center p-2 rounded-xl bg-[var(--bg-soft)] min-w-[54px]"
              >
                <span className="text-2xl">{getFlower(item.category)}</span>
                <span className="text-[9px] text-[var(--text-muted)]">
                  {item.target_date?.slice(5)}
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
