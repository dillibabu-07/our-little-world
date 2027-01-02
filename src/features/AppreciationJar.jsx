import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Heart, Trash2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listCollection,
  addCollectionItem,
  updateCollectionItem,
  deleteCollectionItem,
  isUuid,
  formatDisplayTimestamp,
} from '../lib/sharedStore';

const SEED_NOTES = [
  { id: 'aj-1', body: 'Thank you for always asking if I ate and slept on time.', category: 'Care', added_by: 'Thambi Dilli' },
  { id: 'aj-2', body: 'Your humor saves even the most tiring college days.', category: 'Laughter', added_by: 'Thambi Dilli' },
];

export default function AppreciationJar() {
  const { activePerson, authenticated } = useAuth();
  const [notes, setNotes] = useState(SEED_NOTES);
  const [pulled, setPulled] = useState(null);
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('Gratitude');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const shownIdsRef = useRef(new Set());

  const load = useCallback(async () => {
    try {
      const rows = await listCollection('appreciation_jar', SEED_NOTES);
      setNotes(rows);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load appreciation jar.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  useVisibilityRefresh(load, authenticated, 30000);

  const openJar = () => {
    if (!notes.length) return;
    let remaining = notes.filter((n) => !shownIdsRef.current.has(n.id));
    if (remaining.length === 0) {
      shownIdsRef.current.clear();
      remaining = notes;
    }
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    shownIdsRef.current.add(pick.id);
    setPulled(pick);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!body.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const created = await addCollectionItem('appreciation_jar', {
        body: body.trim(),
        category,
        added_by: activePerson,
      });
      setNotes((prev) => [created, ...prev]);
      setBody('');
    } catch (err) {
      setError(err?.message || 'Could not add note to jar.');
    } finally {
      setSaving(false);
    }
  };

  const toggleFav = async (note) => {
    if (!isUuid(note.id)) return;
    const isFav = !note.meta?.is_favourite;
    const updated = await updateCollectionItem('appreciation_jar', note.id, {
      meta: { ...(note.meta || {}), is_favourite: isFav },
    });
    setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
    if (pulled?.id === note.id) setPulled(updated);
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          <span className="flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 underline font-semibold cursor-pointer"><RefreshCw className="w-3 h-3" /> Retry</button>
        </div>
      )}

      <div className="scrap-card p-6 text-center bg-gradient-to-br from-[#FFF9FB] to-[#F5EFFC] dark:from-[#261823] dark:to-[#20172A]">
        <motion.button
          type="button"
          whileHover={{ rotate: [-3, 3, 0], scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          onClick={openJar}
          className="text-7xl mb-3 cursor-pointer inline-block"
          aria-label="Open appreciation jar"
        >
          🫙
        </motion.button>
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          {notes.length} sweet notes tucked inside our jar
        </p>
        <button
          type="button"
          onClick={openJar}
          className="px-6 py-3 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-sm font-semibold shadow-md cursor-pointer"
        >
          Pull a Note from the Jar
        </button>

        <AnimatePresence mode="wait">
          {pulled && (
            <motion.div
              key={pulled.id}
              initial={{ opacity: 0, y: 24, rotate: -3, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              className="mt-6 scrap-card tape-strip p-6 max-w-md mx-auto bg-amber-50/70 dark:bg-[#2E202B]"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-pink)]">
                {pulled.category || 'Appreciation'}
              </span>
              <p className="font-handwriting text-2xl sm:text-3xl text-[var(--text-primary)] my-2 break-words">
                &ldquo;{pulled.body}&rdquo;
              </p>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-2">
                <span>— {pulled.added_by}</span>
                {isUuid(pulled.id) && (
                  <button type="button" onClick={() => toggleFav(pulled)} className="cursor-pointer">
                    <Heart className={`w-4 h-4 ${pulled.meta?.is_favourite ? 'fill-rose-500 text-rose-500' : ''}`} />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Add Note */}
      <form onSubmit={handleAdd} className="scrap-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--accent-pink)]">Drop a Note Inside</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-1 rounded-full bg-[var(--bg-soft)] border border-pink-200/70 text-xs"
          >
            {['Gratitude', 'Care', 'Laughter', 'Proud of You', 'Kindness'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write something you appreciate..."
          className="w-full min-w-0 px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          Save to Jar
        </button>
      </form>

      {/* History */}
      <div className="space-y-2">
        <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
          All Jar Notes
        </h4>
        {notes.map((n) => (
          <div key={n.id} className="scrap-card px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-[var(--text-primary)] break-words">{n.body}</p>
              <p className="text-[10px] text-[var(--text-muted)]">
                {n.category} · {n.added_by} {n.created_at ? `· ${formatDisplayTimestamp(n.created_at)}` : ''}
              </p>
            </div>
            {isUuid(n.id) && (
              <button
                type="button"
                onClick={async () => {
                  await deleteCollectionItem('appreciation_jar', n.id);
                  setNotes((prev) => prev.filter((x) => x.id !== n.id));
                }}
                className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                aria-label="Delete jar note"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
