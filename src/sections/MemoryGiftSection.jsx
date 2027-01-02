import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Sparkles, Lock, Shuffle, Star, MessageCircleHeart } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import SecretKeyModal from '../components/SecretKeyModal';
import ExactChatModal from '../components/ExactChatModal';
import surprises from '../data/surprises.json';

export default function MemoryGiftSection() {
  const [randomMsg, setRandomMsg] = useState(null);
  const [pendingCard, setPendingCard] = useState(null);
  const [unlockedCards, setUnlockedCards] = useState({});
  const [activeChat, setActiveChat] = useState(null);
  const [revealedReasons, setRevealedReasons] = useState({});

  const pickSurprise = () => {
    const list = surprises.randomMessages;
    let next = list[Math.floor(Math.random() * list.length)];
    if (randomMsg && list.length > 1 && next.text === randomMsg.text) {
      next = list[(list.indexOf(next) + 1) % list.length];
    }
    setRandomMsg(next);
  };

  const handleCardClick = (item) => {
    if (unlockedCards[item.id]) {
      setActiveChat({ isoDate: item.isoDate, title: item.title });
    } else {
      setPendingCard(item);
    }
  };

  const handleUnlocked = (card) => {
    setUnlockedCards((prev) => ({ ...prev, [card.id]: true }));
    setPendingCard(null);
    setActiveChat({ isoDate: card.isoDate, title: card.title });
  };

  const toggleReason = (idx) =>
    setRevealedReasons((prev) => ({ ...prev, [idx]: !prev[idx] }));

  return (
    <section id="gifts" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0 space-y-24">
        {/* 1. Surprise Message from Actual WhatsApp Chat */}
        <div>
          <SectionHeader
            kicker="a tiny surprise"
            title="Pick a Real Memory"
            subtitle="Press the button below to reveal a randomly selected meaningful message straight from our actual WhatsApp chat."
          />

          <div className="max-w-2xl mx-auto text-center">
            <button
              type="button"
              onClick={pickSurprise}
              className="group inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-sm sm:text-base shadow-lg shadow-pink-300/45 hover:scale-[1.03] transition cursor-pointer"
            >
              {randomMsg ? <Shuffle className="w-4 h-4" /> : <Gift className="w-4 h-4" />}
              <span>{randomMsg ? 'Show Me a Random Memory 💗' : 'Show Me a Random Memory 💗'}</span>
            </button>

            <AnimatePresence mode="wait">
              {randomMsg && (
                <motion.div
                  key={randomMsg.date + randomMsg.text}
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.96 }}
                  transition={{ duration: 0.35 }}
                  className="mt-7 scrap-card tape-strip p-6 sm:p-8 text-left"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-200">
                      {randomMsg.date}
                    </span>
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      {randomMsg.sender}
                    </span>
                  </div>
                  <p className="text-base sm:text-lg font-medium text-[var(--text-primary)] leading-relaxed italic mb-3">
                    &ldquo;{randomMsg.text}&rdquo;
                  </p>
                  <p className="font-handwriting text-xl text-[var(--accent-pink)]">
                    {randomMsg.note}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 2. Things I Never Want to Forget — Secret Key Locked Cards */}
        <div id="never-forget">
          <SectionHeader
            kicker="secret key protected"
            title="Things I Never Want to Forget 💗"
            subtitle="Click any card and enter the four-digit secret key to unlock the exact original WhatsApp conversation from that day."
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {surprises.neverForget.map((item) => {
              const unlocked = !!unlockedCards[item.id];
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => handleCardClick(item)}
                  whileTap={{ scale: 0.98 }}
                  className={`scrap-card p-6 text-left transition-all duration-300 cursor-pointer border hover:-translate-y-1 ${
                    unlocked
                      ? 'bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-950/30 dark:to-purple-950/30 border-pink-300/70 dark:border-pink-400/35'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-[var(--accent-pink)]">
                      {item.date}
                    </span>
                    {unlocked ? (
                      <MessageCircleHeart className="w-4 h-4 text-pink-400" />
                    ) : (
                      <Lock className="w-4 h-4 text-[var(--text-muted)]" />
                    )}
                  </div>
                  <h3 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-3">
                    {item.hidden}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-lavender)]">
                    {unlocked ? 'Open full exact chat →' : 'Enter key to open exact chat →'}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* 3. Little Reasons Why You're Special */}
        <div id="reasons">
          <SectionHeader
            kicker="secret notes"
            title="Little Reasons Why You're Special"
            subtitle="Click any heart note to reveal why your presence means so much."
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {surprises.reasonsSpecial.map((r, idx) => {
              const open = !!revealedReasons[idx];
              return (
                <motion.button
                  key={r.title}
                  type="button"
                  onClick={() => toggleReason(idx)}
                  whileTap={{ scale: 0.98 }}
                  className="scrap-card p-6 text-center hover:-translate-y-1 transition cursor-pointer"
                >
                  <span className="text-3xl block mb-2.5">{r.emoji}</span>
                  <h3 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] mb-2">
                    {r.title}
                  </h3>
                  {open ? (
                    <motion.p
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-sm text-[var(--text-secondary)] leading-relaxed"
                    >
                      {r.hidden}
                    </motion.p>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-pink)] px-3 py-1 rounded-full bg-pink-100/70 dark:bg-pink-500/15">
                      <Sparkles className="w-3 h-3" /> Tap to reveal
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* 4. Our Best Memories */}
        <div id="best-memories">
          <SectionHeader
            kicker="golden pages"
            title="Our Best Memories"
            subtitle="A handful of chapters that always bring a smile back."
          />

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {surprises.bestMemories.map((m, idx) => (
              <motion.div
                key={m.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: idx * 0.05 }}
                className="scrap-card p-6 flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200">
                    <Star className="w-3 h-3 fill-purple-400 text-purple-400" />
                    {m.badge}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">{m.date}</span>
                </div>
                <h3 className="font-serif-display text-xl font-semibold text-[var(--text-primary)] mb-2">
                  {m.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {m.story}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Password popup for unlocking exact conversation */}
      <SecretKeyModal
        card={pendingCard}
        onClose={() => setPendingCard(null)}
        onUnlocked={handleUnlocked}
      />

      {/* Exact full WhatsApp conversation viewer */}
      <ExactChatModal
        isoDate={activeChat?.isoDate}
        title={activeChat?.title}
        onClose={() => setActiveChat(null)}
      />
    </section>
  );
}
