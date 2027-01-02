import { Play, Pause, Volume2, VolumeX, Music } from 'lucide-react';
import { useMusic } from '../context/MusicContext';

export default function FloatingMusicPlayer() {
  const { isPlaying, isMuted, togglePlay, toggleMute } = useMusic();

  return (
    <div className="fixed bottom-4 left-3 sm:bottom-6 sm:left-6 z-40 flex items-center gap-1 pl-1.5 pr-2 py-1.5 sm:gap-1.5 sm:pl-2 sm:pr-2.5 sm:py-2 rounded-full bg-white/92 dark:bg-[#241722]/92 backdrop-blur-md border border-pink-200/70 dark:border-pink-400/25 shadow-lg shadow-pink-300/25 dark:shadow-black/40 max-w-[calc(100vw-5.5rem)]">
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause Our Little Song' : 'Play Our Little Song'}
        className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-400 to-purple-400 text-white flex items-center justify-center shadow-sm hover:scale-105 transition cursor-pointer"
      >
        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>

      <a
        href="#our-song"
        className="px-2 flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-pink)] transition"
      >
        {isPlaying ? (
          <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
            <span className="w-0.5 bg-pink-400 rounded-full animate-pulse h-2" />
            <span className="w-0.5 bg-purple-400 rounded-full animate-pulse h-3.5" />
            <span className="w-0.5 bg-rose-400 rounded-full animate-pulse h-2.5" />
          </span>
        ) : (
          <Music className="w-3.5 h-3.5 text-pink-400" />
        )}
        <span className="hidden sm:inline">Our Song</span>
      </a>

      <button
        type="button"
        onClick={toggleMute}
        aria-label={isMuted ? 'Unmute song' : 'Mute song'}
        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-pink)] hover:bg-pink-100/50 dark:hover:bg-white/10 transition cursor-pointer"
      >
        {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
