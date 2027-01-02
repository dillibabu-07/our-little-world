import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, CheckCircle2, Circle, Trash2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listCollection,
  addCollectionItem,
  updateCollectionItem,
  deleteCollectionItem,
  uploadSharedAsset,
  getSignedReadUrl,
  isUuid,
} from '../lib/sharedStore';

const CATEGORIES = ['Travel', 'Movie Night', 'Food', 'Photography', 'Celebration', 'Fun'];

export default function BucketList() {
  const { activePerson, authenticated } = useAuth();
  const fileRef = useRef(null);
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const rows = await listCollection('bucket_list', []);
      const hydrated = await Promise.all(
        rows.map(async (r) => {
          if (r.meta?.storagePath) {
            const url = await getSignedReadUrl('shared-photos', r.meta.storagePath).catch(() => '');
            return { ...r, _imgUrl: url };
          }
          return r;
        })
      );
      setItems(hydrated);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load bucket list.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  useVisibilityRefresh(load, authenticated, 30000);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      let storagePath = null;
      if (file) {
        storagePath = await uploadSharedAsset({
          bucket: 'shared-photos',
          folder: 'bucket',
          file,
        });
      }
      await addCollectionItem('bucket_list', {
        title: title.trim(),
        category,
        body: notes.trim(),
        target_date: targetDate || null,
        added_by: activePerson,
        meta: { completed: false, storagePath },
      });
      setTitle('');
      setNotes('');
      setTargetDate('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      await load();
    } catch (err) {
      setError(err?.message || 'Could not add bucket-list item.');
    } finally {
      setSaving(false);
    }
  };

  const toggleDone = async (item) => {
    if (!isUuid(item.id)) return;
    const completed = !item.meta?.completed;
    try {
      const updated = await updateCollectionItem('bucket_list', item.id, {
        meta: {
          ...(item.meta || {}),
          completed,
          completed_by: completed ? activePerson : null,
          completed_at: completed ? new Date().toISOString() : null,
        },
      });
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...updated, _imgUrl: x._imgUrl } : x))
      );
    } catch (err) {
      setError(err?.message || 'Could not update item.');
    }
  };

  const completedCount = items.filter((i) => i.meta?.completed).length;
  const pct = items.length ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          <span className="flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 underline font-semibold cursor-pointer"><RefreshCw className="w-3 h-3" /> Retry</button>
        </div>
      )}

      {/* Progress */}
      <div className="scrap-card p-5">
        <div className="flex justify-between text-xs font-semibold mb-2">
          <span className="text-[var(--text-primary)]">Our Progress</span>
          <span className="text-[var(--accent-pink)]">{completedCount} / {items.length} ({pct}%)</span>
        </div>
        <div className="h-3 rounded-full bg-[var(--bg-soft)] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-pink-400 to-purple-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Add Form */}
      <form onSubmit={handleAdd} className="scrap-card p-5 space-y-3">
        <div className="grid sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Dream or activity together..."
            className="sm:col-span-2 min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-xs text-[var(--text-primary)]"
          >
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5">
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-xs text-[var(--text-primary)]"
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full max-w-full text-[11px] text-[var(--text-secondary)] file:mr-2 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-pink-100 file:text-pink-700"
          />
        </div>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional notes..."
          className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          Add to Bucket List
        </button>
      </form>

      {/* Items */}
      <div className="space-y-3">
        {items.map((item) => {
          const done = Boolean(item.meta?.completed);
          return (
            <div key={item.id} className={`scrap-card p-4 flex items-start gap-3 ${done ? 'opacity-80' : ''}`}>
              <button type="button" onClick={() => toggleDone(item)} className="mt-0.5 shrink-0 cursor-pointer" aria-label="Toggle completed">
                {done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <Circle className="w-5 h-5 text-pink-300" />
                )}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[10px] mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-200 font-semibold">{item.category}</span>
                  {item.target_date && <span className="text-[var(--text-muted)]">Target: {item.target_date}</span>}
                </div>
                <p className={`font-semibold text-sm text-[var(--text-primary)] break-words ${done ? 'line-through' : ''}`}>
                  {item.title}
                </p>
                {item.body && <p className="text-xs text-[var(--text-secondary)] mt-0.5 break-words">{item.body}</p>}
                {item._imgUrl && <img src={item._imgUrl} alt={item.title} className="mt-2 w-full max-h-40 object-cover rounded-xl" />}
                <p className="text-[10px] text-[var(--text-muted)] mt-1">
                  Added by {item.added_by}
                  {done && item.meta?.completed_by ? ` · Completed by ${item.meta.completed_by}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deleteCollectionItem('bucket_list', item.id);
                  setItems((prev) => prev.filter((x) => x.id !== item.id));
                }}
                className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                aria-label="Delete bucket item"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
