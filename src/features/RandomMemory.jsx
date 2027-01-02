import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shuffle, Heart, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  listPhotos,
  listMemories,
  listCollection,
  addCollectionItem,
} from '../lib/sharedStore';
import surprises from '../data/surprises.json';
import conversations from '../data/conversations.json';

export default function RandomMemory() {
  const { activePerson, authenticated } = useAuth();
  const [pool, setPool] = useState([]);
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [favSaved, setFavSaved] = useState(false);

  const loadPool = useCallback(async () => {
    setLoading(true);
    try {
      const [photos, memories, wall, letters] = await Promise.all([
        listPhotos().catch(() => []),
        listMemories().catch(() => []),
        listCollection('message_wall', []).catch(() => []),
        listCollection('open_when', []).catch(() => []),
      ]);

      const items = [
        ...photos.map((p) => ({
          id: `photo-${p.id}`,
          source: 'Shared Photo',
          title: p.caption || 'Shared photo',
          body: p.description || '',
          date: p.memory_date || '',
          author: p.added_by,
          image: p.image_url,
          href: '#gallery',
        })),
        ...memories.map((m) => ({
          id: `mem-${m.id}`,
          source: 'Shared Memory',
          title: m.title,
          body: m.note,
          date: m.memory_date || '',
          author: m.added_by,
          image: m.image_url || null,
          href: '#shared-memories',
        })),
        ...wall.map((w) => ({
          id: `wall-${w.id}`,
          source: 'Pin to Wall',
          title: w.category || 'Wall Note',
          body: w.body,
          date: w.created_at?.slice(0, 10) || '',
          author: w.added_by,
          href: '#message-wall',
        })),
        ...letters.map((l) => ({
          id: `letter-${l.id}`,
          source: 'Open When Letter',
          title: l.title,
          body: l.body,
          date: l.created_at?.slice(0, 10) || '',
          author: l.added_by,
          href: '#open-when',
        })),
        ...conversations.map((c) => ({
          id: `conv-${c.id}`,
          source: 'Verified WhatsApp Moment',
          title: c.title,
          body: c.messages.map((m) => `${m.sender === 'jaanu' ? 'Jaanu' : 'Dilli'}: ${m.text}`).join('\n'),
          date: c.date,
          author: 'Both',
          href: '#conversations',
        })),
        ...surprises.randomMessages.map((r, i) => ({
          id: `rand-${i}`,
          source: 'Real Chat Quote',
          title: r.date,
          body: r.text,
          date: r.date,
          author: r.sender,
          href: '#gifts',
        })),
      ];
      setPool(items);
      if (items.length > 0) {
        setCurrent(items[Math.floor(Math.random() * items.length)]);
      }
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load memory pool.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) loadPool();
  }, [authenticated, loadPool]);

  const pickAnother = () => {
    if (!pool.length) return;
    let next = pool[Math.floor(Math.random() * pool.length)];
    if (current && pool.length > 1 && next.id === current.id) {
      next = pool[(pool.indexOf(next) + 1) % pool.length];
    }
    setCurrent(next);
    setFavSaved(false);
  };

  const addToFavourites = async () => {
    if (!current) return;
    try {
      await addCollectionItem('favourites', {
        title: current.title,
        body: current.body,
        category: current.source,
        added_by: activePerson,
        meta: { date: current.date, author: current.author },
      });
      setFavSaved(true);
    } catch (err) {
      setError(err?.message || 'Could not save to favourites.');
    }
  };

  return (
    <div className="space-y-5 text-center">
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-[var(--text-muted)]">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-pink-400" />
          Gathering real memories...
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={pickAnother}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-sm shadow-lg hover:scale-105 transition cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            {current ? 'Another Memory' : 'Surprise Me!'}
          </button>

          <AnimatePresence mode="wait">
            {current && (
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10 }}
                className="scrap-card tape-strip p-6 text-left max-w-xl mx-auto space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-200 font-semibold">
                    {current.source}
                  </span>
                  {current.date && (
                    <span className="text-[var(--text-muted)]">{current.date}</span>
                  )}
                </div>

                {current.image && (
                  <img
                    src={current.image}
                    alt={current.title}
                    className="w-full max-h-72 object-cover rounded-2xl"
                  />
                )}

                <h4 className="font-serif-display text-xl font-bold text-[var(--text-primary)]">
                  {current.title}
                </h4>

                {current.body && (
                  <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed break-words">
                    {current.body}
                  </p>
                )}

                {current.author && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    By {current.author}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={addToFavourites}
                    disabled={favSaved}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--bg-soft)] border border-pink-200/70 text-xs font-semibold text-[var(--accent-pink)] cursor-pointer disabled:opacity-70"
                  >
                    <Heart className={`w-3.5 h-3.5 ${favSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                    {favSaved ? 'Saved to Favourites 💗' : 'Add to Favourites'}
                  </button>
                  <a
                    href={current.href}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-white/10 border border-pink-200/70 text-xs font-medium text-[var(--text-primary)]"
                  >
                    View Original Memory →
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
