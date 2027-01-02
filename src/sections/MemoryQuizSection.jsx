import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';

const QUESTIONS = [
  {
    q: 'When did our very first exported WhatsApp conversation happen?',
    options: ['September 15, 2025', 'October 6, 2025', 'November 2, 2025', 'December 1, 2025'],
    answer: 1,
    fact: 'October 6, 2025 — starting with a rain-soaked bus ride and 406 messages on day one!',
  },
  {
    q: 'Which single day had the highest message count in the entire export?',
    options: ['October 31, 2025', 'November 12, 2025 (637 msgs)', 'December 25, 2025', 'January 1, 2026'],
    answer: 1,
    fact: 'November 12, 2025 hit a massive 637 messages — full of jokes and wordplay.',
  },
  {
    q: 'Which month had the most messages overall?',
    options: ['October 2025', 'November 2025', 'December 2025 (7,907 msgs)', 'January 2026'],
    answer: 2,
    fact: 'December 2025 peaked at 7,907 messages, followed closely by January 2026 (7,072).',
  },
  {
    q: 'At what exact hour do we chat the MOST across the whole export?',
    options: ['10 AM', '2 PM', '6 PM', '9 PM (7,998 msgs)'],
    answer: 3,
    fact: '9 PM is our #1 chatting hour — with 8 PM right behind at 7,304 messages.',
  },
  {
    q: 'On how many days out of 450 calendar days did we text?',
    options: ['290 days', '365 days', '440 days', '412 days'],
    answer: 2,
    fact: '440 active days out of 450! Only one 5-day pause appeared in May 2026.',
  },
];

export default function MemoryQuizSection() {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = QUESTIONS[step];

  const handlePick = (idx) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === current.answer) setScore((s) => s + 1);
  };

  const handleNext = () => {
    if (step + 1 >= QUESTIONS.length) {
      setDone(true);
    } else {
      setStep((s) => s + 1);
      setSelected(null);
    }
  };

  const replay = () => {
    setStep(0);
    setSelected(null);
    setScore(0);
    setDone(false);
  };

  return (
    <section id="quiz" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-3xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="play a little game"
          title="How Well Do You Remember Us?"
          subtitle="Five quick questions based on real verified numbers from our WhatsApp export."
        />

        <div className="scrap-card tape-strip p-6 sm:p-9">
          {!done ? (
            <>
              <div className="flex justify-between text-xs font-medium text-[var(--text-muted)] mb-2">
                <span>Question {step + 1} of {QUESTIONS.length}</span>
                <span>Score: {score}</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-soft)] overflow-hidden mb-6">
                <div
                  className="h-full bg-gradient-to-r from-pink-400 to-purple-400 transition-all duration-300"
                  style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }}
                />
              </div>

              <h3 className="font-serif-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] mb-5">
                {current.q}
              </h3>

              <div className="space-y-3">
                {current.options.map((opt, idx) => {
                  const isPicked = selected === idx;
                  const isCorrect = idx === current.answer;
                  let style = 'bg-[var(--bg-canvas)] border-pink-200/60 dark:border-pink-400/20 hover:border-pink-400';
                  if (selected !== null) {
                    if (isCorrect) style = 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-400 text-emerald-800 dark:text-emerald-200';
                    else if (isPicked) style = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-800 dark:text-rose-200';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handlePick(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-2xl border text-sm font-medium flex items-center justify-between transition cursor-pointer ${style}`}
                    >
                      <span>{opt}</span>
                      {selected !== null && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                      {selected !== null && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-rose-500" />}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence>
                {selected !== null && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5 p-4 rounded-2xl bg-[var(--bg-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <p className="text-xs sm:text-sm text-[var(--text-primary)]">{current.fact}</p>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {step + 1 >= QUESTIONS.length ? 'See Result' : 'Next →'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          ) : (
            <div className="text-center py-6 space-y-4">
              <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
              <h3 className="font-serif-display text-3xl font-bold text-[var(--text-primary)]">
                You scored {score} / {QUESTIONS.length}! 💗
              </h3>
              <p className="font-handwriting text-2xl text-[var(--accent-pink)]">
                {score === QUESTIONS.length
                  ? 'You remember our little world like a pro, Akka! 🥹'
                  : 'Either way, every single memory is still right here for us.'}
              </p>
              <button
                type="button"
                onClick={replay}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
