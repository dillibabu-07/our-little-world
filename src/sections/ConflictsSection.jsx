import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HeartHandshake } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import insights from '../data/insights.json';

export default function ConflictsSection() {
  const [openId, setOpenId] = useState(insights.conflicts[0]?.id ?? null);

  return (
    <section id="conflicts" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-4xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="healing together"
          title="Arguments & Reconciliation"
          subtitle="Real bonds have messy days too. Here are four important misunderstandings looked at gently — without blame, just context and how both tried to repair."
        />

        <div className="space-y-4">
          {insights.conflicts.map((cf) => {
            const isOpen = openId === cf.id;
            return (
              <div key={cf.id} className="scrap-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : cf.id)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-pink-50/40 dark:hover:bg-white/[0.03] transition"
                >
                  <div>
                    <span className="text-xs font-semibold text-[var(--accent-pink)] block mb-1">
                      {cf.date}
                    </span>
                    <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
                      {cf.title}
                    </h3>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-[var(--text-muted)] shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-[var(--accent-pink)]' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-6 pt-1 space-y-4 border-t border-pink-200/40 dark:border-pink-400/15">
                        <p className="text-sm text-[var(--text-secondary)] leading-relaxed pt-3">
                          <span className="font-semibold text-[var(--text-primary)]">What happened: </span>
                          {cf.whatHappened}
                        </p>

                        <div className="grid sm:grid-cols-2 gap-3">
                          <div className="rounded-2xl bg-[var(--bg-soft)] p-4 border border-pink-200/50 dark:border-pink-400/15">
                            <p className="text-xs font-bold text-[var(--accent-pink)] mb-1.5">
                              Jaanu Akka&apos;s Side 💗
                            </p>
                            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                              {cf.jaanuResponse}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-[var(--bg-lavender)] p-4 border border-purple-200/50 dark:border-purple-400/15">
                            <p className="text-xs font-bold text-[var(--accent-lavender)] mb-1.5">
                              Thambi Dilli&apos;s Side 🤍
                            </p>
                            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                              {cf.dilliResponse}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-2xl bg-gradient-to-r from-pink-50/90 to-purple-50/90 dark:from-pink-950/25 dark:to-purple-950/25 p-4 flex items-start gap-3">
                          <HeartHandshake className="w-5 h-5 text-[var(--accent-pink)] shrink-0 mt-0.5" />
                          <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                            <span className="font-semibold">How they repaired: </span>
                            {cf.repair}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
