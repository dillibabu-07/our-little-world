import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircleHeart, Image as ImageIcon, Loader2, AlertCircle } from 'lucide-react';

export default function ExactChatModal({ isoDate, title, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!isoDate) return;
    let cancelled = false;
    setLoading(true);
    setMissing(false);
    setData(null);

    fetch(`/data/dates/${isoDate}.json`)
      .then((res) => {
        if (!res.ok) throw new Error('missing');
        return res.json();
      })
      .then((json) => {
        if (!cancelled) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMissing(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isoDate]);

  useEffect(() => {
    if (!isoDate) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isoDate]);

  if (!isoDate) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 18 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl h-[88vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border border-pink-200/60 dark:border-pink-400/20 bg-[#FFF8F4] dark:bg-[#1B121A]"
        >
          {/* Header */}
          <div className="px-5 py-4 bg-gradient-to-r from-pink-100 via-[#FFF2F6] to-purple-100 dark:from-[#2C1B28] dark:via-[#241621] dark:to-[#241933] border-b border-pink-200/50 dark:border-pink-400/15 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white dark:bg-pink-500/20 flex items-center justify-center shrink-0 shadow-sm">
                <MessageCircleHeart className="w-5 h-5 text-[var(--accent-pink)]" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif-display text-base sm:text-lg font-bold text-[var(--text-primary)] truncate">
                  {title || 'Original WhatsApp Conversation'}
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {data
                    ? `${data.displayDate} · ${data.count} original messages`
                    : isoDate}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close conversation"
              className="w-9 h-9 rounded-full bg-white/80 dark:bg-white/10 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-pink)] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable exact chat body */}
          <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-2.5 paper-texture">
            {loading && (
              <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-pink-400" />
                <span className="text-sm">Loading exact messages...</span>
              </div>
            )}

            {missing && (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 gap-2">
                <AlertCircle className="w-8 h-8 text-pink-400" />
                <h4 className="font-serif-display text-xl font-semibold text-[var(--text-primary)]">
                  Conversation Unavailable
                </h4>
                <p className="text-sm text-[var(--text-secondary)] max-w-sm">
                  There are no exported WhatsApp messages available for <strong>{isoDate}</strong>.
                </p>
              </div>
            )}

            {data && (
              <>
                {/* Date separator */}
                <div className="flex justify-center my-2">
                  <span className="px-4 py-1 rounded-full text-[11px] font-semibold bg-white/90 dark:bg-[#2B1D29] text-[var(--text-secondary)] border border-pink-200/60 dark:border-pink-400/20 shadow-sm">
                    {data.displayDate}
                  </span>
                </div>

                {data.messages.map((m, idx) => {
                  if (m.isSystem) {
                    return (
                      <div key={idx} className="flex justify-center my-2">
                        <span className="px-3 py-1 rounded-xl text-[11px] text-center bg-amber-50/90 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200 border border-amber-200/60 dark:border-amber-500/20 max-w-md">
                          {m.text}
                        </span>
                      </div>
                    );
                  }

                  const isJaanu = m.role === 'jaanu';
                  return (
                    <div
                      key={idx}
                      className={`flex flex-col ${isJaanu ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[78%] px-3.5 py-2 shadow-sm border whitespace-pre-wrap break-words ${
                          isJaanu
                            ? 'bg-pink-100/95 dark:bg-pink-500/25 text-rose-950 dark:text-pink-50 border-pink-200/80 dark:border-pink-400/25 rounded-2xl rounded-tl-sm'
                            : 'bg-purple-100/95 dark:bg-purple-500/25 text-indigo-950 dark:text-purple-50 border-purple-200/80 dark:border-purple-400/25 rounded-2xl rounded-tr-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-0.5">
                          <span className="text-[10px] font-bold opacity-75">
                            {m.sender}
                          </span>
                          <span className="text-[9px] opacity-65 shrink-0">
                            {m.time}
                          </span>
                        </div>

                        {m.isMedia ? (
                          <div className="flex items-center gap-1.5 text-xs italic opacity-85 py-0.5">
                            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{m.text}</span>
                          </div>
                        ) : (
                          <p className="text-xs sm:text-sm leading-relaxed">{m.text}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          {/* Footer legend */}
          <div className="px-5 py-2.5 bg-white/80 dark:bg-[#221620] border-t border-pink-200/40 dark:border-pink-400/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] shrink-0">
            <span>Exact unedited messages from WhatsApp export</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-pink-300" /> Jaanu Akka
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-300" /> Thambi Dilli
              </span>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
