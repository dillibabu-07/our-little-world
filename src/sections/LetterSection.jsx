import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Feather } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import insights from '../data/insights.json';

export default function LetterSection() {
  const [burst, setBurst] = useState(0);
  const [saved, setSaved] = useState(false);

  const handleHeartClick = () => {
    setSaved(true);
    setBurst((b) => b + 1);
  };

  return (
    <section id="letter" className="py-20 sm:py-28 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-3xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="from the heart"
          title="A Letter to Jaanu Akka"
          subtitle="A simple, genuine note from Thambi Dilli — no fancy lines, just honesty."
        />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65 }}
          className="scrap-card tape-strip relative p-7 sm:p-12 bg-gradient-to-br from-[#FFFDFB] via-[#FFF6F9] to-[#F7F2FC] dark:from-[#261823] dark:via-[#231521] dark:to-[#1F172A]"
        >
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-pink-200/50 dark:border-pink-400/15">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
              <Feather className="w-4 h-4 text-pink-400" />
              Written for Our Little World
            </span>
            <span className="font-handwriting text-xl text-[var(--accent-pink)]">
              December 2026
            </span>
          </div>

          <p className="font-handwriting text-3xl sm:text-4xl text-[var(--accent-pink)] mb-6">
            {insights.letter.salutation}
          </p>

          <div className="space-y-4 text-sm sm:text-base text-[var(--text-primary)] leading-[1.85]">
            {insights.letter.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-pink-200/50 dark:border-pink-400/15 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-[var(--text-secondary)]">
                {insights.letter.signOff}
              </p>
              <p className="font-handwriting text-3xl sm:text-4xl text-[var(--text-primary)] mt-1">
                {insights.letter.signature}
              </p>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={handleHeartClick}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-sm font-medium shadow-md shadow-pink-300/40 hover:scale-105 transition cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-white' : ''}`} />
                <span>{saved ? 'Kept Safe in Heart 💗' : 'Send a Heart'}</span>
              </button>

              <AnimatePresence>
                {burst > 0 && (
                  <div key={burst} className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2">
                    {['💗', '💕', '🤍', '✨', '💖'].map((glyph, i) => (
                      <motion.span
                        key={i}
                        initial={{ opacity: 1, y: 0, x: 0, scale: 0.7 }}
                        animate={{
                          opacity: 0,
                          y: -65 - i * 10,
                          x: (i - 2) * 26,
                          scale: 1.2,
                        }}
                        transition={{ duration: 1.1, ease: 'easeOut' }}
                        className="absolute text-lg"
                      >
                        {glyph}
                      </motion.span>
                    ))}
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
