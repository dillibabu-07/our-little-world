import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useAuth } from '../context/AuthContext';
import {
  listCollection,
  addCollectionItem,
  updateCollectionItem,
  deleteCollectionItem,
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
  },
  {
    id: 'mw-2',
    category: "One memory I'll never forget",
    body: 'Your 6:03 AM New Year wish at the start of 2026.',
    added_by: 'Thambi Dilli',
  },
];

export default function MessageWallSection() {
  const { activePerson } = useAuth();
  const [notes, setNotes] = useState(SEED_NOTES);
  const [filterCat, setFilterCat] = useState('All');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [body, setBody] = useState('');
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    listCollection('message_wall', SEED_NOTES).then(setNotes).catch(() => {});
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    const item = await addCollectionItem('message_wall', {
      category,
      body: body.trim(),
      added_by: activePerson,
    });
    setNotes((prev) => [item, ...prev]);
    setBody('');
  };

  const saveEdit = async () => {
    if (!editing || !editing.body.trim()) return;
    await updateCollectionItem('message_wall', editing.id, { body: editing.body.trim() });
    setNotes((prev) =>
      prev.map((n) => (n.id === editing.id ? { ...n, body: editing.body.trim() } : n))
    );
    setEditing(null);
  };

  const visible =
    filterCat === 'All' ? notes : notes.filter((n) => n.category === filterCat);

  return (
    <section id="message-wall" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10">
      <div className="max-w-6xl mx-auto">
        <SectionHeader
          kicker="shared sticky notes"
          title="Our Message Wall"
          subtitle="Leave a note for each other anytime — edit or remove your own notes whenever you like."
        />

        {/* Add note form */}
        <form onSubmit={handleAdd} className="scrap-card max-w-2xl mx-auto p-5 sm:p-6 mb-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--accent-pink)]">
              Posting as {activePerson}
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-1.5 rounded-full bg-[var(--bg-soft)] border border-pink-200/70 text-xs"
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
            className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Pin to Wall
          </button>
        </form>

        {/* Filter pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium border transition cursor-pointer ${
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((n) => {
            const isOwn = n.added_by === activePerson;
            const isEditing = editing?.id === n.id;
            return (
              <div
                key={n.id}
                className="scrap-card tape-strip p-5 bg-gradient-to-br from-[#FFFDF9] to-[#FFF4F8] dark:from-[#261823] dark:to-[#20172A] flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-pink)] block mb-2">
                    {n.category}
                  </span>
                  {isEditing ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={editing.body}
                        onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221620] border border-pink-300 text-sm"
                      />
                      <div className="flex gap-2 justify-end">
                        <button type="button" onClick={saveEdit} className="text-emerald-600 cursor-pointer"><Check className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setEditing(null)} className="text-[var(--text-muted)] cursor-pointer"><X className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ) : (
                    <p className="font-handwriting text-2xl text-[var(--text-primary)] leading-snug">
                      {n.body}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-2 border-t border-pink-200/40 dark:border-pink-400/15 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>Written by <strong>{n.added_by}</strong></span>
                  {isOwn && !isEditing && !String(n.id).startsWith('mw-') && (
                    <div className="flex gap-1">
                      <button type="button" onClick={() => setEditing({ ...n })} className="p-1 hover:text-[var(--accent-pink)] cursor-pointer" aria-label="Edit note">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCollectionItem('message_wall', n.id);
                          setNotes((prev) => prev.filter((x) => x.id !== n.id));
                        }}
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
      </div>
    </section>
  );
}
