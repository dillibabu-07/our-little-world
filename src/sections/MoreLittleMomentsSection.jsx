import { useState, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  MessageCircleHeart,
  Flower2,
  Camera,
  SmilePlus,
  Film,
  Compass,
  MapPin,
  Sparkles,
  Gamepad2,
  MoonStar,
  Mic,
  BookOpenText,
  Radio,
  BookMarked,
  FileHeart,
  ArrowRight,
} from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import FeatureModal, { FeatureLoader } from '../components/FeatureModal';

// Lazy-load heavy features so the main page stays super fast!
const DailyConnection = lazy(() => import('../features/DailyConnection'));
const MoodGarden = lazy(() => import('../features/MoodGarden'));
const RandomMemory = lazy(() => import('../features/RandomMemory'));
const VoiceCorner = lazy(() => import('../features/VoiceCorner'));
const BucketList = lazy(() => import('../features/BucketList'));
const PhotoOfTheDay = lazy(() => import('../features/PhotoOfTheDay'));
const LittleArcade = lazy(() => import('../features/LittleArcade'));
const VirtualDateNight = lazy(() => import('../features/VirtualDateNight'));
const MemoryMap = lazy(() => import('../features/MemoryMap'));
const AppreciationJar = lazy(() => import('../features/AppreciationJar'));
const OurYearbook = lazy(() => import('../features/OurYearbook'));
const EmergencySmile = lazy(() => import('../features/EmergencySmile'));
const InteractiveStoryMode = lazy(() => import('../features/InteractiveStoryMode'));
const SecretRadio = lazy(() => import('../features/SecretRadio'));
const ScrapbookGenerator = lazy(() => import('../features/ScrapbookGenerator'));

const CATEGORIES = [
  {
    name: 'Daily Moments',
    features: [
      { id: 'daily', icon: MessageCircleHeart, emoji: '💬', title: 'Daily Connection', desc: 'One shared daily question for both of us, saved in history.', comp: DailyConnection },
      { id: 'mood', icon: Flower2, emoji: '🌸', title: 'Our Mood Garden', desc: 'Pick your mood and bloom a flower together every day.', comp: MoodGarden },
      { id: 'potd', icon: Camera, emoji: '📸', title: 'Photo of the Day', desc: 'Daily photo challenges, comments, favourites & monthly collage.', comp: PhotoOfTheDay },
      { id: 'smile-btn', icon: SmilePlus, emoji: '🥹', title: 'Need a Smile?', desc: 'Instant surprise comfort from our real photos, notes & memories.', comp: EmergencySmile },
    ],
  },
  {
    name: 'Memories',
    features: [
      { id: 'random', icon: Film, emoji: '🎞️', title: 'Random Memory', desc: 'Surprise Me button pulling from real photos, wall & memories.', comp: RandomMemory },
      { id: 'bucket', icon: Compass, emoji: '🌍', title: 'Our Bucket List', desc: 'Things we want to do together with progress tracking.', comp: BucketList },
      { id: 'map', icon: MapPin, emoji: '🗺️', title: 'Our Memory Map', desc: 'Pin meaningful places manually on an interactive map.', comp: MemoryMap },
      { id: 'jar', icon: Sparkles, emoji: '🫙', title: 'Appreciation Jar', desc: 'Tuck sweet notes inside and pull a fresh one anytime.', comp: AppreciationJar },
    ],
  },
  {
    name: 'Fun & Games',
    features: [
      { id: 'arcade', icon: Gamepad2, emoji: '🎮', title: 'Our Little Arcade', desc: '5 playful shared games with score tracking & leaderboard.', comp: LittleArcade },
      { id: 'date', icon: MoonStar, emoji: '🌙', title: 'Virtual Date Night', desc: 'Movie, dinner, topic & playlist spinner with saved memories.', comp: VirtualDateNight },
    ],
  },
  {
    name: 'Special Experiences',
    features: [
      { id: 'voice', icon: Mic, emoji: '🎙️', title: 'Voice Message Corner', desc: 'Record, preview & share private voice notes securely.', comp: VoiceCorner },
      { id: 'story', icon: BookOpenText, emoji: '✨', title: 'Interactive Story Mode', desc: '7 chapters built from our real chats with bookmarks.', comp: InteractiveStoryMode },
      { id: 'radio', icon: Radio, emoji: '📻', title: 'Our Secret Radio', desc: 'Named playlists, song dedications & private audio uploads.', comp: SecretRadio },
    ],
  },
  {
    name: 'Creative Memories',
    features: [
      { id: 'yearbook', icon: BookMarked, emoji: '📖', title: 'Our Yearbook', desc: 'Month-by-month digital yearbook with printable PDF export.', comp: OurYearbook },
      { id: 'scrapbook', icon: FileHeart, emoji: '💌', title: 'Scrapbook Generator', desc: 'Custom themed scrapbook builder with multi-page PDF download.', comp: ScrapbookGenerator },
    ],
  },
];

const ALL_FEATURES = CATEGORIES.flatMap((c) => c.features);

export default function MoreLittleMomentsSection() {
  const [activeId, setActiveId] = useState(null);
  const activeFeature = ALL_FEATURES.find((f) => f.id === activeId) || null;
  const ActiveComponent = activeFeature?.comp || null;

  return (
    <section id="more-moments" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0">
        <SectionHeader
          kicker="15 new shared experiences"
          title="More Little Moments 💗"
          subtitle="Open any card to explore our daily rituals, voice corner, games, yearbook, and creative scrapbook — all synced between both devices."
        />

        {/* Quick Emergency Smile Button */}
        <div className="flex justify-center mb-12">
          <button
            type="button"
            onClick={() => setActiveId('smile-btn')}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-sm sm:text-base shadow-lg shadow-pink-300/45 hover:scale-105 transition cursor-pointer"
          >
            <span>Need a Smile? 💗</span>
          </button>
        </div>

        <div className="space-y-12">
          {CATEGORIES.map((cat) => (
            <div key={cat.name}>
              <h3 className="font-serif-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-2">
                <span className="h-[2px] w-6 bg-pink-300 rounded-full" />
                {cat.name}
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {cat.features.map((f, idx) => {
                  const Icon = f.icon;
                  return (
                    <motion.button
                      key={f.id}
                      type="button"
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.4, delay: idx * 0.04 }}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveId(f.id)}
                      className="scrap-card p-5 text-left flex flex-col justify-between gap-4 hover:border-pink-300 dark:hover:border-pink-400/45 transition cursor-pointer group min-w-0"
                    >
                      <div>
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-100 to-purple-100 dark:from-pink-500/20 dark:to-purple-500/20 flex items-center justify-center mb-3.5 group-hover:scale-110 transition-transform">
                          <Icon className="w-5 h-5 text-[var(--accent-pink)]" />
                        </div>
                        <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] mb-1">
                          {f.emoji} {f.title}
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {f.desc}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-lavender)]">
                        Open Feature <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <FeatureModal
        open={Boolean(activeFeature)}
        title={activeFeature?.title || ''}
        subtitle={activeFeature?.desc || ''}
        emoji={activeFeature?.emoji}
        onClose={() => setActiveId(null)}
      >
        {ActiveComponent && (
          <Suspense fallback={<FeatureLoader />}>
            <ActiveComponent />
          </Suspense>
        )}
      </FeatureModal>
    </section>
  );
}
