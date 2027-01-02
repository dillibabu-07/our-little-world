import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Heart,
  Pencil,
  Trash2,
  X,
  Check,
  Calendar,
  Loader2,
  Clock,
  Camera,
  Music2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listMemories,
  createMemory,
  updateMemory,
  deleteMemory,
  listPhotos,
  listSongs,
  formatDisplayTimestamp,
} from '../lib/sharedStore';

export default function SharedMemoriesSection({ refreshSignal = 0, onDataChange }) {
  const { activePerson, authenticated } = useAuth();
  const fileRef = useRef(null);

  const [memories, setMemories] = useState([]);
  const [recentFeed, setRecentFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [memoryDate, setMemoryDate] = useState(new Date().toISOString().slice(0, 10));
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [mems, photos, songs] = await Promise.all([
        listMemories(),
        listPhotos(),
        listSongs(),
      ]);
      setMemories(mems);
      setError('');

      const combined = [
        ...mems.map((m) => ({
          id: `m-${m.id}`,
          type: 'Memory',
          title: m.title,
          added_by: m.added_by,
          created_at: m.created_at,
        })),
        ...photos.map((p) => ({
          id: `p-${p.id}`,
          type: 'Photo',
          title: p.caption || 'Shared photo',
          added_by: p.added_by,
          created_at: p.created_at,
        })),
        ...songs.map((s) => ({
          id: `s-${s.id}`,
          type: 'Song',
          title: s.title,
          added_by: s.added_by,
          created_at: s.created_at,
        })),
      ]
        .sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0))
        .slice(0, 6);

      setRecentFeed(combined);
    } catch (err) {
      setError(err?.message || 'Could not load shared memories.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) refresh();
  }, [authenticated, refresh, refreshSignal]);

  const silentRefresh = useCallback(() => refresh({ silent: true }), [refresh]);
  useVisibilityRefresh(silentRefresh, authenticated, 30000);

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 3500);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim() || !note.trim()) {
      setError('Please enter a title and a personal note.');
      return;
    }
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await createMemory({
        title,
        note,
        memory_date: memoryDate,
        file,
        added_by: activePerson,
      });
      setTitle('');
      setNote('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      setShowAdd(false);
      await refresh({ silent: true });
      flashNotice('Memory saved for both of us! 💗');
      onDataChange?.();
    } catch (err) {
      setError(err?.message || 'Could not save memory.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    try {
      await updateMemory(editing.id, {
        title: editing.title,
        note: editing.note,
        memory_date: editing.memory_date,
      });
      setEditing(null);
      await refresh({ silent: true });
      flashNotice('Memory updated! 💗');
      onDataChange?.();
    } catch (err) {
      setError(err?.message || 'Could not update memory.');
    }
  };

  const handleDelete = async (m) => {
    setError('');
    try {
      await deleteMemory(m);
      await refresh({ silent: true });
      flashNotice('Memory removed.');
      onDataChange?.();
    } catch (err) {
      setError(err?.message || 'Could not delete memory.');
    }
  };

  return (
    <section id="shared-memories" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0 space-y-16">
        {/* Shared Memories */}
        <div>
          <SectionHeader
            kicker="our shared journal"
            title="Shared Memories 💗"
            subtitle="A living scrapbook where both Jaanu Akka and Thambi Dilli can add new memories, write notes, attach photos, edit, or delete equally."
          />

          <div className="flex justify-center mb-6">
            <button
              type="button"
              onClick={() => setShowAdd((s) => !s)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white text-sm font-semibold shadow-lg shadow-pink-300/40 hover:scale-105 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Memory</span>
            </button>
          </div>

          {error && (
            <div className="max-w-2xl mx-auto mb-6 flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-500/25 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
              <span className="flex items-start gap-2 min-w-0 break-words">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </span>
              <button
                type="button"
                onClick={() => refresh()}
                className="shrink-0 inline-flex items-center gap-1 font-semibold underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Retry
              </button>
            </div>
          )}

          {notice && (
            <p className="max-w-2xl mx-auto mb-6 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/60 rounded-2xl px-4 py-2.5">
              {notice}
            </p>
          )}

          <AnimatePresence>
            {showAdd && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAdd}
                className="overflow-hidden max-w-2xl mx-auto mb-10"
              >
                <div className="scrap-card p-5 sm:p-6 space-y-4 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
                      New Memory (Added by {activePerson})
                    </h3>
                    <button type="button" onClick={() => setShowAdd(false)} className="text-[var(--text-muted)] cursor-pointer shrink-0">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Memory title"
                      className="w-full min-w-0 px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
                    />
                    <input
                      type="date"
                      value={memoryDate}
                      onChange={(e) => setMemoryDate(e.target.value)}
                      className="w-full min-w-0 px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
                    />
                  </div>

                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Write your personal note or what made this day special..."
                    className="w-full min-w-0 px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
                  />

                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full max-w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-pink-100 file:text-pink-700 cursor-pointer"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Heart className="w-4 h-4 fill-white" />}
                    <span>{submitting ? 'Saving...' : 'Save Memory'}</span>
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {loading ? (
            <div className="py-10 text-center text-[var(--text-muted)]">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-pink-400" />
              Loading shared memories...
            </div>
          ) : memories.length === 0 ? (
            <div className="scrap-card p-8 sm:p-10 text-center max-w-xl mx-auto">
              <p className="font-handwriting text-2xl text-[var(--accent-pink)] mb-1">
                Our next page is waiting...
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                {error
                  ? 'Shared memories could not be loaded until the database connection is ready.'
                  : 'Neither of you has added a new shared memory yet. Click Add Memory above to write the very first one!'}
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {memories.map((m) => (
                <article key={m.id} className="scrap-card tape-strip overflow-hidden flex flex-col min-w-0">
                  {m.image_url && (
                    <img
                      src={m.image_url}
                      alt={m.title}
                      className="w-full h-48 object-cover object-top"
                    />
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between min-w-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-pink)]">
                          <Calendar className="w-3.5 h-3.5" />
                          {m.memory_date || 'Undated'}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                            m.added_by === 'Jaanu Akka'
                              ? 'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-200'
                              : 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-200'
                          }`}
                        >
                          Added by {m.added_by}
                        </span>
                      </div>
                      <h3 className="font-serif-display text-xl font-semibold text-[var(--text-primary)] mb-2 break-words">
                        {m.title}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap break-words">
                        {m.note}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-pink-100 dark:border-pink-400/10 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[var(--text-muted)] truncate">
                        {formatDisplayTimestamp(m.created_at)}
                      </span>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditing({ ...m })}
                          aria-label="Edit memory"
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--accent-pink)] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(m)}
                          aria-label="Delete memory"
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Recently Added Feed */}
        {recentFeed.length > 0 && (
          <div id="recently-added" className="scrap-card p-5 sm:p-8 min-w-0">
            <h3 className="font-serif-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-5">
              <Clock className="w-5 h-5 text-[var(--accent-pink)]" />
              Recently Added
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentFeed.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[var(--bg-canvas)] border border-pink-200/40 dark:border-pink-400/15 p-3.5 flex items-center gap-3 min-w-0"
                >
                  <div className="w-9 h-9 rounded-xl bg-pink-100/80 dark:bg-pink-500/20 flex items-center justify-center shrink-0 text-[var(--accent-pink)]">
                    {item.type === 'Photo' ? (
                      <Camera className="w-4 h-4" />
                    ) : item.type === 'Song' ? (
                      <Music2 className="w-4 h-4" />
                    ) : (
                      <Heart className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {item.type} · Added by {item.added_by}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit Memory Modal */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEditing(null)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleSaveEdit}
              onClick={(e) => e.stopPropagation()}
              className="scrap-card max-w-md w-full p-6 space-y-3.5"
            >
              <h3 className="font-serif-display text-xl font-bold text-[var(--text-primary)]">
                Edit Memory
              </h3>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <input
                type="date"
                value={editing.memory_date || ''}
                onChange={(e) => setEditing({ ...editing, memory_date: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <textarea
                rows={4}
                value={editing.note}
                onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs text-[var(--text-muted)] cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Save Changes
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
