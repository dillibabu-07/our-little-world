import { motion } from 'framer-motion';
import { Sparkles, Users, MessageSquare, AlertCircle, Sprout, BookOpen } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import insights from '../data/insights.json';

const ICONS = [Sparkles, Users, MessageSquare, AlertCircle, Sprout, BookOpen];

export default function InsightsSection() {
  return (
    <section id="insights" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="honest reflections"
          title="Relationship Insights"
          subtitle="No artificial love percentages or scorecards — just honest truths about what makes this bond real, where friction begins, and how both can keep growing."
        />

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {insights.relationshipInsights.map((item, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="scrap-card p-6 sm:p-7 flex flex-col hover:-translate-y-1 transition-transform"
              >
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-100 to-purple-100 dark:from-pink-500/20 dark:to-purple-500/20 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[var(--accent-pink)]" />
                </div>
                <h3 className="font-serif-display text-xl font-semibold text-[var(--text-primary)] mb-2.5">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.body}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
