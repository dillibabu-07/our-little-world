import { useState, useEffect } from 'react';
import { Moon, Sun, Menu, X, Heart, RotateCcw, Music } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#more-moments', label: 'Moments' },
  { href: '#our-song', label: 'Music' },
  { href: '#story', label: 'Story' },
  { href: '#timeline', label: 'Timeline' },
  { href: '#gallery', label: 'Photos' },
  { href: '#open-when', label: 'Letters' },
  { href: '#calendar', label: 'Calendar' },
  { href: '#time-capsule', label: 'Capsule' },
  { href: '#quiz', label: 'Quiz' },
  { href: '#message-wall', label: 'Wall' },
  { href: '#shared-memories', label: 'Shared' },
  { href: '#final-envelope', label: 'Envelope' },
];

export default function Navbar({ darkMode, setDarkMode, onReplayWelcome }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/80 dark:bg-[#170F16]/85 backdrop-blur-lg shadow-sm border-b border-pink-200/40 dark:border-pink-400/15'
          : 'bg-transparent'
      }`}
    >
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        <a
          href="#home"
          className="flex items-center gap-1.5 sm:gap-2 font-serif-display text-sm sm:text-lg font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap min-w-0 truncate"
        >
          <Heart className="w-4 h-4 fill-pink-400 text-pink-400 shrink-0" />
          <span className="truncate">Our Little World</span>
        </a>

        <nav className="hidden lg:flex items-center gap-0.5">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-2.5 py-1.5 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-pink)] hover:bg-pink-100/50 dark:hover:bg-pink-500/10 transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <a
            href="#our-song"
            title="Go to Our Little Song"
            aria-label="Go to Our Little Song"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white/80 dark:bg-white/10 border border-pink-200/60 dark:border-pink-300/20 text-[var(--text-secondary)] hover:text-[var(--accent-pink)] hover:scale-105 transition"
          >
            <Music className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </a>

          {onReplayWelcome && (
            <button
              type="button"
              onClick={onReplayWelcome}
              title="Replay welcome animation"
              aria-label="Replay welcome animation"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white/80 dark:bg-white/10 border border-pink-200/60 dark:border-pink-300/20 text-[var(--text-secondary)] hover:text-[var(--accent-pink)] hover:scale-105 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white/80 dark:bg-white/10 border border-pink-200/60 dark:border-pink-300/20 text-[var(--text-secondary)] hover:text-[var(--accent-pink)] hover:scale-105 transition cursor-pointer"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white/80 dark:bg-white/10 border border-pink-200/60 dark:border-pink-300/20 text-[var(--text-secondary)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden bg-white/95 dark:bg-[#20141E]/95 backdrop-blur-lg border-b border-pink-200/40 dark:border-pink-300/15 px-4 py-4 grid grid-cols-2 gap-2 shadow-lg"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:bg-pink-100/60 dark:hover:bg-pink-500/15 hover:text-[var(--accent-pink)] transition"
              >
                {item.label}
              </a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
