import { motion } from 'framer-motion';
import { Clock, Feather, HeartHandshake, Sparkles } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import insights from '../data/insights.json';
import stats from '../data/chatStats.json';

const ICONS = [Sparkles, HeartHandshake, Clock, Feather];

export default function StorySection() {
  return (
    <section id="story" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="chapter zero"
          title="Our Story"
          subtitle="How a rainy afternoon bus ride turned into 440 days of laughter, check-ins, honesty, and siblinghood."
        />

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Polaroid-style story card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 scrap-card tape-strip p-5 sm:p-8 min-w-0"
          >
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-200 mb-4">
              October 6, 2025 · The First Page
            </span>
            <p className="text-[var(--text-secondary)] leading-relaxed text-sm sm:text-base">
              {insights.ourStory.intro}
            </p>

            <div className="mt-6 rounded-2xl bg-[var(--bg-soft)] p-5 border border-pink-200/50 dark:border-pink-400/15 space-y-2">
              <p className="font-handwriting text-xl text-[var(--accent-pink)]">
                Where it truly began:
              </p>
              <p className="text-sm text-[var(--text-primary)]">
                <span className="font-semibold">Jaanu:</span> &ldquo;Hey&rdquo; &middot; &ldquo;Ean bus la place eh illa&rdquo;
              </p>
              <p className="text-sm text-[var(--text-primary)]">
                <span className="font-semibold">Dilli:</span> &ldquo;Shal le thodachiko&rdquo;
              </p>
              <p className="text-sm text-[var(--text-primary)]">
                <span className="font-semibold">Jaanu:</span> &ldquo;Ada po da&rdquo;
              </p>
            </div>

            <p className="mt-5 text-xs text-[var(--text-muted)] italic">
              Note on archive scope: {stats.dateRange.missingNotice}
            </p>
          </motion.div>

          {/* 4 highlight cards */}
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            {insights.ourStory.highlights.map((item, idx) => {
              const Icon = ICONS[idx % ICONS.length];
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, delay: idx * 0.08 }}
                  className="scrap-card p-6 hover:-translate-y-1 transition-transform duration-300"
                >
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-100 to-purple-100 dark:from-pink-500/20 dark:to-purple-500/20 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-[var(--accent-pink)]" />
                  </div>
                  <h3 className="font-serif-display text-xl font-semibold text-[var(--text-primary)] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.detail}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
