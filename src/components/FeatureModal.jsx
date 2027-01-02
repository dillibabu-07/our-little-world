import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';

export default function FeatureModal({ open, title, subtitle, emoji, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92svh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border border-pink-200/70 dark:border-pink-400/20 bg-[#FFF8F4] dark:bg-[#1B121A]"
          >
            <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-pink-100 via-[#FFF2F6] to-purple-100 dark:from-[#2C1B28] dark:via-[#241621] dark:to-[#241933] border-b border-pink-200/50 dark:border-pink-400/15 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {emoji && <span className="text-2xl shrink-0">{emoji}</span>}
                <div className="min-w-0">
                  <h3 className="font-serif-display text-lg sm:text-xl font-bold text-[var(--text-primary)] truncate">
                    {title}
                  </h3>
                  {subtitle && (
                    <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close feature"
                className="w-9 h-9 rounded-full bg-white/85 dark:bg-white/10 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-pink)] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 paper-texture min-w-0">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function FeatureLoader() {
  return (
    <div className="py-16 flex flex-col items-center justify-center text-[var(--text-muted)] gap-2">
      <Loader2 className="w-6 h-6 animate-spin text-pink-400" />
      <span className="text-sm">Opening this little moment...</span>
    </div>
  );
}
