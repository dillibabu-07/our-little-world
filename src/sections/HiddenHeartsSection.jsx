import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Heart, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import { listCollection, addCollectionItem, deleteCollectionItem, isUuid } from '../lib/sharedStore';

const SEED_HEARTS = [
  { id: 'hh-1', body: "I'm glad you came into my life.", added_by: 'Thambi Dilli' },
  { id: 'hh-2', body: 'Some people make ordinary days special.', added_by: 'Thambi Dilli' },
  { id: 'hh-3', body: 'Thank you for being there.', added_by: 'Thambi Dilli' },
  { id: 'hh-4', body: 'You will always have a special place in my memories.', added_by: 'Thambi Dilli' },
];

export default function HiddenHeartsSection() {
  const { activePerson, authenticated } = useAuth();
  const [hearts, setHearts] = useState(SEED_HEARTS);
  const [revealed, setRevealed] = useState({});
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadHearts = useCallback(async () => {
    try {
      const rows = await listCollection('hidden_hearts', SEED_HEARTS);
      setHearts(rows);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load hidden heart messages.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) loadHearts();
  }, [authenticated, loadHearts]);

  useVisibilityRefresh(loadHearts, authenticated, 30000);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!draft.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const item = await addCollectionItem('hidden_hearts', {
        body: draft.trim(),
        added_by: activePerson,
      });
      setHearts((prev) => [item, ...prev]);
      setDraft('');
    } catch (err) {
      setError(err?.message || 'Could not save hidden heart message.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!isUuid(id)) return;
    setError('');
    try {
      await deleteCollectionItem('hidden_hearts', id);
      setHearts((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err?.message || 'Could not delete hidden heart.');
    }
  };

  return (
    <section id="hidden-hearts" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-5xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="little secrets"
          title="Hidden Heart Messages"
          subtitle="Tap each heart to uncover a tiny hidden note — or tuck a new secret heart here."
        />

        {error && (
          <div className="max-w-md mx-auto mb-6 flex items-start gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-500/25 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 sm:gap-4 mb-8">
          {hearts.map((h) => {
            const isOpen = !!revealed[h.id];
            return (
              <motion.button
                key={h.id}
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setRevealed((prev) => ({ ...prev, [h.id]: !prev[h.id] }))}
                className={`scrap-card px-5 py-4 transition cursor-pointer relative ${
                  isOpen
                    ? 'max-w-[260px] bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-950/35 dark:to-purple-950/35 border-pink-300'
                    : 'w-20 h-20 rounded-full flex items-center justify-center'
                }`}
              >
                <AnimatePresence mode="wait">
                  {isOpen ? (
                    <motion.div
                      key="text"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center"
                    >
                      <p className="font-handwriting text-xl text-[var(--text-primary)] leading-snug break-words">
                        &ldquo;{h.body}&rdquo;
                      </p>
                      <div className="flex items-center justify-center gap-2 mt-1.5">
                        <p className="text-[10px] text-[var(--text-muted)]">
                          — {h.added_by}
                        </p>
                        {isUuid(h.id) && (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => handleDelete(e, h.id)}
                            onKeyDown={(e) => e.key === 'Enter' && handleDelete(e, h.id)}
                            className="text-[var(--text-muted)] hover:text-rose-500"
                            aria-label="Delete hidden heart"
                          >
                            <Trash2 className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.span key="heart" className="text-3xl animate-pulse">
                      💗
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>

        <form onSubmit={handleAdd} className="max-w-md mx-auto flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Hide a new little message..."
            className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-white dark:bg-[#221620] border border-pink-200/70 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Hide <Heart className="w-3 h-3 fill-white" />
          </button>
        </form>
      </div>
    </section>
  );
}
