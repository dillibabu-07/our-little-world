import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, X, Heart, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SecretKeyModal({ card, onClose, onUnlocked }) {
  const { verifyPin } = useAuth();
  const [keyInput, setKeyInput] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setKeyInput('');
    setError('');
  }, [card]);

  if (!card) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (keyInput.trim().length < 4) {
      setError('Please enter all 4 digits 💗');
      return;
    }
    setChecking(true);
    setError('');
    try {
      await verifyPin(keyInput.trim());
      onUnlocked(card);
    } catch (err) {
      setError(err?.message || "Oops! That's not the right key to this little world 😅💗");
    } finally {
      setChecking(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 16 }}
          onClick={(e) => e.stopPropagation()}
          className="scrap-card max-w-sm w-full p-6 sm:p-7 relative text-center"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-pink-100/80 dark:bg-white/10 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-pink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-100 to-purple-100 dark:from-pink-500/20 dark:to-purple-500/20 flex items-center justify-center mb-4">
            <Lock className="w-5 h-5 text-[var(--accent-pink)]" />
          </div>

          <span className="text-xs font-semibold text-[var(--accent-pink)] block mb-1">
            {card.date}
          </span>
          <h3 className="font-serif-display text-xl font-bold text-[var(--text-primary)] mb-1.5">
            Unlock This Memory
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mb-5">
            Enter our 4-digit PIN to open the exact original WhatsApp conversation for <strong>{card.title}</strong>.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              placeholder="••••"
              className="w-full text-center tracking-[0.5em] font-semibold text-lg px-4 py-3 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 dark:border-pink-400/25 text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-pink-300/80"
            />

            {error && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={checking}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-sm font-semibold shadow-md hover:scale-[1.02] disabled:opacity-70 transition cursor-pointer"
            >
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Heart className="w-4 h-4 fill-white" />}
              <span>{checking ? 'Verifying...' : 'Unlock Full Conversation'}</span>
            </button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
