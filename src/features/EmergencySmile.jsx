import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2 } from 'lucide-react';
import { listPhotos, listMemories, listCollection, listVoices } from '../lib/sharedStore';

const REMINDERS = [
  'You are genuinely appreciated more than words say.',
  'Ordinary days feel lighter with you in my corner.',
  'Take a deep breath — you are doing better than you think.',
  'Thank you for being real, honest, and caring.',
];

const CATEGORIES = [
  { id: 'photo', label: 'Photos' },
  { id: 'memory', label: 'Memories' },
  { id: 'jar', label: 'Appreciation' },
  { id: 'voice', label: 'Voice Notes' },
  { id: 'reminder', label: 'Reminders' },
];

export default function EmergencySmile() {
  const [enabled, setEnabled] = useState({
    photo: true,
    memory: true,
    jar: true,
    voice: true,
    reminder: true,
  });
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(false);

  const toggleCat = (id) =>
    setEnabled((prev) => ({ ...prev, [id]: !prev[id] }));

  const triggerSmile = useCallback(async () => {
    setLoading(true);
    try {
      const pool = [];
      if (enabled.reminder) {
        REMINDERS.forEach((r) =>
          pool.push({ kind: 'Positive Reminder', text: r, emoji: '💗' })
        );
      }
      const tasks = [];
      if (enabled.photo) tasks.push(listPhotos().then((rows) => rows.forEach((p) => pool.push({ kind: 'Favourite Photo', title: p.caption, image: p.image_url, emoji: '📸' }))).catch(() => {}));
      if (enabled.memory) tasks.push(listMemories().then((rows) => rows.forEach((m) => pool.push({ kind: 'Shared Memory', title: m.title, text: m.note, image: m.image_url, emoji: '✨' }))).catch(() => {}));
      if (enabled.jar) tasks.push(listCollection('appreciation_jar', []).then((rows) => rows.forEach((a) => pool.push({ kind: 'Appreciation Note', text: a.body, author: a.added_by, emoji: '🫙' }))).catch(() => {}));
      if (enabled.voice) tasks.push(listVoices().then((rows) => rows.forEach((v) => pool.push({ kind: 'Voice Note', title: v.title, audio: v.audio_url, author: v.added_by, emoji: '🎙️' }))).catch(() => {}));
      await Promise.all(tasks);

      if (pool.length > 0) {
        setItem(pool[Math.floor(Math.random() * pool.length)]);
      } else {
        setItem({ kind: 'Positive Reminder', text: REMINDERS[0], emoji: '💗' });
      }
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  return (
    <div className="space-y-6 text-center">
      <div className="flex flex-wrap justify-center gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => toggleCat(c.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              enabled[c.id]
                ? 'bg-pink-100 dark:bg-pink-500/25 border-pink-300 text-pink-800 dark:text-pink-100'
                : 'bg-white/60 dark:bg-white/5 border-pink-200/40 text-[var(--text-muted)]'
            }`}
          >
            {enabled[c.id] ? '✓ ' : ''}{c.label}
          </button>
        ))}
      </div>

      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={triggerSmile}
        disabled={loading}
        className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-base shadow-lg shadow-pink-300/45 cursor-pointer disabled:opacity-70"
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
        <span>Need a Smile? 💗</span>
      </motion.button>

      <AnimatePresence mode="wait">
        {item && (
          <motion.div
            key={item.kind + (item.title || '') + (item.text || '')}
            initial={{ opacity: 0, scale: 0.88, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="scrap-card tape-strip p-6 sm:p-8 max-w-lg mx-auto space-y-3"
          >
            <span className="text-4xl block">{item.emoji}</span>
            <p className="text-xs font-semibold text-[var(--accent-pink)]">{item.kind}</p>
            {item.image && (
              <img src={item.image} alt={item.title || 'Smile memory'} className="w-full max-h-64 object-cover rounded-2xl" />
            )}
            {item.title && (
              <h4 className="font-serif-display text-xl font-bold text-[var(--text-primary)]">{item.title}</h4>
            )}
            {item.text && (
              <p className="font-handwriting text-2xl sm:text-3xl text-[var(--text-primary)] leading-snug break-words">
                &ldquo;{item.text}&rdquo;
              </p>
            )}
            {item.audio && (
              <audio controls src={item.audio} className="w-full mt-2" />
            )}
            {item.author && (
              <p className="text-[11px] text-[var(--text-muted)]">From {item.author}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
