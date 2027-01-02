import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Music2,
  Heart,
  AlertCircle,
  Plus,
  SkipBack,
  SkipForward,
  Trash2,
  Pencil,
  Check,
  X,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useMusic } from '../context/MusicContext';
import { useAuth } from '../context/AuthContext';
import { APP_CONFIG } from '../config/appConfig';

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function OurSongSection({ onDataChange }) {
  const {
    playlist,
    currentTrack,
    currentIndex,
    isPlaying,
    isMuted,
    volume,
    currentTime,
    duration,
    hasError,
    playlistError,
    togglePlay,
    toggleMute,
    setVolume,
    seek,
    selectTrack,
    nextTrack,
    prevTrack,
    addSong,
    renameSong,
    removeSong,
    refreshSongs,
  } = useMusic();
  const { activePerson } = useAuth();

  const fileInputRef = useRef(null);
  const [showAdd, setShowAdd] = useState(false);
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please choose an MP3 audio file.');
      return;
    }
    setUploading(true);
    setUploadError('');
    try {
      await addSong({
        file: selectedFile,
        title: songTitle,
        artist: songArtist,
        added_by: activePerson,
      });
      setSongTitle('');
      setSongArtist('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setShowAdd(false);
      onDataChange?.();
    } catch (err) {
      setUploadError(err?.message || 'Could not upload song.');
    } finally {
      setUploading(false);
    }
  };

  const saveRename = async (id) => {
    if (!editingTitle.trim()) return;
    setUploadError('');
    try {
      await renameSong(id, editingTitle);
      setEditingId(null);
      onDataChange?.();
    } catch (err) {
      setUploadError(err?.message || 'Could not rename song.');
    }
  };

  const handleDelete = async (song) => {
    setUploadError('');
    try {
      await removeSong(song);
      onDataChange?.();
    } catch (err) {
      setUploadError(err?.message || 'Could not remove song.');
    }
  };

  return (
    <section id="our-song" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-5xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="shared playlist"
          title="Our Little Song 🎶"
          subtitle={APP_CONFIG.SONG_SUBTITLE}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="scrap-card tape-strip p-5 sm:p-10 bg-gradient-to-br from-[#FFF9FB] via-white to-[#F5EFFC] dark:from-[#261823] dark:via-[#221620] dark:to-[#1F172B] min-w-0"
        >
          <div className="grid md:grid-cols-[auto_1fr] gap-6 sm:gap-8 items-center">
            {/* Rotating vinyl */}
            <div className="relative mx-auto w-40 h-40 sm:w-48 sm:h-48 flex items-center justify-center shrink-0">
              <div
                className={`absolute inset-0 rounded-full bg-gradient-to-tr from-pink-300/60 via-rose-200/40 to-purple-300/60 blur-xl transition-opacity duration-500 ${
                  isPlaying ? 'opacity-90' : 'opacity-40'
                }`}
              />
              <motion.div
                animate={{ rotate: isPlaying ? 360 : 0 }}
                transition={
                  isPlaying
                    ? { duration: 14, repeat: Infinity, ease: 'linear' }
                    : { duration: 0.5 }
                }
                className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-br from-[#2E1A26] via-[#45283B] to-[#23152A] p-4 shadow-xl border-4 border-white/80 dark:border-pink-200/20 flex items-center justify-center"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-[3px] border-pink-200/80 shadow-md">
                  <img
                    src={APP_CONFIG.LOGIN_PHOTO}
                    alt={currentTrack.title}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <span className="absolute w-3.5 h-3.5 rounded-full bg-white/95 shadow-inner border border-pink-300" />
              </motion.div>
            </div>

            {/* Player controls */}
            <div className="space-y-4 min-w-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[var(--accent-pink)] mb-1">
                  <Music2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isPlaying ? 'Now Playing' : 'Ready to Play'}</span>
                  <span className="text-[var(--text-muted)] font-normal">
                    · Added by {currentTrack.added_by || 'Thambi Dilli'}
                  </span>
                </div>
                <h3 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] break-words">
                  {currentTrack.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {playlist.length} {playlist.length === 1 ? 'song' : 'songs'} in our shared playlist
                </p>
              </div>

              {hasError && (
                <div className="flex items-start gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Audio file could not load. Check the MP3 file and try again.</span>
                </div>
              )}

              <div>
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.5}
                  value={currentTime}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Song progress"
                  className="w-full accent-pink-400 cursor-pointer h-2 rounded-lg"
                />
                <div className="flex justify-between text-[11px] font-medium text-[var(--text-muted)] mt-1">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prevTrack}
                    disabled={playlist.length <= 1}
                    aria-label="Previous song"
                    className="w-9 h-9 rounded-full bg-[var(--bg-soft)] border border-pink-200/60 dark:border-pink-400/20 flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-sm shadow-lg shadow-pink-300/40 hover:scale-[1.03] transition cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play Song'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={nextTrack}
                    disabled={playlist.length <= 1}
                    aria-label="Next song"
                    className="w-9 h-9 rounded-full bg-[var(--bg-soft)] border border-pink-200/60 dark:border-pink-400/20 flex items-center justify-center text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="w-9 h-9 rounded-full bg-[var(--bg-soft)] border border-pink-200/60 dark:border-pink-400/20 flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label="Volume"
                    className="w-20 sm:w-24 accent-purple-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Shared Playlist Header + Add Song */}
          <div className="mt-8 pt-6 border-t border-pink-200/50 dark:border-pink-400/15">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
                Shared Playlist
              </h4>
              <button
                type="button"
                onClick={() => setShowAdd((s) => !s)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold shadow-sm hover:scale-105 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Song</span>
              </button>
            </div>

            {(playlistError || uploadError) && (
              <div className="mb-4 flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-500/25 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
                <span className="flex items-start gap-2 min-w-0 break-words">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{uploadError || playlistError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => refreshSongs()}
                  className="shrink-0 inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Retry
                </button>
              </div>
            )}

            {showAdd && (
              <form
                onSubmit={handleUpload}
                className="mb-5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/60 dark:border-pink-400/20 p-4 space-y-3"
              >
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={songTitle}
                    onChange={(e) => setSongTitle(e.target.value)}
                    placeholder="Song title (e.g. Our Favourite Melody)"
                    className="w-full min-w-0 px-3.5 py-2 rounded-xl bg-white dark:bg-[#221620] border border-pink-200/60 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    value={songArtist}
                    onChange={(e) => setSongArtist(e.target.value)}
                    placeholder="Artist (optional)"
                    className="w-full min-w-0 px-3.5 py-2 rounded-xl bg-white dark:bg-[#221620] border border-pink-200/60 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/*"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="block w-full max-w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-pink-100 file:text-pink-700 hover:file:bg-pink-200 cursor-pointer"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={uploading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-pink-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Music2 className="w-3.5 h-3.5" />}
                    <span>{uploading ? 'Uploading...' : 'Save to Playlist'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdd(false)}
                    className="px-3 py-2 text-xs text-[var(--text-muted)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2">
              {playlist.map((song, idx) => {
                const active = idx === currentIndex;
                const isEditing = editingId === song.id;
                return (
                  <div
                    key={song.id}
                    className={`rounded-2xl px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2 border transition min-w-0 ${
                      active
                        ? 'bg-pink-50/90 dark:bg-pink-500/15 border-pink-300/70 dark:border-pink-400/35'
                        : 'bg-white/60 dark:bg-white/[0.03] border-pink-200/40 dark:border-pink-400/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => selectTrack(idx, true)}
                        className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-400 to-purple-400 text-white flex items-center justify-center shrink-0 cursor-pointer"
                        aria-label={`Play ${song.title}`}
                      >
                        {active && isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5 min-w-0">
                            <input
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              className="min-w-0 px-2 py-1 rounded-lg bg-white dark:bg-[#221620] border border-pink-300 text-xs flex-1"
                            />
                            <button type="button" onClick={() => saveRename(song.id)} className="text-emerald-600 cursor-pointer shrink-0">
                              <Check className="w-4 h-4" />
                            </button>
                            <button type="button" onClick={() => setEditingId(null)} className="text-[var(--text-muted)] cursor-pointer shrink-0">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {song.title}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)] truncate">
                              Added by {song.added_by || 'Thambi Dilli'}
                              {song.artist ? ` · ${song.artist}` : ''}
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    {!song.isDefault && !isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(song.id);
                            setEditingTitle(song.title);
                          }}
                          aria-label="Rename song"
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--accent-pink)] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(song)}
                          aria-label="Remove song"
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <p className="mt-5 text-[11px] text-[var(--text-muted)] flex items-start gap-1.5">
            <Heart className="w-3 h-3 text-pink-400 fill-pink-400 shrink-0 mt-0.5" />
            <span>Both Jaanu Akka and Thambi Dilli have equal permission to add, rename, or remove songs.</span>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
