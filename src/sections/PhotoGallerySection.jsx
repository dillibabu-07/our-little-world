import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Upload,
  Heart,
  Trash2,
  Pencil,
  Maximize2,
  X,
  Loader2,
  Check,
  Calendar,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listPhotos,
  uploadPhoto,
  updatePhoto,
  deletePhoto,
  isUuid,
} from '../lib/sharedStore';

export default function PhotoGallerySection({ onDataChange }) {
  const { activePerson, authenticated } = useAuth();
  const fileRef = useRef(null);

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'fav'
  const [showUpload, setShowUpload] = useState(false);
  const [files, setFiles] = useState([]);
  const [caption, setCaption] = useState('');
  const [description, setDescription] = useState('');
  const [memoryDate, setMemoryDate] = useState(new Date().toISOString().slice(0, 10));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lightbox, setLightbox] = useState(null);
  const [editing, setEditing] = useState(null);

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const rows = await listPhotos();
      setPhotos(rows);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load shared photos.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) refresh();
  }, [authenticated, refresh]);

  const silentRefresh = useCallback(() => refresh({ silent: true }), [refresh]);
  useVisibilityRefresh(silentRefresh, authenticated, 30000);

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 3500);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!files.length) {
      setError('Select at least one image from your gallery.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    try {
      for (const file of files) {
        await uploadPhoto({
          file,
          caption,
          description,
          memory_date: memoryDate,
          added_by: activePerson,
        });
      }
      const count = files.length;
      setFiles([]);
      setCaption('');
      setDescription('');
      if (fileRef.current) fileRef.current.value = '';
      setShowUpload(false);
      await refresh({ silent: true });
      flashNotice(`Uploaded ${count} photo${count === 1 ? '' : 's'} to our shared gallery! 💗`);
      onDataChange?.();
    } catch (err) {
      setError(err?.message || 'Upload failed. Nothing was lost — please try again.');
    } finally {
      setUploading(false);
    }
  };

  const toggleFav = async (photo) => {
    if (!isUuid(photo.id)) return;
    setError('');
    try {
      const updated = await updatePhoto(photo.id, { is_favourite: !photo.is_favourite });
      setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, ...updated } : p)));
      onDataChange?.();
    } catch (err) {
      setError(err?.message || 'Could not update favourite status.');
    }
  };

  const handleDelete = async (photo) => {
    if (!isUuid(photo.id)) return;
    setError('');
    try {
      await deletePhoto(photo);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      if (lightbox?.id === photo.id) setLightbox(null);
      flashNotice('Photo deleted.');
      onDataChange?.();
    } catch (err) {
      setError(err?.message || 'Could not delete photo.');
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editing || !isUuid(editing.id)) return;
    setError('');
    try {
      const updated = await updatePhoto(editing.id, {
        caption: editing.caption,
        description: editing.description,
        memory_date: editing.memory_date,
      });
      setPhotos((prev) => prev.map((p) => (p.id === editing.id ? { ...p, ...updated } : p)));
      setEditing(null);
      flashNotice('Photo details updated! 💗');
      onDataChange?.();
    } catch (err) {
      setError(err?.message || 'Could not save photo changes.');
    }
  };

  const visiblePhotos = filter === 'fav' ? photos.filter((p) => p.is_favourite) : photos;

  return (
    <section id="gallery" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="shared polaroid wall"
          title="Shared Photo Gallery 📸"
          subtitle="Both Jaanu Akka and Thambi Dilli can upload photos, add captions & dates, favourite moments, edit, or delete equally."
        />

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="inline-flex flex-wrap rounded-full p-1 bg-white/80 dark:bg-white/10 border border-pink-200/60 dark:border-pink-400/20">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                filter === 'all'
                  ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              All ({photos.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('fav')}
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1 ${
                filter === 'fav'
                  ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Heart className="w-3 h-3" /> Favourites ({photos.filter((p) => p.is_favourite).length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowUpload((s) => !s)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white text-xs sm:text-sm font-semibold shadow-md shadow-pink-300/40 hover:scale-105 transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Photo</span>
          </button>
        </div>

        {error && (
          <div className="mb-6 flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-500/25 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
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
          <p className="mb-6 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/60 rounded-2xl px-4 py-2.5">
            {notice}
          </p>
        )}

        {/* Upload Drawer */}
        <AnimatePresence>
          {showUpload && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleUpload}
              className="overflow-hidden mb-10"
            >
              <div className="scrap-card p-5 sm:p-6 space-y-4 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
                    Add Photos (Uploading as {activePerson})
                  </h3>
                  <button type="button" onClick={() => setShowUpload(false)} className="text-[var(--text-muted)] cursor-pointer shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                  className="block w-full max-w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-pink-100 file:text-pink-700 hover:file:bg-pink-200 cursor-pointer"
                />

                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Caption (optional)"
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
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description or story behind this photo (optional)"
                  className="w-full min-w-0 px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
                />

                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-sm font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                  <span>
                    {uploading ? 'Uploading...' : `Upload ${files.length || ''} Photo${files.length === 1 ? '' : 's'}`}
                  </span>
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Grid */}
        {loading ? (
          <div className="py-12 text-center text-[var(--text-muted)]">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-pink-400" />
            Loading photos...
          </div>
        ) : visiblePhotos.length === 0 ? (
          <div className="scrap-card p-10 text-center text-[var(--text-secondary)]">
            No photos in this view yet. Click <strong>Upload Photo</strong> to add one!
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {visiblePhotos.map((photo, idx) => {
              const editable = isUuid(photo.id);
              return (
                <motion.figure
                  key={photo.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: Math.min(idx * 0.04, 0.2) }}
                  className="bg-white dark:bg-[#241722] rounded-2xl p-3.5 pb-4 shadow-lg border border-pink-200/50 dark:border-pink-400/15 tape-strip flex flex-col min-w-0"
                >
                  <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-pink-50 dark:bg-pink-950/30 group">
                    <img
                      src={photo.image_url}
                      alt={photo.caption}
                      onClick={() => setLightbox(photo)}
                      className="w-full h-full object-cover object-top cursor-pointer group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <button
                      type="button"
                      onClick={() => setLightbox(photo)}
                      aria-label="Open full screen"
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                    {editable && (
                      <button
                        type="button"
                        onClick={() => toggleFav(photo)}
                        aria-label="Mark favourite"
                        className="absolute top-2.5 left-2.5 w-8 h-8 rounded-full bg-white/90 dark:bg-black/50 flex items-center justify-center shadow-sm cursor-pointer"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            photo.is_favourite
                              ? 'fill-rose-500 text-rose-500'
                              : 'text-[var(--text-muted)]'
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  <figcaption className="mt-3 px-1 flex-1 flex flex-col justify-between min-w-0">
                    <div className="min-w-0">
                      <p className="font-handwriting text-xl text-[var(--text-primary)] leading-snug break-words">
                        {photo.caption || 'Sweet memory'}
                      </p>
                      {photo.description && (
                        <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2 break-words">
                          {photo.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-3 pt-2 border-t border-pink-100 dark:border-pink-400/10 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                      <span className="truncate">
                        Added by <strong>{photo.added_by}</strong>
                        {photo.memory_date ? ` · ${photo.memory_date}` : ''}
                      </span>
                      {editable && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditing({ ...photo })}
                            aria-label="Edit photo details"
                            className="p-1 hover:text-[var(--accent-pink)] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(photo)}
                            aria-label="Delete photo"
                            className="p-1 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </figcaption>
                </motion.figure>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-screen lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close full-screen"
              className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer hover:bg-white/25"
            >
              <X className="w-5 h-5" />
            </button>
            <div onClick={(e) => e.stopPropagation()} className="max-w-3xl w-full text-center">
              <img
                src={lightbox.image_url}
                alt={lightbox.caption}
                className="max-h-[75vh] max-w-full mx-auto rounded-2xl shadow-2xl object-contain"
              />
              <p className="mt-4 font-handwriting text-2xl text-pink-100 break-words">
                {lightbox.caption}
              </p>
              {lightbox.description && (
                <p className="text-xs sm:text-sm text-white/75 mt-1 break-words">{lightbox.description}</p>
              )}
              <p className="text-[11px] text-white/60 mt-2 inline-flex items-center gap-1.5">
                <Calendar className="w-3 h-3" />
                Added by {lightbox.added_by}
                {lightbox.memory_date ? ` · ${lightbox.memory_date}` : ''}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Photo Modal */}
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
              onSubmit={saveEdit}
              onClick={(e) => e.stopPropagation()}
              className="scrap-card max-w-md w-full p-6 space-y-3.5"
            >
              <h3 className="font-serif-display text-xl font-bold text-[var(--text-primary)]">
                Edit Photo Details
              </h3>
              <input
                type="text"
                value={editing.caption}
                onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
                placeholder="Caption"
                className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <input
                type="date"
                value={editing.memory_date || ''}
                onChange={(e) => setEditing({ ...editing, memory_date: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <textarea
                rows={3}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Description"
                className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs text-[var(--text-muted)] cursor-pointer"
                >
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
