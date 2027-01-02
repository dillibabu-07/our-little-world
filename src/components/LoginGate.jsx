import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Sparkles, ArrowRight, ImagePlus, Music, Pause, ShieldCheck, Loader2 } from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { useMusic } from '../context/MusicContext';
import { useAuth } from '../context/AuthContext';
import FloatingHearts from './FloatingHearts';

export default function LoginGate({ onEnter, initialStage = 'login' }) {
  const [stage, setStage] = useState(initialStage); // 'login' | 'welcome'
  const [digits, setDigits] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [heartBurst, setHeartBurst] = useState(0);
  const inputRefs = useRef([]);

  const { isPlaying, togglePlay } = useMusic();
  const { activePerson, setActivePerson, verifyPin, supabaseReady, sessionMessage } = useAuth();

  const handleDigitChange = (idx, raw) => {
    const val = raw.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = val;
    setDigits(next);
    if (error) setError('');
    if (val && idx < 3) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', ''];
    pasted.split('').forEach((ch, i) => {
      next[i] = ch;
    });
    setDigits(next);
    inputRefs.current[Math.min(3, pasted.length)]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const pin = digits.join('');
    if (pin.length < 4) {
      setError('Please enter all 4 digits of our secret PIN 💗');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await verifyPin(pin);
      setHeartBurst((b) => b + 1);
      setStage('welcome');
    } catch (err) {
      setError(err?.message || "Oops! That's not the right key to this little world 😅💗");
      setDigits(['', '', '', '']);
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100svh] relative flex items-center justify-center px-4 py-10 overflow-hidden bg-gradient-to-br from-[#FFF4F7] via-[#FFF9F2] to-[#F4ECFC] dark:from-[#1A1019] dark:via-[#170F16] dark:to-[#1E1428]">
      <FloatingHearts />

      <div className="pointer-events-none absolute -top-20 -left-16 w-80 h-80 rounded-full bg-pink-200/50 dark:bg-pink-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 w-96 h-96 rounded-full bg-purple-200/45 dark:bg-purple-500/15 blur-3xl" />

      <AnimatePresence mode="wait">
        {stage === 'login' ? (
          <motion.div
            key="login-stage"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-md scrap-card tape-strip p-6 sm:p-8 bg-white/92 dark:bg-[#221620]/92 backdrop-blur-md text-center"
          >
            {/* Central glowing photo frame */}
            <div className="relative mx-auto w-44 h-44 sm:w-48 sm:h-48 mb-4">
              <div className="absolute -inset-1.5 rounded-[2rem] bg-gradient-to-tr from-pink-300 via-rose-200 to-purple-300 opacity-75 blur-md animate-pulse" />
              <div className="relative w-full h-full rounded-[1.75rem] overflow-hidden border-[3px] border-white dark:border-pink-200/30 shadow-xl bg-pink-50 dark:bg-pink-950/30 flex items-center justify-center">
                {!imgError ? (
                  <img
                    src={APP_CONFIG.LOGIN_PHOTO}
                    alt={APP_CONFIG.LOGIN_PHOTO_ALT}
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-4 text-center text-[var(--text-muted)]">
                    <ImagePlus className="w-8 h-8 mb-2 text-pink-300" />
                    <span className="text-xs">
                      Add photo4.jpeg inside <code className="text-[10px]">public/images/</code>
                    </span>
                  </div>
                )}
              </div>
              <motion.span
                animate={{ y: [0, -6, 0], rotate: [-6, 6, -6] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -top-2 -right-2 text-2xl select-none"
              >
                💗
              </motion.span>
            </div>

            <p className="font-handwriting text-xl sm:text-[1.35rem] leading-snug text-[var(--accent-pink)] mb-4 px-2">
              &ldquo;{APP_CONFIG.LOGIN_PHOTO_LINE}&rdquo;
            </p>

            <h1 className="font-serif-display text-3xl font-bold text-[var(--text-primary)] mb-1">
              Our Little World 💗
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mb-5">
              Enter our shared 4-digit PIN to step inside.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Friendly display label — equal access for both */}
              <div className="grid grid-cols-2 gap-2">
                {['Jaanu Akka', 'Thambi Dilli'].map((person) => {
                  const selected = activePerson === person;
                  return (
                    <button
                      key={person}
                      type="button"
                      onClick={() => setActivePerson(person)}
                      className={`py-2 px-3 rounded-2xl text-xs font-semibold border transition cursor-pointer ${
                        selected
                          ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent shadow-sm'
                          : 'bg-[var(--bg-soft)] text-[var(--text-secondary)] border-pink-200/70 dark:border-pink-400/20 hover:border-pink-300'
                      }`}
                    >
                      {person === 'Jaanu Akka' ? '💗 Jaanu Akka' : '🤍 Thambi Dilli'}
                    </button>
                  );
                })}
              </div>

              {/* 4-digit PIN boxes */}
              <div className="flex justify-center gap-2 sm:gap-3 pt-1" onPaste={handlePaste}>
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="password"
                    inputMode="numeric"
                    maxLength={1}
                    autoFocus={idx === 0}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    aria-label={`PIN digit ${idx + 1}`}
                    className="w-12 h-12 sm:w-16 sm:h-16 text-center text-xl sm:text-2xl font-bold rounded-2xl bg-[var(--bg-soft)] border-2 border-pink-200/80 dark:border-pink-400/25 text-[var(--text-primary)] focus:outline-none focus:border-pink-400 focus:ring-4 focus:ring-pink-200/50 transition shadow-sm"
                  />
                ))}
              </div>

              <AnimatePresence>
                {(error || sessionMessage) && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-500/25 rounded-2xl px-4 py-2.5 text-center"
                  >
                    {error || sessionMessage}
                  </motion.p>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-sm shadow-lg shadow-pink-300/45 hover:scale-[1.02] disabled:opacity-70 transition cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Heart className="w-4 h-4 fill-white" />
                )}
                <span>{submitting ? 'Unlocking...' : 'Enter Our Little World'}</span>
              </button>
            </form>

            <p className="mt-5 text-[10px] text-[var(--text-muted)] flex items-center justify-center gap-1 leading-relaxed">
              <ShieldCheck className="w-3 h-3 text-pink-400 shrink-0" />
              {supabaseReady
                ? 'Server-verified PIN · 30-min HttpOnly session · Supabase protected.'
                : 'Server-verified PIN · 30-min HttpOnly session cookie.'}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="welcome-stage"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-lg scrap-card p-8 sm:p-12 bg-white/92 dark:bg-[#221620]/95 backdrop-blur-md text-center overflow-hidden"
          >
            <div key={heartBurst} className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {['💗', '💕', '🥹', '✨', '🤍', '💖', '🌸', '💗'].map((glyph, i) => {
                const angle = (i / 8) * Math.PI * 2;
                return (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                    animate={{
                      opacity: [0, 1, 0],
                      x: Math.cos(angle) * 145,
                      y: Math.sin(angle) * 125,
                      scale: [0.5, 1.35, 0.9],
                    }}
                    transition={{ duration: 1.8, ease: 'easeOut', delay: i * 0.04 }}
                    className="absolute text-2xl"
                  >
                    {glyph}
                  </motion.span>
                );
              })}
            </div>

            <motion.div
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-pink-100 to-purple-100 dark:from-pink-500/25 dark:to-purple-500/25 flex items-center justify-center mb-5 shadow-inner"
            >
              <Sparkles className="w-7 h-7 text-[var(--accent-pink)]" />
            </motion.div>

            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-snug mb-3">
              {activePerson === 'Jaanu Akka'
                ? 'Finally! You made it into your little world. Welcome, Akka! 🥹💗'
                : 'Welcome home, Thambi Dilli! Our shared little world is ready. 🤍💗'}
            </h2>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed mb-7 max-w-sm mx-auto">
              Every little memory here belongs to both of us.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white dark:bg-white/10 border border-pink-300/70 dark:border-pink-400/30 text-[var(--accent-pink)] font-semibold text-sm shadow-sm hover:bg-pink-50 dark:hover:bg-white/15 transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Music className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause Our Song' : 'Play Our Song 🎵'}</span>
              </button>

              <button
                type="button"
                onClick={onEnter}
                className="w-full sm:w-auto group inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-sm shadow-lg shadow-pink-300/45 hover:scale-[1.03] transition cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-white" />
                <span>Explore Our Memories</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
