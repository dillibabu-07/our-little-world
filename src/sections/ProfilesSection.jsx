import { motion } from 'framer-motion';
import SectionHeader from '../components/SectionHeader';
import insights from '../data/insights.json';

export default function ProfilesSection() {
  const profiles = [
    { data: insights.profiles.jaanu, accent: 'pink' },
    { data: insights.profiles.dilli, accent: 'purple' },
  ];

  return (
    <section id="profiles" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="two different hearts"
          title="Understanding Each Other"
          subtitle="Honest, evidence-based portraits of how Jaanu Akka and Thambi Dilli communicate, care, and navigate emotions — with zero judgment."
        />

        <div className="grid lg:grid-cols-2 gap-8">
          {profiles.map(({ data, accent }, idx) => {
            const isPink = accent === 'pink';
            return (
              <motion.article
                key={data.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: idx * 0.1 }}
                className="scrap-card tape-strip p-7 sm:p-8"
              >
                <div className="flex items-center gap-4 mb-5">
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-sm ${
                      isPink
                        ? 'bg-pink-100 dark:bg-pink-500/20'
                        : 'bg-purple-100 dark:bg-purple-500/20'
                    }`}
                  >
                    {data.emoji}
                  </div>
                  <div>
                    <h3 className="font-serif-display text-2xl font-bold text-[var(--text-primary)]">
                      {data.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                      {data.tagline}
                    </p>
                  </div>
                </div>

                <div className="mb-6 px-4 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-pink-200/40 dark:border-pink-400/15 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--text-muted)] font-medium">Signature Emojis</span>
                  <span className="text-base tracking-wide">{data.topEmojis}</span>
                </div>

                <div className="space-y-4">
                  {data.traits.map((t) => (
                    <div
                      key={t.label}
                      className={`rounded-2xl p-4 border ${
                        isPink
                          ? 'bg-pink-50/50 dark:bg-pink-500/[0.06] border-pink-200/50 dark:border-pink-400/15'
                          : 'bg-purple-50/50 dark:bg-purple-500/[0.06] border-purple-200/50 dark:border-purple-400/15'
                      }`}
                    >
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-pink)] mb-1">
                        {t.label}
                      </h4>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {t.text}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
