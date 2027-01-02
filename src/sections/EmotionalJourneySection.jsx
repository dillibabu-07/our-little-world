import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Clock, HeartPulse } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import stats from '../data/chatStats.json';
import insights from '../data/insights.json';

export default function EmotionalJourneySection() {
  const [chartYear, setChartYear] = useState('All');

  const monthlyData =
    chartYear === 'All'
      ? stats.monthly
      : stats.monthly.filter((m) => String(m.year) === chartYear);

  const maxMonthly = Math.max(...monthlyData.map((m) => m.total), 1);
  const maxHour = Math.max(...stats.peakHours.map((h) => h.count), 1);

  return (
    <section id="emotions" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="patterns of the heart"
          title="Emotional Journey"
          subtitle="Simple visual patterns from all 57,133 messages — paired with honest emotional reflections."
        />

        {/* Visual charts row */}
        <div className="grid lg:grid-cols-12 gap-6 mb-10">
          {/* Monthly activity bar chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-8 scrap-card p-6 sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h3 className="font-serif-display text-xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[var(--accent-pink)]" />
                  Monthly Message Rhythm
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Peak month: Dec &apos;25 (7,907 msgs) · Steady rhythm throughout 2026
                </p>
              </div>
              <div className="inline-flex rounded-full p-1 bg-[var(--bg-soft)] border border-pink-200/50 dark:border-pink-400/15">
                {['All', '2025', '2026'].map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setChartYear(y)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                      chartYear === y
                        ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full overflow-x-auto pb-6 -mx-1 px-1">
              <div className="flex items-end gap-1.5 sm:gap-2.5 h-52 pt-4 min-w-[340px] sm:min-w-0">
                {monthlyData.map((m) => {
                  const heightPct = Math.max(8, Math.round((m.total / maxMonthly) * 100));
                  return (
                    <div
                      key={m.month}
                      className="flex-1 flex flex-col items-center justify-end h-full group min-w-[18px]"
                    >
                      <span className="text-[10px] font-medium text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                        {m.total}
                      </span>
                      <div
                        className={`w-full rounded-t-xl transition-all duration-500 ${
                          m.year === 2025
                            ? 'bg-gradient-to-t from-pink-400 to-rose-300'
                            : 'bg-gradient-to-t from-purple-400 to-pink-300'
                        }`}
                        style={{ height: `${heightPct}%` }}
                        title={`${m.month}: ${m.total} msgs (Jaanu: ${m.jaanu}, Dilli: ${m.dilli})`}
                      />
                      <span className="mt-2 text-[8px] sm:text-[10px] text-[var(--text-muted)] -rotate-45 sm:rotate-0 origin-top-left whitespace-nowrap">
                        {m.month.replace(" '", "'")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Peak chatting hours */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-4 scrap-card p-6 sm:p-7 flex flex-col justify-between"
          >
            <div>
              <h3 className="font-serif-display text-xl font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-1">
                <Clock className="w-5 h-5 text-[var(--accent-lavender)]" />
                Favourite Hours
              </h3>
              <p className="text-xs text-[var(--text-muted)] mb-5">
                When conversations come alive most
              </p>

              <div className="space-y-3.5">
                {stats.peakHours.map((h) => {
                  const pct = Math.round((h.count / maxHour) * 100);
                  return (
                    <div key={h.label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[var(--text-primary)]">{h.label}</span>
                        <span className="text-[var(--text-muted)]">{h.count.toLocaleString()} msgs</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[var(--bg-soft)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-pink-400 to-purple-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-5 font-handwriting text-xl text-[var(--accent-pink)]">
              Evening catch-ups (8–9 PM) are the heartbeat of this bond.
            </p>
          </motion.div>
        </div>

        {/* Theme distribution visual comparison */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="scrap-card p-6 sm:p-8 mb-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <h3 className="font-serif-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-[var(--accent-pink)]" />
              Emotional Themes Across the Chat
            </h3>
            <div className="flex items-center gap-4 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-pink-400" /> Jaanu Akka
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Thambi Dilli
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {stats.themes.map((t) => {
              const jTotal = t.jaanu2025 + t.jaanu2026;
              const dTotal = t.dilli2025 + t.dilli2026;
              const sum = jTotal + dTotal || 1;
              const jPct = Math.round((jTotal / sum) * 100);
              return (
                <div
                  key={t.key}
                  className="rounded-2xl bg-[var(--bg-canvas)] border border-pink-200/40 dark:border-pink-400/15 p-4"
                >
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-semibold text-sm text-[var(--text-primary)]">{t.name}</h4>
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      {sum.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mb-3">{t.note}</p>
                  <div className="h-2.5 rounded-full overflow-hidden flex bg-pink-100/50 dark:bg-white/10">
                    <div className="bg-pink-400 h-full" style={{ width: `${jPct}%` }} />
                    <div className="bg-purple-400 h-full flex-1" />
                  </div>
                  <div className="flex justify-between text-[11px] mt-1.5 text-[var(--text-secondary)]">
                    <span>Jaanu: {jTotal.toLocaleString()}</span>
                    <span>Dilli: {dTotal.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-[11px] text-[var(--text-muted)] text-center">
            Theme counts reflect keyword &amp; emoji mentions in the exported chat — showing expression style, not how much either person cares.
          </p>
        </motion.div>

        {/* 7 Qualitative Emotional Dimension Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {insights.emotionalJourney.map((item, idx) => (
            <motion.div
              key={item.dimension}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.05 }}
              className={`scrap-card p-6 ${idx === 6 ? 'sm:col-span-2 lg:col-span-3 bg-gradient-to-r from-pink-50/80 to-purple-50/80 dark:from-pink-950/25 dark:to-purple-950/25' : ''}`}
            >
              <span className="font-handwriting text-xl text-[var(--accent-pink)] block mb-1">
                0{idx + 1}
              </span>
              <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] mb-2">
                {item.dimension}
              </h4>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {item.insight}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
