import { createContext, useContext, useRef, useState, useEffect, useCallback } from 'react';
import { APP_CONFIG } from '../config/appConfig';
import { listSongs, uploadSong, updateSongTitle, deleteSong } from '../lib/sharedStore';
import { useAuth } from './AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';

const MusicContext = createContext(null);

const DEFAULT_TRACK = {
  id: 'seed-song-1',
  title: APP_CONFIG.SONG_TITLE,
  artist: 'Our Little World',
  audio_url: APP_CONFIG.SONG_SRC,
  added_by: 'Thambi Dilli',
  isDefault: true,
};

export function MusicProvider({ children }) {
  const { authenticated } = useAuth();
  const audioRef = useRef(null);
  const [playlist, setPlaylist] = useState([DEFAULT_TRACK]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.75);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [playlistError, setPlaylistError] = useState('');

  const currentTrack = playlist[currentIndex] || DEFAULT_TRACK;

  const refreshSongs = useCallback(async () => {
    if (!authenticated) return;
    try {
      const songs = await listSongs();
      if (songs && songs.length > 0) {
        setPlaylist(songs);
        setPlaylistError('');
      }
    } catch (err) {
      setPlaylistError(err?.message || 'Could not load shared playlist.');
    }
  }, [authenticated]);

  useEffect(() => {
    if (authenticated) {
      refreshSongs();
    } else {
      setPlaylist([DEFAULT_TRACK]);
      setCurrentIndex(0);
      setPlaylistError('');
    }
  }, [authenticated, refreshSongs]);

  useVisibilityRefresh(refreshSongs, authenticated, 30000);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      setHasError(false);
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setHasError(true);
    }
  }, []);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) pause();
    else play();
  }, [isPlaying, play, pause]);

  const selectTrack = useCallback(
    (index, autoPlay = true) => {
      if (index < 0 || index >= playlist.length) return;
      setCurrentIndex(index);
      setCurrentTime(0);
      setHasError(false);
      if (autoPlay) {
        setTimeout(() => {
          audioRef.current?.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        }, 60);
      }
    },
    [playlist.length]
  );

  const nextTrack = useCallback(() => {
    if (playlist.length <= 1) return;
    selectTrack((currentIndex + 1) % playlist.length, isPlaying);
  }, [playlist.length, currentIndex, isPlaying, selectTrack]);

  const prevTrack = useCallback(() => {
    if (playlist.length <= 1) return;
    selectTrack((currentIndex - 1 + playlist.length) % playlist.length, isPlaying);
  }, [playlist.length, currentIndex, isPlaying, selectTrack]);

  const addSong = useCallback(async ({ file, title, artist, added_by }) => {
    const created = await uploadSong({ file, title, artist, added_by });
    setPlaylist((prev) => {
      const [def, ...rest] = prev;
      return def?.isDefault ? [def, created, ...rest] : [created, ...prev];
    });
    setPlaylistError('');
    return created;
  }, []);

  const renameSong = useCallback(async (id, newTitle) => {
    const updated = await updateSongTitle(id, newTitle);
    setPlaylist((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: updated?.title || newTitle.trim() } : s))
    );
    return updated;
  }, []);

  const removeSong = useCallback(
    async (song) => {
      if (song.isDefault) return;
      await deleteSong(song);
      setPlaylist((prev) => {
        const next = prev.filter((s) => s.id !== song.id);
        setCurrentIndex((idx) => (idx >= next.length ? Math.max(0, next.length - 1) : idx));
        return next;
      });
    },
    []
  );

  const toggleMute = useCallback(() => setIsMuted((m) => !m), []);

  const setVolume = useCallback((val) => {
    const num = Math.min(1, Math.max(0, Number(val)));
    setVolumeState(num);
    if (num > 0) setIsMuted(false);
  }, []);

  const seek = useCallback((timeSec) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(timeSec)) return;
    audio.currentTime = timeSec;
    setCurrentTime(timeSec);
  }, []);

  return (
    <MusicContext.Provider
      value={{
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
        play,
        pause,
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
      }}
    >
      <audio
        ref={audioRef}
        src={currentTrack.audio_url}
        preload="metadata"
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setHasError(false);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          if (playlist.length > 1) {
            selectTrack((currentIndex + 1) % playlist.length, true);
          } else if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => setIsPlaying(false));
          }
        }}
        onError={() => {
          setHasError(true);
          setIsPlaying(false);
        }}
      />
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider');
  return ctx;
}
