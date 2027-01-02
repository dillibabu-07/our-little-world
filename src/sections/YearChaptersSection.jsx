import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MessageSquareHeart, Sparkles } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import insights from '../data/insights.json';
import stats from '../data/chatStats.json';

const FEATURED_QUOTES = {
  '2025': [
    {
      date: 'Nov 2, 2025',
      who: 'Jaanu Akka',
      text: 'Naa yaaru kitta aachum romba close aaita...avanga ean kitta pesalana kuda feel pannuva..',
    },
    {
      date: 'Nov 10, 2025',
      who: 'Jaanu Akka',
      text: 'Ean ...ean thambi oda sister enakum sis dha na Naa paaka kudadha',
    },
    {
      date: 'Dec 8, 2025',
      who: 'Thambi Dilli',
      text: 'I really miss u and love you sollalaam nu dream pannane evening uh',
    },
  ],
  '2026': [
    {
      date: 'Jan 1, 2026',
      who: 'Jaanu Akka',
      text: '✨ Wishing you a very Happy New Year ra thammuduuuuu! ... Luv u too 🫶🏻',
    },
    {
      date: 'Nov 8, 2026',
      who: 'Thambi Dilli',
      text: 'Naa jeevitham ane cheekatilo unnappudu, nuvvu oka velugulaa vachhi naa life-ku azhagana artham kudutha akka. ❤️',
    },
    {
      date: 'Dec 22, 2026',
      who: 'Jaanu Akka',
      text: '🥹 Thanks for the way you treated me.',
    },
  ],
};

export default function YearChaptersSection() {
  const [selectedYear, setSelectedYear] = useState('both');
  const yearsToShow = selectedYear === 'both' ? ['2025', '2026'] : [selectedYear];

  return (
    <section id="years" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="two chapters"
          title="2025 & 2026"
          subtitle="From the high-energy spark of late 2025 to the steady, honest rhythm of growing together in 2026."
        />

        {/* Interactive Year Selector */}
        <div className="flex justify-center mb-10">
          <div className="flex flex-wrap justify-center gap-1 p-1.5 rounded-3xl sm:rounded-full bg-white/80 dark:bg-white/10 border border-pink-200/70 dark:border-pink-300/20 shadow-sm max-w-full">
            {[
              { id: 'both', label: 'Both Years' },
              { id: '2025', label: '2025 · The Beginning' },
              { id: '2026', label: '2026 · Growing Together' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedYear(tab.id)}
                className={`px-3.5 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer ${
                  selectedYear === tab.id
                    ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--accent-pink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selectedYear}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            className={`grid gap-8 ${yearsToShow.length === 2 ? 'lg:grid-cols-2' : 'max-w-3xl mx-auto'}`}
          >
            {yearsToShow.map((year) => {
              const chapter = insights.yearChapters[year];
              const yStats = stats.years[year];
              const is2025 = year === '2025';

              return (
                <article
                  key={year}
                  id={is2025 ? 'year-2025' : 'year-2026'}
                  className="scrap-card tape-strip p-6 sm:p-8 flex flex-col"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        is2025
                          ? 'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-200'
                          : 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-200'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      {chapter.span}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                      <MessageSquareHeart className="w-3.5 h-3.5 text-pink-400" />
                      {chapter.totalMessages}
                    </span>
                  </div>

                  <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mb-3">
                    {chapter.heading}
                  </h3>
                  <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed mb-6">
                    {chapter.summary}
                  </p>

                  {/* Quick stat bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-6 text-center">
                    <div className="rounded-xl bg-[var(--bg-soft)] p-3 min-w-0">
                      <p className="font-semibold text-sm text-[var(--text-primary)]">
                        {yStats.jaanu.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">Jaanu Akka</p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-lavender)] p-3 min-w-0">
                      <p className="font-semibold text-sm text-[var(--text-primary)]">
                        {yStats.dilli.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">Thambi Dilli</p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-xl bg-[var(--bg-soft)] p-3 min-w-0">
                      <p className="font-semibold text-sm text-[var(--text-primary)]">
                        {yStats.peakDay.count}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] break-words">Peak ({yStats.peakDay.date})</p>
                    </div>
                  </div>

                  {/* Pillars */}
                  <div className="space-y-3 mb-6">
                    {chapter.pillars.map((p) => (
                      <div
                        key={p.title}
                        className="rounded-2xl border border-pink-200/40 dark:border-pink-400/15 p-4 bg-white/60 dark:bg-white/[0.03]"
                      >
                        <h4 className="font-semibold text-sm text-[var(--text-primary)] flex items-center gap-1.5 mb-1">
                          <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                          {p.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                          {p.text}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Original Quotes */}
                  <div className="mt-auto pt-4 border-t border-pink-200/40 dark:border-pink-400/15 space-y-2.5">
                    <p className="font-handwriting text-xl text-[var(--accent-pink)]">
                      Memorable words from {year}
                    </p>
                    {FEATURED_QUOTES[year].map((q) => (
                      <div
                        key={q.date}
                        className="text-xs sm:text-sm rounded-xl bg-[var(--bg-soft)] dark:bg-white/[0.04] px-3.5 py-2.5"
                      >
                        <span className="font-semibold text-[var(--accent-pink)]">{q.date}</span>
                        <span className="text-[var(--text-muted)]"> · {q.who}: </span>
                        <span className="text-[var(--text-primary)] italic">&ldquo;{q.text}&rdquo;</span>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
