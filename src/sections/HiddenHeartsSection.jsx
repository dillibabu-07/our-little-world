import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Heart } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useAuth } from '../context/AuthContext';
import { listCollection, addCollectionItem } from '../lib/sharedStore';

const SEED_HEARTS = [
  { id: 'hh-1', body: "I'm glad you came into my life.", added_by: 'Thambi Dilli' },
  { id: 'hh-2', body: 'Some people make ordinary days special.', added_by: 'Thambi Dilli' },
  { id: 'hh-3', body: 'Thank you for being there.', added_by: 'Thambi Dilli' },
  { id: 'hh-4', body: 'You will always have a special place in my memories.', added_by: 'Thambi Dilli' },
];

export default function HiddenHeartsSection() {
  const { activePerson } = useAuth();
  const [hearts, setHearts] = useState(SEED_HEARTS);
  const [revealed, setRevealed] = useState({});
  const [draft, setDraft] = useState('');

  useEffect(() => {
    listCollection('hidden_hearts', SEED_HEARTS).then(setHearts).catch(() => {});
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const item = await addCollectionItem('hidden_hearts', {
      body: draft.trim(),
      added_by: activePerson,
    });
    setHearts((prev) => [...prev, item]);
    setDraft('');
  };

  return (
    <section id="hidden-hearts" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10">
      <div className="max-w-5xl mx-auto">
        <SectionHeader
          kicker="little secrets"
          title="Hidden Heart Messages"
          subtitle="Tap each heart to uncover a tiny hidden note — or tuck a new secret heart here."
        />

        <div className="flex flex-wrap justify-center gap-4 mb-8">
          {hearts.map((h) => {
            const isOpen = !!revealed[h.id];
            return (
              <motion.button
                key={h.id}
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setRevealed((prev) => ({ ...prev, [h.id]: !prev[h.id] }))}
                className={`scrap-card px-6 py-5 transition cursor-pointer ${
                  isOpen
                    ? 'max-w-xs bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-950/35 dark:to-purple-950/35 border-pink-300'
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
                      <p className="font-handwriting text-xl text-[var(--text-primary)] leading-snug">
                        &ldquo;{h.body}&rdquo;
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)] mt-1">
                        — {h.added_by}
                      </p>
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

        <form onSubmit={handleAdd} className="max-w-md mx-auto flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Hide a new little message..."
            className="flex-1 px-4 py-2.5 rounded-full bg-white dark:bg-[#221620] border border-pink-200/70 dark:border-pink-400/20 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Hide <Heart className="w-3 h-3 fill-white" />
          </button>
        </form>
      </div>
    </section>
  );
}
