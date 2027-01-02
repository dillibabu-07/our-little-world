import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, MessageCircleHeart } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import ExactChatModal from '../components/ExactChatModal';

const STAGES = [
  {
    id: 'st-1',
    label: 'Strangers',
    emoji: '🌧️',
    date: 'October 6, 2025',
    isoDate: '2025-10-06',
    explanation: 'It started with one simple "Hey" and complaining about a crowded, rain-soaked bus.',
    quote: '"Ean bus la place eh illa · But mazha la ella seats um nenanjiduchu" — "Shal le thodachiko"',
  },
  {
    id: 'st-2',
    label: 'Conversations',
    emoji: '💬',
    date: 'October 20, 2025',
    isoDate: '2025-10-20',
    explanation: 'Daily banter, college help, festival wishes, and the very first "good brother" arrived naturally.',
    quote: '"Haa good brother 😁"',
  },
  {
    id: 'st-3',
    label: 'Familiarity',
    emoji: '🤣',
    date: 'November 12, 2025',
    isoDate: '2025-11-12',
    explanation: '637 messages in a single day — teasing, laughing, and sharing family moments effortlessly.',
    quote: '"Peruku etha ooru puththur (puriyadha ooru🤣)"',
  },
  {
    id: 'st-4',
    label: 'Trust',
    emoji: '🫶',
    date: 'January 1, 2026',
    isoDate: '2026-01-01',
    explanation: 'Opening up about hurts, repairing misunderstandings, and stepping into 2026 with warmth.',
    quote: '"Wishing you a very Happy New Year ra thammuduuuuu! ... Luv u too 🫶🏻"',
  },
  {
    id: 'st-5',
    label: 'Special Bond',
    emoji: '💗',
    date: 'December 22, 2026',
    isoDate: '2026-12-22',
    explanation: '440 active days later — genuine appreciation for how both stood by and treated each other.',
    quote: '"🥹 Thanks for the way you treated me."',
  },
];

export default function JourneyMapSection() {
  const [active, setActive] = useState(STAGES[0]);
  const [chatModal, setChatModal] = useState(null);

  return (
    <section id="journey-map" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-5xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="step by step"
          title="Relationship Journey Map"
          subtitle="Tap each stage to trace how we grew from a rainy bus chat into a lasting sibling bond."
        />

        {/* Horizontal step buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-8">
          {STAGES.map((st, idx) => (
            <div key={st.id} className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setActive(st)}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                  active.id === st.id
                    ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent shadow-md scale-105'
                    : 'bg-white/85 dark:bg-white/10 text-[var(--text-secondary)] border-pink-200/70 dark:border-pink-400/20'
                }`}
              >
                <span>{st.emoji}</span>
                <span>{st.label}</span>
              </button>
              {idx < STAGES.length - 1 && (
                <ArrowRight className="w-4 h-4 text-pink-300 hidden sm:block" />
              )}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="scrap-card tape-strip p-7 sm:p-9 max-w-2xl mx-auto text-center"
          >
            <span className="text-4xl block mb-2">{active.emoji}</span>
            <span className="text-xs font-semibold text-[var(--accent-pink)]">{active.date}</span>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1 mb-3">
              {active.label}
            </h3>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed mb-4">
              {active.explanation}
            </p>
            <blockquote className="rounded-2xl bg-[var(--bg-soft)] p-4 italic text-sm text-[var(--text-primary)] mb-5">
              {active.quote}
            </blockquote>
            <button
              type="button"
              onClick={() => setChatModal({ isoDate: active.isoDate, title: `${active.label} · ${active.date}` })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer hover:scale-105 transition"
            >
              <MessageCircleHeart className="w-4 h-4" /> Open Full Chat From This Day
            </button>
          </motion.div>
        </AnimatePresence>
      </div>

      <ExactChatModal
        isoDate={chatModal?.isoDate}
        title={chatModal?.title}
        onClose={() => setChatModal(null)}
      />
    </section>
  );
}
