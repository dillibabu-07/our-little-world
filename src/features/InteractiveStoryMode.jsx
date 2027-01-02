import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Bookmark, Plus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listCollection, addCollectionItem } from '../lib/sharedStore';
import insights from '../data/insights.json';
import timeline from '../data/timeline.json';

const BASE_CHAPTERS = [
  { id: 'ch-1', title: 'Chapter 1 – How It Started', body: insights.ourStory.intro, date: 'October 6, 2025' },
  { id: 'ch-2', title: 'Chapter 2 – Little Conversations', body: timeline.slice(1, 3).map((t) => `${t.date}: ${t.title} — ${t.quote}`).join('\n\n'), date: 'Oct–Nov 2025' },
  { id: 'ch-3', title: 'Chapter 3 – Favourite Moments', body: timeline.slice(3, 8).map((t) => `${t.date}: ${t.title} — ${t.quote}`).join('\n\n'), date: '2025–2026' },
  { id: 'ch-4', title: 'Chapter 4 – Funniest Memories', body: 'Oct 6, 2025: "Shal le thodachiko" → "Ada po da"\nNov 12, 2025: "Peruku etha ooru puththur (puriyadha ooru🤣)" (637 messages in one day!)\nDec 29, 2026: "Vayasu aidichii" 🤣', date: '2025–2026' },
  { id: 'ch-5', title: 'Chapter 5 – Arguments & Reconciliation', body: insights.conflicts.map((c) => `${c.date}: ${c.title}\n${c.repair}`).join('\n\n'), date: '2025–2026' },
  { id: 'ch-6', title: 'Chapter 6 – Things We Appreciate', body: 'Dec 22, 2026 — "🥹 Thanks for the way you treated me."\nNov 8, 2026 — Deepavali blessings & "Thank you so much ra 🤧🤗".', date: 'Nov–Dec 2026' },
  { id: 'ch-7', title: 'Chapter 7 – Our Journey Continues', body: 'Every new photo, song, voice note, and daily check-in keeps writing the next chapter of Our Little World. 💗', date: '2027 & Beyond' },
];

export default function InteractiveStoryMode() {
  const { activePerson, authenticated } = useAuth();
  const [customChapters, setCustomChapters] = useState([]);
  const [idx, setIdx] = useState(0);
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('olw_story_bookmarks') || '[]');
    } catch {
      return [];
    }
  });
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const rows = await listCollection('story_chapters', []);
      setCustomChapters(rows);
    } catch (err) {
      setError(err?.message || 'Could not load custom story chapters.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  const chapters = [
    ...BASE_CHAPTERS,
    ...customChapters.map((c) => ({
      id: c.id,
      title: c.title,
      body: c.body,
      date: c.target_date || c.added_by,
    })),
  ];

  const current = chapters[idx] || chapters[0];
  const isBookmarked = bookmarks.includes(current.id);

  const toggleBookmark = () => {
    const next = isBookmarked
      ? bookmarks.filter((b) => b !== current.id)
      : [...bookmarks, current.id];
    setBookmarks(next);
    try {
      localStorage.setItem('olw_story_bookmarks', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addChapter = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    try {
      const created = await addCollectionItem('story_chapters', {
        title: newTitle.trim(),
        body: newBody.trim(),
        added_by: activePerson,
      });
      setCustomChapters((prev) => [...prev, created]);
      setNewTitle('');
      setNewBody('');
    } catch (err) {
      setError(err?.message || 'Could not add chapter.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-[var(--text-muted)]">
          <span>Chapter {idx + 1} of {chapters.length}</span>
          <span>{Math.round(((idx + 1) / chapters.length) * 100)}% read</span>
        </div>
        <div className="h-2 rounded-full bg-[var(--bg-soft)] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-pink-400 to-purple-400 transition-all duration-300"
            style={{ width: `${((idx + 1) / chapters.length) * 100}%` }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="scrap-card tape-strip p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[var(--accent-pink)]">{current.date}</span>
              <h4 className="font-serif-display text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                {current.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={toggleBookmark}
              aria-label="Bookmark chapter"
              className="p-2 rounded-full bg-[var(--bg-soft)] cursor-pointer shrink-0"
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-pink-500 text-pink-500' : 'text-[var(--text-muted)]'}`} />
            </button>
          </div>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed break-words">
            {current.body}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="flex justify-between gap-3">
        <button
          type="button"
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
          disabled={idx === 0}
          className="inline-flex items-center gap-1 px-4 py-2.5 rounded-full bg-white dark:bg-white/10 border border-pink-200/70 text-xs font-semibold disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>
        <button
          type="button"
          onClick={() => setIdx((i) => Math.min(chapters.length - 1, i + 1))}
          disabled={idx >= chapters.length - 1}
          className="inline-flex items-center gap-1 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Add Custom Chapter */}
      <form onSubmit={addChapter} className="scrap-card p-5 space-y-3">
        <h5 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-pink)]">
          Add a New Story Chapter
        </h5>
        <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Chapter title..." className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-soft)] text-sm" />
        <textarea rows={2} value={newBody} onChange={(e) => setNewBody(e.target.value)} placeholder="Write this chapter memory..." className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-soft)] text-sm" />
        <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-pink-500 text-white text-xs font-semibold cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add Chapter
        </button>
      </form>
    </div>
  );
}
