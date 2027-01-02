import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircleHeart } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import conversations from '../data/conversations.json';

const CATEGORIES = [
  'All',
  'Love',
  'Care',
  'Emotional',
  'Funny',
  'Apologies',
  'Important Moments',
];

export default function ConversationsSection() {
  const [activeCategory, setActiveCategory] = useState('All');

  const filtered =
    activeCategory === 'All'
      ? conversations
      : conversations.filter((c) => c.category === activeCategory);

  return (
    <section id="conversations" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="in our own words"
          title="Our Conversations"
          subtitle="Selected verbatim WhatsApp exchanges preserved just as they were sent. Pink bubbles are Jaanu Akka; lavender bubbles are Thambi Dilli."
        />

        {/* Category filters */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition cursor-pointer ${
                activeCategory === cat
                  ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent shadow-sm'
                  : 'bg-white/80 dark:bg-white/10 text-[var(--text-secondary)] border-pink-200/60 dark:border-pink-300/20 hover:border-pink-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Cards grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="grid md:grid-cols-2 gap-6"
          >
            {filtered.map((conv) => (
              <div
                key={conv.id}
                className="scrap-card p-5 sm:p-6 flex flex-col justify-between hover:-translate-y-0.5 transition-transform"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-pink)]">
                      <MessageCircleHeart className="w-3.5 h-3.5" />
                      {conv.date}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-200">
                      {conv.category}
                    </span>
                  </div>

                  <h3 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] mb-1">
                    {conv.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mb-4">
                    {conv.context}
                  </p>

                  {/* Chat bubbles */}
                  <div className="space-y-2.5 rounded-2xl bg-[var(--bg-canvas)] p-3.5 sm:p-4 border border-pink-100 dark:border-pink-400/10">
                    {conv.messages.map((m, i) => {
                      const isJaanu = m.sender === 'jaanu';
                      return (
                        <div
                          key={i}
                          className={`flex flex-col ${isJaanu ? 'items-start' : 'items-end'}`}
                        >
                          <span className="text-[10px] font-medium text-[var(--text-muted)] px-2 mb-0.5">
                            {isJaanu ? 'Jaanu Akka 💗' : 'Thambi Dilli 🤍'} · {m.time}
                          </span>
                          <div
                            className={`max-w-[88%] px-3.5 py-2 text-xs sm:text-sm leading-relaxed shadow-sm ${
                              isJaanu
                                ? 'bg-pink-100/95 dark:bg-pink-500/25 text-rose-950 dark:text-pink-50 rounded-2xl rounded-tl-sm border border-pink-200/70 dark:border-pink-400/25'
                                : 'bg-purple-100/95 dark:bg-purple-500/25 text-indigo-950 dark:text-purple-50 rounded-2xl rounded-tr-sm border border-purple-200/70 dark:border-purple-400/25'
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
