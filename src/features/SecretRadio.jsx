import { useState, useEffect, useCallback } from 'react';
import { Play, Pause, Heart, Plus, Radio, SkipBack, SkipForward, AlertCircle } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { useAuth } from '../context/AuthContext';
import { listCollection, addCollectionItem, updateSong } from '../lib/sharedStore';

export default function SecretRadio() {
  const { activePerson, authenticated } = useAuth();
  const { playlist, currentIndex, isPlaying, selectTrack, togglePlay, nextTrack, prevTrack, refreshSongs } = useMusic();

  const [playlists, setPlaylists] = useState([]);
  const [newPlName, setNewPlName] = useState('');
  const [error, setError] = useState('');

  const loadPlaylists = useCallback(async () => {
    try {
      const rows = await listCollection('radio_playlists', []);
      setPlaylists(rows);
    } catch (err) {
      setError(err?.message || 'Could not load playlists.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) loadPlaylists();
  }, [authenticated, loadPlaylists]);

  const createPlaylist = async (e) => {
    e.preventDefault();
    if (!newPlName.trim()) return;
    try {
      const created = await addCollectionItem('radio_playlists', {
        title: newPlName.trim(),
        added_by: activePerson,
      });
      setPlaylists((prev) => [created, ...prev]);
      setNewPlName('');
    } catch (err) {
      setError(err?.message || 'Could not create playlist.');
    }
  };

  const toggleFav = async (song) => {
    if (song.isDefault) return;
    try {
      await updateSong(song.id, { is_favourite: !song.is_favourite });
      await refreshSongs();
    } catch (err) {
      setError(err?.message || 'Could not update song favourite.');
    }
  };

  const dedicateSong = async (song) => {
    if (song.isDefault) return;
    const to = activePerson === 'Jaanu Akka' ? 'Thambi Dilli' : 'Jaanu Akka';
    try {
      await updateSong(song.id, { dedicated_to: song.dedicated_to ? '' : to });
      await refreshSongs();
    } catch (err) {
      setError(err?.message || 'Could not dedicate song.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      <div className="scrap-card p-5 text-center bg-gradient-to-br from-[#FFF9FB] to-[#F5EFFC] dark:from-[#261823] dark:to-[#20172A] space-y-3">
        <Radio className="w-8 h-8 text-[var(--accent-pink)] mx-auto" />
        <h4 className="font-serif-display text-xl font-bold text-[var(--text-primary)]">
          {playlist[currentIndex]?.title || 'Our Secret Radio'}
        </h4>
        <div className="flex justify-center gap-3">
          <button type="button" onClick={prevTrack} className="w-9 h-9 rounded-full bg-white dark:bg-white/10 flex items-center justify-center cursor-pointer" aria-label="Previous"><SkipBack className="w-4 h-4" /></button>
          <button type="button" onClick={togglePlay} className="px-6 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button type="button" onClick={nextTrack} className="w-9 h-9 rounded-full bg-white dark:bg-white/10 flex items-center justify-center cursor-pointer" aria-label="Next"><SkipForward className="w-4 h-4" /></button>
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">
          Upload new MP3 files inside the main &ldquo;Our Little Song&rdquo; section — they appear here automatically!
        </p>
      </div>

      {/* Named Playlists */}
      <form onSubmit={createPlaylist} className="flex gap-2">
        <input type="text" value={newPlName} onChange={(e) => setNewPlName(e.target.value)} placeholder="Create a named playlist (e.g. Late Night Vibes)" className="flex-1 min-w-0 px-4 py-2 rounded-full bg-[var(--bg-soft)] text-xs" />
        <button type="submit" className="px-4 py-2 rounded-full bg-pink-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0">
          <Plus className="w-3.5 h-3.5" /> Create
        </button>
      </form>
      {playlists.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {playlists.map((pl) => (
            <span key={pl.id} className="px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200 text-xs font-semibold">
              🎵 {pl.title}
            </span>
          ))}
        </div>
      )}

      {/* Tracks */}
      <div className="space-y-2">
        {playlist.map((s, idx) => (
          <div key={s.id} className="scrap-card px-4 py-3 flex items-center justify-between gap-2">
            <button type="button" onClick={() => selectTrack(idx, true)} className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer">
              <span className="w-8 h-8 rounded-full bg-pink-100 dark:bg-pink-500/20 flex items-center justify-center shrink-0">
                {idx === currentIndex && isPlaying ? <Pause className="w-3.5 h-3.5 text-pink-500" /> : <Play className="w-3.5 h-3.5 text-pink-500 ml-0.5" />}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{s.title}</p>
                <p className="text-[10px] text-[var(--text-muted)] truncate">
                  Added by {s.added_by} {s.dedicated_to ? `· Dedicated to ${s.dedicated_to} 💗` : ''}
                </p>
              </div>
            </button>
            {!s.isDefault && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={() => dedicateSong(s)} className="text-[10px] px-2.5 py-1 rounded-full bg-[var(--bg-soft)] text-[var(--accent-pink)] cursor-pointer">
                  Dedicate
                </button>
                <button type="button" onClick={() => toggleFav(s)} className="cursor-pointer" aria-label="Toggle favourite song">
                  <Heart className={`w-4 h-4 ${s.is_favourite ? 'fill-rose-500 text-rose-500' : 'text-[var(--text-muted)]'}`} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
