import { motion } from 'framer-motion';
import { Heart, ArrowDown, CalendarHeart, MessageCircleHeart, Sparkles } from 'lucide-react';
import stats from '../data/chatStats.json';

export default function HeroSection() {
  return (
    <section
      id="home"
      className="relative min-h-[100svh] flex items-center justify-center pt-24 pb-16 px-4 sm:px-6 overflow-hidden"
    >
      {/* Subtle decorative pastel orbs */}
      <div className="pointer-events-none absolute top-24 left-8 w-56 h-56 rounded-full bg-pink-200/45 dark:bg-pink-500/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-16 right-8 w-72 h-72 rounded-full bg-purple-200/45 dark:bg-purple-500/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-4xl mx-auto text-center min-w-0">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-white/80 dark:bg-white/10 border border-pink-200/70 dark:border-pink-300/20 shadow-sm text-[11px] sm:text-sm font-medium text-[var(--text-secondary)] mb-7 max-w-full"
        >
          <Sparkles className="w-3.5 h-3.5 text-pink-400 shrink-0" />
          <span>Private Digital Scrapbook · {stats.dateRange.start} – {stats.dateRange.end}</span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.1 }}
          className="font-handwriting text-2xl sm:text-4xl text-[var(--accent-pink)] mb-3"
        >
          Jaanu Akka &amp; Thambi Dilli
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.18 }}
          className="font-serif-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.08] break-words"
        >
          Our Little World <span className="inline-block animate-pulse">💗</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.28 }}
          className="mt-5 text-lg sm:text-xl text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed"
        >
          A little place filled with memories, feelings and moments that matter.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.38 }}
          className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <a
            href="#story"
            className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-sm sm:text-base shadow-lg shadow-pink-300/45 dark:shadow-pink-900/40 hover:scale-[1.03] hover:shadow-xl transition"
          >
            <Heart className="w-4 h-4 fill-white" />
            <span>Explore Our Journey</span>
            <ArrowDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
          </a>
          <a
            href="#letter"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/80 dark:bg-white/10 border border-pink-200/70 dark:border-pink-300/20 text-[var(--text-primary)] font-medium text-sm sm:text-base hover:bg-pink-50 dark:hover:bg-white/15 transition"
          >
            Read the Letter
          </a>
        </motion.div>

        {/* Verified snapshot stats */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.52 }}
          className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-3xl mx-auto"
        >
          {[
            { icon: MessageCircleHeart, label: 'Messages Shared', value: stats.totals.messages.toLocaleString() },
            { icon: CalendarHeart, label: 'Active Chat Days', value: `${stats.dateRange.activeDays} / ${stats.dateRange.calendarSpanDays}` },
            { icon: Heart, label: 'Jaanu Akka', value: stats.totals.jaanu.toLocaleString() },
            { icon: Heart, label: 'Thambi Dilli', value: stats.totals.dilli.toLocaleString() },
          ].map((item) => (
            <div
              key={item.label}
              className="scrap-card px-4 py-4 flex flex-col items-center text-center"
            >
              <item.icon className="w-4 h-4 text-[var(--accent-pink)] mb-1.5" />
              <span className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {item.value}
              </span>
              <span className="text-[11px] sm:text-xs text-[var(--text-muted)] mt-0.5">
                {item.label}
              </span>
            </div>
          ))}
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-6 text-xs text-[var(--text-muted)] max-w-lg mx-auto"
        >
          Every quote, date, and number in this scrapbook comes directly from the exported WhatsApp chat (phone numbers &amp; private contact details omitted).
        </motion.p>
      </div>
    </section>
  );
}
