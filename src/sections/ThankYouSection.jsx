import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, MailOpen, Sparkles } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import surprises from '../data/surprises.json';

export default function ThankYouSection() {
  const [revealed, setRevealed] = useState(false);
  const [burst, setBurst] = useState(0);
  const letter = surprises.thankYouLetter;

  const handleFinalSurprise = () => {
    setRevealed(true);
    setBurst((b) => b + 1);
  };

  return (
    <section id="thank-you" className="py-20 sm:py-28 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-3xl mx-auto w-full min-w-0 space-y-16">
        {/* Dedicated One Little Thank You section */}
        <div>
          <SectionHeader
            kicker="one last page"
            title={letter.heading}
            subtitle="From my heart, in the simplest way I know how to say it."
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="scrap-card tape-strip p-7 sm:p-12 bg-gradient-to-br from-[#FFFDFB] via-[#FFF4F8] to-[#F6F0FC] dark:from-[#261823] dark:via-[#241522] dark:to-[#1F162A]"
          >
            <p className="font-handwriting text-3xl sm:text-4xl text-[var(--accent-pink)] mb-6">
              {letter.salutation}
            </p>

            <div className="space-y-4 text-sm sm:text-base text-[var(--text-primary)] leading-[1.9]">
              {letter.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className="mt-7 p-5 rounded-2xl bg-[var(--bg-soft)]/90 border border-pink-200/60 dark:border-pink-400/20 space-y-1.5 text-sm sm:text-base font-medium text-[var(--text-primary)]">
              {letter.closing.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>

            <div className="mt-8 pt-5 border-t border-pink-200/50 dark:border-pink-400/15">
              <p className="text-sm text-[var(--text-secondary)]">{letter.signOff}</p>
              <p className="font-handwriting text-3xl sm:text-4xl text-[var(--accent-pink)] mt-1">
                {letter.signature}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Final Surprise Reveal */}
        <div id="final-surprise" className="text-center">
          <motion.button
            type="button"
            onClick={handleFinalSurprise}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            className="relative inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-base shadow-xl shadow-pink-300/45 dark:shadow-pink-900/45 cursor-pointer"
          >
            <MailOpen className="w-5 h-5" />
            <span>{surprises.finalSurprise.buttonLabel}</span>
          </motion.button>

          <AnimatePresence>
            {revealed && (
              <motion.div
                key="final-card"
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55 }}
                className="relative mt-8 scrap-card p-8 sm:p-10 bg-gradient-to-br from-pink-50 via-white to-purple-50 dark:from-[#2C1A28] dark:via-[#221620] dark:to-[#221933] overflow-hidden"
              >
                {/* Heart burst */}
                <div key={burst} className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  {['💗', '💕', '🤍', '✨', '💖', '🌸', '🥹', '💗'].map((glyph, i) => {
                    const angle = (i / 8) * Math.PI * 2;
                    return (
                      <motion.span
                        key={i}
                        initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                        animate={{
                          opacity: [0, 1, 0],
                          x: Math.cos(angle) * 160,
                          y: Math.sin(angle) * 110,
                          scale: [0.5, 1.3, 0.9],
                        }}
                        transition={{ duration: 1.9, ease: 'easeOut', delay: i * 0.04 }}
                        className="absolute text-2xl"
                      >
                        {glyph}
                      </motion.span>
                    );
                  })}
                </div>

                <Sparkles className="w-6 h-6 text-pink-400 mx-auto mb-4" />
                <div className="space-y-4 max-w-xl mx-auto">
                  {surprises.finalSurprise.messageLines.map((line, i) => (
                    <p
                      key={i}
                      className={
                        i === 0
                          ? 'font-serif-display text-xl sm:text-2xl text-[var(--text-primary)] leading-relaxed'
                          : 'font-handwriting text-3xl text-[var(--accent-pink)]'
                      }
                    >
                      {line}
                    </p>
                  ))}
                </div>
                <div className="mt-6 flex items-center justify-center gap-1.5 text-pink-400">
                  <Heart className="w-4 h-4 fill-pink-400" />
                  <Heart className="w-5 h-5 fill-rose-400 text-rose-400" />
                  <Heart className="w-4 h-4 fill-purple-400 text-purple-400" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
