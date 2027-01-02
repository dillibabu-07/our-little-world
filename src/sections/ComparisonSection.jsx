import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import insights from '../data/insights.json';

export default function ComparisonSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = insights.comparison[activeIndex];

  return (
    <section id="compare" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-5xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="then & now"
          title="2025 vs 2026"
          subtitle="Click any dimension to see how the bond grew from its earliest months into a deeper, more honest rhythm."
        />

        {/* Interactive selector pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {insights.comparison.map((row, idx) => (
            <button
              key={row.aspect}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition cursor-pointer ${
                activeIndex === idx
                  ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent shadow-sm'
                  : 'bg-white/80 dark:bg-white/10 text-[var(--text-secondary)] border-pink-200/60 dark:border-pink-300/20 hover:border-pink-300'
              }`}
            >
              {row.aspect}
            </button>
          ))}
        </div>

        {/* Focused comparison spotlight */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.aspect}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28 }}
            className="scrap-card p-6 sm:p-8 mb-8"
          >
            <h3 className="font-serif-display text-2xl font-semibold text-center text-[var(--text-primary)] mb-6">
              {current.aspect}
            </h3>
            <div className="grid md:grid-cols-[1fr_auto_1fr] gap-5 items-center">
              <div className="rounded-2xl bg-[var(--bg-soft)] border border-pink-200/50 dark:border-pink-400/15 p-5">
                <span className="font-handwriting text-2xl text-[var(--accent-pink)] block mb-1">
                  2025 · The Beginning
                </span>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {current.y2025}
                </p>
              </div>
              <div className="hidden md:flex w-10 h-10 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white items-center justify-center shadow-md">
                <ArrowRight className="w-5 h-5" />
              </div>
              <div className="rounded-2xl bg-[var(--bg-lavender)] border border-purple-200/50 dark:border-purple-400/15 p-5">
                <span className="font-handwriting text-2xl text-[var(--accent-lavender)] block mb-1">
                  2026 · Growing Together
                </span>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {current.y2026}
                </p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Full compact summary list */}
        <div className="space-y-3">
          {insights.comparison.map((row, idx) => (
            <button
              key={row.aspect}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`w-full text-left rounded-2xl p-4 border transition grid sm:grid-cols-12 gap-2 sm:gap-4 items-center cursor-pointer ${
                activeIndex === idx
                  ? 'bg-white dark:bg-[#2A1B27] border-pink-300 dark:border-pink-400/40 shadow-sm'
                  : 'bg-white/60 dark:bg-white/[0.03] border-pink-200/40 dark:border-pink-400/10 hover:bg-white dark:hover:bg-white/[0.06]'
              }`}
            >
              <span className="sm:col-span-3 font-semibold text-sm text-[var(--text-primary)]">
                {row.aspect}
              </span>
              <span className="sm:col-span-4 text-xs text-[var(--text-secondary)] line-clamp-2">
                {row.y2025}
              </span>
              <span className="sm:col-span-5 text-xs text-[var(--text-secondary)] line-clamp-2">
                {row.y2026}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
