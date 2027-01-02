import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Check, X, Loader2, RefreshCw, AlertCircle, Clock } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listCollection,
  addCollectionItem,
  updateCollectionItem,
  deleteCollectionItem,
  isUuid,
  formatDisplayTimestamp,
} from '../lib/sharedStore';

const CATEGORIES = [
  'One thing I appreciate about you',
  "One memory I'll never forget",
  'One thing I wish to tell you',
  "One reason I'm thankful",
  'Something that made me smile',
];

const SEED_NOTES = [
  {
    id: 'mw-1',
    category: 'One thing I appreciate about you',
    body: 'How you check on me in the simplest ways — food, sleep, health — even when you are busy.',
    added_by: 'Thambi Dilli',
    isSeed: true,
  },
  {
    id: 'mw-2',
    category: "One memory I'll never forget",
    body: 'Your 6:03 AM New Year wish at the start of 2026.',
    added_by: 'Thambi Dilli',
    isSeed: true,
  },
];

export default function MessageWallSection() {
  const { activePerson, authenticated } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [body, setBody] = useState('');
  const [editing, setEditing] = useState(null);

  const loadNotes = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const rows = await listCollection('message_wall', SEED_NOTES);
      setNotes(rows);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load shared wall messages.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) loadNotes();
  }, [authenticated, loadNotes]);

  const silentRefresh = useCallback(() => loadNotes({ silent: true }), [loadNotes]);
  useVisibilityRefresh(silentRefresh, authenticated, 30000);

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 3500);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!body.trim() || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const item = await addCollectionItem('message_wall', {
        category,
        body: body.trim(),
        added_by: activePerson,
      });
      setNotes((prev) => [item, ...prev]);
      setBody('');
      flashNotice('Pinned to our shared wall! 💗');
    } catch (err) {
      setError(err?.message || 'Could not save your message. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async () => {
    if (!editing || !editing.body.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      if (isUuid(editing.id)) {
        const updated = await updateCollectionItem('message_wall', editing.id, {
          body: editing.body.trim(),
        });
        setNotes((prev) => prev.map((n) => (n.id === editing.id ? updated : n)));
      } else {
        // Persist edited starter note as a shared Supabase row replacing the seed via meta.seedKey
        const created = await addCollectionItem('message_wall', {
          category: editing.category,
          body: editing.body.trim(),
          added_by: activePerson,
          meta: { seedKey: editing.id },
        });
        setNotes((prev) => prev.map((n) => (n.id === editing.id ? created : n)));
      }
      setEditing(null);
      flashNotice('Note updated! 💗');
    } catch (err) {
      setError(err?.message || 'Could not update note. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (note) => {
    if (!isUuid(note.id)) return;
    setError('');
    try {
      await deleteCollectionItem('message_wall', note.id);
      setNotes((prev) => prev.filter((x) => x.id !== note.id));
      flashNotice('Note removed.');
    } catch (err) {
      setError(err?.message || 'Could not delete note.');
    }
  };

  const visible =
    filterCat === 'All' ? notes : notes.filter((n) => n.category === filterCat);

  return (
    <section id="message-wall" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="shared sticky notes"
          title="Our Message Wall"
          subtitle="Leave a note for each other anytime — every pinned note is saved to our shared database so it appears on both devices."
        />

        {/* Add note form */}
        <form onSubmit={handleAdd} className="scrap-card max-w-2xl mx-auto w-full p-4 sm:p-6 mb-8 space-y-3 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-semibold text-[var(--accent-pink)]">
              Posting as {activePerson}
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full sm:w-auto max-w-full min-w-0 px-3 py-1.5 rounded-full bg-[var(--bg-soft)] border border-pink-200/70 dark:border-pink-400/20 text-xs text-[var(--text-primary)]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write something kind, funny, or honest..."
            className="w-full min-w-0 px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
          />

          {error && (
            <div className="flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-500/25 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200">
              <span className="flex items-start gap-2 min-w-0 break-words">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </span>
              <button
                type="button"
                onClick={() => loadNotes()}
                className="shrink-0 inline-flex items-center gap-1 font-semibold underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Retry
              </button>
            </div>
          )}

          {notice && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/60 dark:border-emerald-500/25 rounded-2xl px-3.5 py-2">
              {notice}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="submit"
              disabled={saving || !body.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{saving ? 'Pinning...' : 'Pin to Wall'}</span>
            </button>

            <button
              type="button"
              onClick={() => loadNotes()}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-pink)] cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              Refresh wall
            </button>
          </div>
        </form>

        {/* Filter pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium border transition cursor-pointer max-w-full ${
                filterCat === cat
                  ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent'
                  : 'bg-white/80 dark:bg-white/10 text-[var(--text-secondary)] border-pink-200/60 dark:border-pink-400/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Sticky note cards */}
        {loading ? (
          <div className="py-12 text-center text-[var(--text-muted)]">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-pink-400" />
            <span className="text-sm">Loading shared wall messages...</span>
          </div>
        ) : visible.length === 0 ? (
          <div className="scrap-card p-8 text-center text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            {error
              ? 'Unable to display saved messages right now. Please retry once the database is connected.'
              : 'No notes in this category yet. Pin the first one above!'}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visible.map((n) => {
              const isOwn = n.added_by === activePerson;
              const isEditing = editing?.id === n.id;
              const ts = formatDisplayTimestamp(n.created_at);
              return (
                <div
                  key={n.id}
                  className="scrap-card tape-strip p-5 bg-gradient-to-br from-[#FFFDF9] to-[#FFF4F8] dark:from-[#261823] dark:to-[#20172A] flex flex-col justify-between min-w-0"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-pink)] block mb-2 break-words">
                      {n.category}
                    </span>
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={editing.body}
                          onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221620] border border-pink-300 text-sm text-[var(--text-primary)]"
                        />
                        <div className="flex gap-2 justify-end">
                          <button type="button" onClick={saveEdit} disabled={saving} className="text-emerald-600 cursor-pointer" aria-label="Save edit">
                            <Check className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setEditing(null)} className="text-[var(--text-muted)] cursor-pointer" aria-label="Cancel edit">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="font-handwriting text-2xl text-[var(--text-primary)] leading-snug whitespace-pre-wrap break-words">
                        {n.body}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-2 border-t border-pink-200/40 dark:border-pink-400/15 flex items-end justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                    <div className="min-w-0">
                      <p className="truncate">
                        Written by <strong>{n.added_by}</strong>
                      </p>
                      {ts && (
                        <p className="inline-flex items-center gap-1 text-[10px] opacity-80 mt-0.5">
                          <Clock className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{ts}</span>
                        </p>
                      )}
                    </div>
                    {isOwn && !isEditing && isUuid(n.id) && (
                      <div className="flex gap-1 shrink-0">
                        <button type="button" onClick={() => setEditing({ ...n })} className="p-1 hover:text-[var(--accent-pink)] cursor-pointer" aria-label="Edit note">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(n)}
                          className="p-1 hover:text-rose-500 cursor-pointer"
                          aria-label="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
