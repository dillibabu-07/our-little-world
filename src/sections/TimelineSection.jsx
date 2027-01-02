import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Quote, Calendar, MessageCircleHeart } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import ExactChatModal from '../components/ExactChatModal';
import timeline from '../data/timeline.json';

export default function TimelineSection() {
  const [yearFilter, setYearFilter] = useState('All');
  const [activeItem, setActiveItem] = useState(null);
  const [fullChat, setFullChat] = useState(null);

  const filtered =
    yearFilter === 'All'
      ? timeline
      : timeline.filter((item) => String(item.year) === yearFilter);

  return (
    <section id="timeline" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-5xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="every turning point"
          title="Interactive Timeline"
          subtitle="Tap any moment to open its scrapbook card — or open the full exact WhatsApp conversation from that day."
        />

        {/* Filter pills */}
        <div className="flex justify-center gap-2 mb-12">
          {['All', '2025', '2026'].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setYearFilter(yr)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition cursor-pointer ${
                yearFilter === yr
                  ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent shadow-sm'
                  : 'bg-white/80 dark:bg-white/10 text-[var(--text-secondary)] border-pink-200/60 dark:border-pink-300/20 hover:border-pink-300'
              }`}
            >
              {yr === 'All' ? `All (${timeline.length})` : yr}
            </button>
          ))}
        </div>

        {/* Vertical Timeline */}
        <div className="relative">
          <div className="absolute left-4 sm:left-1/2 sm:-translate-x-px top-0 bottom-0 w-0.5 bg-gradient-to-b from-pink-300 via-purple-300 to-pink-300 dark:from-pink-500/40 dark:via-purple-500/40 dark:to-pink-500/40" />

          <div className="space-y-8">
            {filtered.map((item, idx) => {
              const leftSide = idx % 2 === 0;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45 }}
                  className={`relative flex flex-col sm:flex-row ${
                    leftSide ? 'sm:justify-start' : 'sm:justify-end'
                  }`}
                >
                  <span className="absolute left-4 sm:left-1/2 -translate-x-1/2 top-6 w-4 h-4 rounded-full bg-white dark:bg-[#221620] border-[3px] border-pink-400 shadow-sm z-10" />

                  <button
                    type="button"
                    onClick={() => setActiveItem(item)}
                    className={`ml-10 sm:ml-0 sm:w-[46%] text-left scrap-card p-5 sm:p-6 hover:-translate-y-1 hover:border-pink-300 dark:hover:border-pink-400/50 transition cursor-pointer group ${
                      leftSide ? 'sm:mr-auto' : 'sm:ml-auto'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-pink)]">
                        <Calendar className="w-3.5 h-3.5" />
                        {item.date}
                      </span>
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-purple-100/80 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-pink)] transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      {item.summary}
                    </p>
                    <span className="mt-3 inline-block text-xs font-medium text-[var(--accent-lavender)]">
                      Read original message →
                    </span>
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detailed Modal */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveItem(null)}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="scrap-card max-w-lg w-full p-6 sm:p-8 relative"
            >
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close detail"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-pink-100/80 dark:bg-white/10 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-pink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-200">
                  {activeItem.date}
                </span>
                <span className="text-xs font-medium px-3 py-1 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-200">
                  {activeItem.tag}
                </span>
              </div>

              <h3 className="font-serif-display text-2xl font-bold text-[var(--text-primary)] mb-2">
                {activeItem.title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-5">
                {activeItem.summary}
              </p>

              <div className="rounded-2xl bg-[var(--bg-soft)] border border-pink-200/60 dark:border-pink-400/20 p-4 mb-5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-pink)] mb-2">
                  <Quote className="w-3.5 h-3.5" />
                  Original Message ({activeItem.sender})
                </div>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed italic">
                  {activeItem.quote}
                </p>
              </div>

              <p className="font-handwriting text-xl text-[var(--accent-lavender)] leading-snug mb-5">
                {activeItem.reflection}
              </p>

              {activeItem.isoDate && (
                <button
                  type="button"
                  onClick={() => {
                    const chosen = { isoDate: activeItem.isoDate, title: activeItem.title };
                    setActiveItem(null);
                    setFullChat(chosen);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-sm font-semibold shadow-md hover:scale-[1.02] transition cursor-pointer"
                >
                  <MessageCircleHeart className="w-4 h-4" />
                  <span>Open Full Exact Conversation</span>
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Exact Chat Modal */}
      <ExactChatModal
        isoDate={fullChat?.isoDate}
        title={fullChat?.title}
        onClose={() => setFullChat(null)}
      />
    </section>
  );
}
