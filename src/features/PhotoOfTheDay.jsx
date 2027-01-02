import { useState, useEffect, useCallback, useRef } from 'react';
import { Camera, Heart, MessageSquare, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listCollection,
  addCollectionItem,
  updateCollectionItem,
  uploadSharedAsset,
  deleteStoredFile,
  getSignedReadUrl,
} from '../lib/sharedStore';

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

const CHALLENGES = [
  'Capture something that made you smile today',
  'Your sky view right now',
  'Something pink, lavender, or warm',
  'Your favourite snack or drink of the day',
  'A quiet corner that feels peaceful',
  'Something that reminded you of us',
];

export default function PhotoOfTheDay() {
  const { activePerson, authenticated } = useAuth();
  const fileRef = useRef(null);
  const todayISO = new Date().toISOString().slice(0, 10);
  const challenge = CHALLENGES[Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % CHALLENGES.length];

  const [items, setItems] = useState([]);
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [imageWarning, setImageWarning] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listCollection('photo_of_the_day', []);
      let failedSignCount = 0;
      const hydrated = await Promise.all(
        rows.map(async (r) => {
          if (!r.meta?.storagePath) return { ...r, _imgUrl: '' };
          try {
            const url = await getSignedReadUrl('shared-photos', r.meta.storagePath);
            if (!url) failedSignCount += 1;
            return { ...r, _imgUrl: url };
          } catch {
            failedSignCount += 1;
            return { ...r, _imgUrl: '' };
          }
        })
      );
      setItems(hydrated);
      setError('');
      setImageWarning(
        failedSignCount > 0
          ? `${failedSignCount} photo preview${failedSignCount > 1 ? 's' : ''} could not be signed for viewing. Tap Retry.`
          : ''
      );
    } catch (err) {
      setError(`Loading photos failed: ${err?.message || 'Could not load Photo of the Day submissions.'}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  useVisibilityRefresh(load, authenticated, 30000);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    if (!selected) {
      setFile(null);
      return;
    }
    if (selected.type && !selected.type.startsWith('image/')) {
      setError(`Invalid file type (${selected.type}). Please select an image (JPG, PNG, WebP, etc.).`);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    if (selected.size > MAX_IMAGE_BYTES) {
      setError(
        `Image is too large (${(selected.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 15 MB.`
      );
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setError('');
    setFile(selected);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || uploading) return;
    setUploading(true);
    setError('');
    let uploadedStoragePath = null;
    try {
      uploadedStoragePath = await uploadSharedAsset({
        bucket: 'shared-photos',
        folder: 'potd',
        file,
      });
      await addCollectionItem('photo_of_the_day', {
        title: challenge,
        body: caption.trim(),
        target_date: todayISO,
        added_by: activePerson,
        meta: { storagePath: uploadedStoragePath, is_favourite: false, comments: [] },
      });
      setCaption('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      await load();
    } catch (err) {
      if (uploadedStoragePath) {
        // Safe cleanup of orphaned uploaded image when database insert fails
        await deleteStoredFile({
          bucket: 'shared-photos',
          storagePath: uploadedStoragePath,
        });
        setError(`Saving photo record failed (uploaded file cleaned up): ${err?.message || 'Database error.'}`);
      } else {
        const prefix =
          err?.stage === 'validation'
            ? ''
            : err?.stage === 'upload'
            ? ''
            : err?.stage === 'upload-url'
            ? 'Preparing upload failed: '
            : 'Upload failed: ';
        setError(`${prefix}${err?.message || 'Could not upload Photo of the Day.'}`);
      }
    } finally {
      setUploading(false);
    }
  };

  const toggleFav = async (item) => {
    try {
      const isFav = !item.meta?.is_favourite;
      const updated = await updateCollectionItem('photo_of_the_day', item.id, {
        meta: { ...(item.meta || {}), is_favourite: isFav },
      });
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...updated, _imgUrl: x._imgUrl } : x))
      );
      setError('');
    } catch (err) {
      setError(`Could not update favourite: ${err?.message || 'Database error.'}`);
    }
  };

  const addComment = async (item) => {
    const text = (commentDrafts[item.id] || '').trim();
    if (!text) return;
    try {
      const comments = [...(item.meta?.comments || []), { by: activePerson, text, at: new Date().toISOString() }];
      const updated = await updateCollectionItem('photo_of_the_day', item.id, {
        meta: { ...(item.meta || {}), comments },
      });
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...updated, _imgUrl: x._imgUrl } : x))
      );
      setCommentDrafts((prev) => ({ ...prev, [item.id]: '' }));
      setError('');
    } catch (err) {
      setError(`Could not save comment: ${err?.message || 'Database error.'}`);
    }
  };

  const groupedByMonth = items.reduce((acc, row) => {
    const m = (row.target_date || row.created_at || '').slice(0, 7) || 'Undated';
    acc[m] = [...(acc[m] || []), row];
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          <span className="flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 underline font-semibold cursor-pointer"><RefreshCw className="w-3 h-3" /> Retry</button>
        </div>
      )}

      {imageWarning && !error && (
        <div className="flex items-start justify-between gap-2 rounded-2xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          <span className="flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{imageWarning}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 underline font-semibold cursor-pointer"><RefreshCw className="w-3 h-3" /> Retry</button>
        </div>
      )}

      <div className="scrap-card p-5 text-center bg-gradient-to-br from-[#FFF9FB] to-[#F5EFFC] dark:from-[#261823] dark:to-[#20172A]">
        <p className="text-xs font-semibold text-[var(--accent-pink)] mb-1">Today&apos;s Challenge · {todayISO}</p>
        <h4 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
          &ldquo;{challenge}&rdquo;
        </h4>
      </div>

      <form onSubmit={handleUpload} className="scrap-card p-5 space-y-3">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          required
          onChange={handleFileChange}
          className="block w-full max-w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:bg-pink-100 file:text-pink-700"
        />
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Add a caption..."
          className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
        />
        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
          {uploading ? 'Uploading...' : `Submit as ${activePerson}`}
        </button>
      </form>

      {loading && items.length === 0 && (
        <div className="text-center py-6 text-xs text-[var(--text-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-pink-400" /> Loading Photo of the Day...
        </div>
      )}

      {!loading && items.length === 0 && !error && (
        <p className="text-center text-xs text-[var(--text-muted)] py-6">
          No Photo of the Day submissions yet. Upload the first one above! 📸
        </p>
      )}

      {/* Monthly Collages & Submissions */}
      {Object.entries(groupedByMonth)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([month, rows]) => (
          <div key={month} className="space-y-3">
            <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
              {month} Collage ({rows.length} photos)
            </h4>
            <div className="grid sm:grid-cols-2 gap-4">
              {rows.map((item) => (
                <div key={item.id} className="scrap-card p-3.5 space-y-2.5">
                  {item._imgUrl && (
                    <img src={item._imgUrl} alt={item.body || item.title} className="w-full aspect-square object-cover rounded-xl" />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] break-words">{item.body || 'Photo of the day'}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">{item.added_by} · {item.target_date}</p>
                    </div>
                    <button type="button" onClick={() => toggleFav(item)} className="cursor-pointer shrink-0">
                      <Heart className={`w-4 h-4 ${item.meta?.is_favourite ? 'fill-rose-500 text-rose-500' : 'text-[var(--text-muted)]'}`} />
                    </button>
                  </div>

                  {/* Comments */}
                  <div className="space-y-1 pt-2 border-t border-pink-100 dark:border-pink-400/10">
                    {(item.meta?.comments || []).map((c, idx) => (
                      <p key={idx} className="text-[11px] text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">{c.by}:</strong> {c.text}
                      </p>
                    ))}
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={commentDrafts[item.id] || ''}
                        onChange={(e) => setCommentDrafts((p) => ({ ...p, [item.id]: e.target.value }))}
                        placeholder="Add comment..."
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-full bg-[var(--bg-soft)] text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => addComment(item)}
                        className="px-2.5 py-1.5 rounded-full bg-pink-400 text-white text-[10px] cursor-pointer"
                        aria-label="Send comment"
                      >
                        <MessageSquare className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
