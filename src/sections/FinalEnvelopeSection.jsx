import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, RotateCcw, Heart, Sparkles } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';

const FINAL_LETTER_PARAGRAPHS = [
  'Thank you for coming into my life.',
  'Thank you for being part of my little world.',
  "I know I'm not always perfect. Sometimes I expect too much, sometimes I misunderstand things, and sometimes I don't know how to express what I feel.",
  'But one thing I genuinely want you to know is that I value this bond.',
  'I hope we continue to understand each other, respect each other and create many more beautiful memories.',
  'You are not just a part of my conversations. You became a part of my memories.',
  'Thank you for being my Jaanu Akka.',
];

export default function FinalEnvelopeSection() {
  const [opened, setOpened] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [showExit, setShowExit] = useState(false);

  const openEnvelope = () => {
    setOpened(true);
    setBurstKey((k) => k + 1);
  };

  const replayEnvelope = () => {
    setOpened(false);
    setTimeout(() => {
      setOpened(true);
      setBurstKey((k) => k + 1);
    }, 320);
  };

  return (
    <section id="final-envelope" className="py-20 sm:py-28 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-3xl mx-auto w-full min-w-0 space-y-20">
        {/* O. Final Secret Envelope */}
        <div className="text-center">
          <SectionHeader
            kicker="one sealed secret"
            title="The Final Envelope 💌"
            subtitle="There's something I haven't told you yet..."
          />

          <AnimatePresence mode="wait">
            {!opened ? (
              <motion.button
                key="sealed"
                type="button"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85, rotateX: 40 }}
                whileHover={{ scale: 1.05, y: -4 }}
                whileTap={{ scale: 0.97 }}
                onClick={openEnvelope}
                className="mx-auto w-full max-w-sm aspect-[16/10] scrap-card bg-gradient-to-br from-pink-100 via-[#FFF4F8] to-purple-100 dark:from-[#331E2D] dark:via-[#261823] dark:to-[#241B35] border-2 border-pink-300/70 dark:border-pink-400/35 flex flex-col items-center justify-center gap-3 shadow-xl cursor-pointer relative overflow-hidden"
              >
                <div className="w-16 h-16 rounded-full bg-white/90 dark:bg-pink-500/25 flex items-center justify-center shadow-md">
                  <Mail className="w-8 h-8 text-[var(--accent-pink)]" />
                </div>
                <p className="font-handwriting text-2xl text-[var(--text-primary)] px-4">
                  There&apos;s something I haven&apos;t told you yet...
                </p>
                <span className="text-xs font-semibold text-[var(--accent-pink)]">
                  Tap to break the seal 💗
                </span>
              </motion.button>
            ) : (
              <motion.div
                key="opened"
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="relative scrap-card tape-strip p-7 sm:p-12 text-left bg-gradient-to-br from-[#FFFDFB] via-[#FFF4F8] to-[#F6F0FC] dark:from-[#261823] dark:via-[#241522] dark:to-[#1F162A] overflow-hidden"
              >
                <div key={burstKey} className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  {['💗', '💕', '🤍', '✨', '💖', '🥹', '🌸', '💗'].map((g, i) => {
                    const angle = (i / 8) * Math.PI * 2;
                    return (
                      <motion.span
                        key={i}
                        initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                        animate={{
                          opacity: [0, 1, 0],
                          x: Math.cos(angle) * 180,
                          y: Math.sin(angle) * 130,
                          scale: [0.5, 1.35, 0.9],
                        }}
                        transition={{ duration: 2, ease: 'easeOut', delay: i * 0.04 }}
                        className="absolute text-2xl"
                      >
                        {g}
                      </motion.span>
                    );
                  })}
                </div>

                <div className="space-y-4 font-handwriting text-2xl sm:text-[1.75rem] text-[var(--text-primary)] leading-relaxed">
                  {FINAL_LETTER_PARAGRAPHS.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                  <p className="pt-3 text-[var(--accent-pink)]">
                    With lots of love,<br />
                    Your Thambi. 💗
                  </p>
                </div>

                <div className="mt-8 pt-4 border-t border-pink-200/50 dark:border-pink-400/15 flex justify-end">
                  <button
                    type="button"
                    onClick={replayEnvelope}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--bg-soft)] text-xs font-semibold text-[var(--accent-pink)] hover:bg-pink-100 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Replay Animation
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* N. Exit Surprise */}
        <div id="finish" className="text-center pt-6">
          <button
            type="button"
            onClick={() => setShowExit(true)}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white/90 dark:bg-white/10 border border-pink-300/70 dark:border-pink-400/30 text-[var(--accent-pink)] font-semibold text-sm shadow-sm hover:scale-105 transition cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-pink-400 text-pink-400" />
            <span>Finish Exploring</span>
          </button>

          <AnimatePresence>
            {showExit && (
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                className="mt-6 scrap-card p-8 max-w-md mx-auto space-y-3"
              >
                <Sparkles className="w-6 h-6 text-pink-400 mx-auto" />
                <h3 className="font-serif-display text-2xl font-bold text-[var(--text-primary)]">
                  Leaving already, Akka? 🥺
                </h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  Take one more smile with you before you go.
                </p>
                <p className="font-handwriting text-2xl text-[var(--accent-pink)] pt-2">
                  Thank you for spending a little time in my little world. Come back whenever you want. 💗
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
