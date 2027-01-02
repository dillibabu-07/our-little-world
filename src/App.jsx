import { useState, useEffect } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MusicProvider } from './context/MusicContext';
import FloatingHearts from './components/FloatingHearts';
import FloatingMusicPlayer from './components/FloatingMusicPlayer';
import Navbar from './components/Navbar';
import PresenceBar from './components/PresenceBar';
import BackToTop from './components/BackToTop';
import LoginGate from './components/LoginGate';
import HeroSection from './sections/HeroSection';
import MoreLittleMomentsSection from './sections/MoreLittleMomentsSection';
import OurSongSection from './sections/OurSongSection';
import StorySection from './sections/StorySection';
import SharedMemoriesSection from './sections/SharedMemoriesSection';
import MemoryGiftSection from './sections/MemoryGiftSection';
import PhotoGallerySection from './sections/PhotoGallerySection';
import YearChaptersSection from './sections/YearChaptersSection';
import TimelineSection from './sections/TimelineSection';
import ConversationsSection from './sections/ConversationsSection';
import EmotionalJourneySection from './sections/EmotionalJourneySection';
import ProfilesSection from './sections/ProfilesSection';
import ComparisonSection from './sections/ComparisonSection';
import ConflictsSection from './sections/ConflictsSection';
import InsightsSection from './sections/InsightsSection';
import EmotionalSurprisesSection from './sections/EmotionalSurprisesSection';
import MemoryCalendarSection from './sections/MemoryCalendarSection';
import TimeCapsuleSection from './sections/TimeCapsuleSection';
import MemoryQuizSection from './sections/MemoryQuizSection';
import JourneyMapSection from './sections/JourneyMapSection';
import HiddenHeartsSection from './sections/HiddenHeartsSection';
import MessageWallSection from './sections/MessageWallSection';
import LetterSection from './sections/LetterSection';
import ThankYouSection from './sections/ThankYouSection';
import FinalEnvelopeSection from './sections/FinalEnvelopeSection';
import stats from './data/chatStats.json';

function AppContent() {
  const { authenticated, authLoading } = useAuth();
  const [darkMode, setDarkMode] = useState(false);
  const [entered, setEntered] = useState(false);
  const [gateKey, setGateKey] = useState(0);
  const [gateStage, setGateStage] = useState('login');
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [didAutoRestore, setDidAutoRestore] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  useEffect(() => {
    if (!authLoading && authenticated && !didAutoRestore) {
      setDidAutoRestore(true);
      setEntered(true);
    }
    if (!authLoading && !authenticated && entered) {
      setEntered(false);
      setGateStage('login');
      setGateKey((k) => k + 1);
    }
  }, [authLoading, authenticated, didAutoRestore, entered]);

  const bumpRefresh = () => setRefreshSignal((n) => n + 1);

  const handleEnter = () => {
    setDidAutoRestore(true);
    setEntered(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleReplayWelcome = () => {
    setGateStage('welcome');
    setGateKey((k) => k + 1);
    setEntered(false);
  };

  const showMain = entered && authenticated;

  return (
    <MusicProvider>
      <AnimatePresence mode="wait">
        {authLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-[100svh] flex items-center justify-center bg-gradient-to-br from-[#FFF4F7] via-[#FFF9F2] to-[#F4ECFC] dark:from-[#1A1019] dark:via-[#170F16] dark:to-[#1E1428]"
          >
            <Heart className="w-8 h-8 text-pink-400 fill-pink-400 animate-pulse" />
          </motion.div>
        ) : !showMain ? (
          <motion.div
            key={`gate-${gateKey}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <LoginGate onEnter={handleEnter} initialStage={gateStage} />
          </motion.div>
        ) : (
          <motion.div
            key="main-world"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="min-h-screen w-full max-w-full overflow-x-clip paper-texture relative"
          >
            <FloatingHearts />
            <Navbar
              darkMode={darkMode}
              setDarkMode={setDarkMode}
              onReplayWelcome={handleReplayWelcome}
            />
            <PresenceBar />

            <main className="relative z-10 w-full max-w-full overflow-x-clip">
              <HeroSection />
              <MoreLittleMomentsSection />
              <OurSongSection onDataChange={bumpRefresh} />
              <StorySection />
              <YearChaptersSection />
              <TimelineSection />
              <ConversationsSection />
              <PhotoGallerySection onDataChange={bumpRefresh} />
              <EmotionalSurprisesSection />
              <MemoryCalendarSection />
              <TimeCapsuleSection />
              <MemoryQuizSection />
              <JourneyMapSection />
              <HiddenHeartsSection />
              <MessageWallSection />
              <MemoryGiftSection />
              <SharedMemoriesSection
                refreshSignal={refreshSignal}
                onDataChange={bumpRefresh}
              />
              <EmotionalJourneySection />
              <ProfilesSection />
              <ComparisonSection />
              <ConflictsSection />
              <InsightsSection />
              <LetterSection />
              <ThankYouSection />
              <FinalEnvelopeSection />
            </main>

            <footer className="relative z-10 py-10 px-4 pb-24 sm:pb-10 border-t border-pink-200/40 dark:border-pink-400/15 bg-white/50 dark:bg-black/20 backdrop-blur-sm">
              <div className="max-w-5xl mx-auto text-center space-y-2">
                <p className="font-serif-display text-lg font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2">
                  <Heart className="w-4 h-4 fill-pink-400 text-pink-400" />
                  Our Little World – Jaanu Akka &amp; Thambi Dilli
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Shared private scrapbook &amp; WhatsApp archive ({stats.dateRange.start} – {stats.dateRange.end}).
                  No phone numbers or private contact info included. Not published online.
                </p>
              </div>
            </footer>

            <FloatingMusicPlayer />
            <BackToTop />
          </motion.div>
        )}
      </AnimatePresence>
    </MusicProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </MotionConfig>
  );
}
