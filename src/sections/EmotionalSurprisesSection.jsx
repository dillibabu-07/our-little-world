import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  X,
  Plus,
  Pencil,
  Shuffle,
  Lock,
  Unlock,
  Heart,
  Sparkles,
  Trash2,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listCollection,
  addCollectionItem,
  updateCollectionItem,
  deleteCollectionItem,
  isUuid,
} from '../lib/sharedStore';

const SEED_OPEN_WHEN = [
  {
    id: 'ow-1',
    title: "Open when you're sad",
    body: "Take a slow breath, Akka. You don't have to carry everything quietly. Even on heavy days, you still have your thambi cheering for your peace and smiling at your strength.",
    added_by: 'Thambi Dilli',
    category: '😢',
  },
  {
    id: 'ow-2',
    title: 'Open when you miss me',
    body: "Just drop an 'Oiii' or a random meme — no matter how busy the day is, our little conversations always find their way back to being the best part of the evening.",
    added_by: 'Thambi Dilli',
    category: '🥺',
  },
  {
    id: 'ow-3',
    title: 'Open when you need a smile',
    body: "Reminder: On Oct 6, 2025, I told you to wipe a rain-soaked bus seat with your shawl and you hit me with 'Ada po da'. Also, 736 🤣 emojis later, you still make every day lighter.",
    added_by: 'Thambi Dilli',
    category: '😊',
  },
  {
    id: 'ow-4',
    title: "Open when you're angry with me",
    body: "I'm sorry if my words, tone, or overthinking hurt you. I never want to be the reason your mood drops. Take your space — whenever you're ready, I'm here to listen properly.",
    added_by: 'Thambi Dilli',
    category: '😔',
  },
  {
    id: 'ow-5',
    title: 'Open when you feel alone',
    body: "You're never as alone as a quiet night makes it feel. Somewhere on the other side of this chat, there is a younger brother who is genuinely grateful you walked into his life.",
    added_by: 'Thambi Dilli',
    category: '🫂',
  },
];

const SEED_SMILES = [
  { id: 'sm-1', body: "Remember Day 1: 'Shal le thodachiko' → 'Ada po da' — instant comedy!", added_by: 'Thambi Dilli' },
  { id: 'sm-2', body: "You've sent 🤣 736 times in our chat — officially the laugh champion.", added_by: 'Thambi Dilli' },
  { id: 'sm-3', body: "Nov 12, 2025: 637 messages in a single day without running out of jokes.", added_by: 'Thambi Dilli' },
  { id: 'sm-4', body: "Jan 1, 2026 at 6:03 AM: 'Happy New Year ra thammuduuuuu!' + 'Luv u too 🫶🏻'.", added_by: 'Thambi Dilli' },
  { id: 'sm-5', body: "Your 'Saptiya da?' and 'Seekirama thoongu' always hit right when needed.", added_by: 'Thambi Dilli' },
  { id: 'sm-6', body: "Some people make ordinary college days feel like memories worth keeping.", added_by: 'Thambi Dilli' },
];

const SEED_PROMISES = [
  { id: 'pr-1', body: "No matter how busy life gets, let's not lose this bond.", added_by: 'Thambi Dilli' },
  { id: 'pr-2', body: "Let's keep understanding each other.", added_by: 'Thambi Dilli' },
  { id: 'pr-3', body: "Let's create more memories.", added_by: 'Thambi Dilli' },
  { id: 'pr-4', body: "Let's respect each other's time and feelings.", added_by: 'Thambi Dilli' },
];

export default function EmotionalSurprisesSection() {
  const { activePerson, authenticated } = useAuth();

  const [letters, setLetters] = useState(SEED_OPEN_WHEN);
  const [openLetter, setOpenLetter] = useState(null);
  const [editingLetter, setEditingLetter] = useState(null);
  const [newLetterTitle, setNewLetterTitle] = useState('');
  const [newLetterBody, setNewLetterBody] = useState('');
  const [showNewLetter, setShowNewLetter] = useState(false);

  const [smiles, setSmiles] = useState(SEED_SMILES);
  const [currentSmile, setCurrentSmile] = useState(null);
  const [smileDraft, setSmileDraft] = useState('');
  const [showSmileForm, setShowSmileForm] = useState(false);

  const [futureMsgs, setFutureMsgs] = useState([]);
  const [fTitle, setFTitle] = useState('');
  const [fBody, setFBody] = useState('');
  const [fDate, setFDate] = useState('2027-01-01');
  const [fPrivate, setFPrivate] = useState(false);

  const [hugCount, setHugCount] = useState(0);

  const [promises, setPromises] = useState(SEED_PROMISES);
  const [promiseDraft, setPromiseDraft] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 3500);
  };

  const loadAll = useCallback(async () => {
    try {
      const [ow, sm, fm, pr] = await Promise.all([
        listCollection('open_when', SEED_OPEN_WHEN),
        listCollection('smile_notes', SEED_SMILES),
        listCollection('future_messages', []),
        listCollection('promises', SEED_PROMISES),
      ]);
      setLetters(ow);
      setSmiles(sm);
      // Exclude time capsule entries from the Future Self section
      setFutureMsgs(fm.filter((item) => item.category !== 'time_capsule'));
      setPromises(pr);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load shared letters & surprises.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) loadAll();
  }, [authenticated, loadAll]);

  useVisibilityRefresh(loadAll, authenticated, 30000);

  const handleSaveNewLetter = async (e) => {
    e.preventDefault();
    if (!newLetterTitle.trim() || !newLetterBody.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const item = await addCollectionItem('open_when', {
        title: newLetterTitle.trim(),
        body: newLetterBody.trim(),
        category: '💌',
        added_by: activePerson,
      });
      setLetters((prev) => [item, ...prev]);
      setNewLetterTitle('');
      setNewLetterBody('');
      setShowNewLetter(false);
      flashNotice('New envelope sealed & saved! 💌');
    } catch (err) {
      setError(err?.message || 'Could not save new envelope.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateLetter = async (e) => {
    e.preventDefault();
    if (!editingLetter || saving) return;
    setSaving(true);
    setError('');
    try {
      let saved;
      if (isUuid(editingLetter.id)) {
        saved = await updateCollectionItem('open_when', editingLetter.id, {
          title: editingLetter.title.trim(),
          body: editingLetter.body.trim(),
        });
      } else {
        // Persist edited starter envelope in Supabase using meta.seedKey
        saved = await addCollectionItem('open_when', {
          title: editingLetter.title.trim(),
          body: editingLetter.body.trim(),
          category: editingLetter.category || '💌',
          added_by: activePerson,
          meta: { seedKey: editingLetter.id },
        });
      }
      setLetters((prev) => prev.map((l) => (l.id === editingLetter.id ? saved : l)));
      setOpenLetter(saved);
      setEditingLetter(null);
      flashNotice('Letter updated! 💗');
    } catch (err) {
      setError(err?.message || 'Could not update letter.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLetter = async (letter) => {
    if (!isUuid(letter.id)) return;
    setError('');
    try {
      await deleteCollectionItem('open_when', letter.id);
      setLetters((prev) => prev.filter((l) => l.id !== letter.id));
      setOpenLetter(null);
      flashNotice('Letter removed.');
    } catch (err) {
      setError(err?.message || 'Could not remove letter.');
    }
  };

  const pickSmile = () => {
    if (!smiles.length) return;
    let next = smiles[Math.floor(Math.random() * smiles.length)];
    if (currentSmile && smiles.length > 1 && next.id === currentSmile.id) {
      next = smiles[(smiles.indexOf(next) + 1) % smiles.length];
    }
    setCurrentSmile(next);
  };

  const addSmileNote = async (e) => {
    e.preventDefault();
    if (!smileDraft.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const item = await addCollectionItem('smile_notes', {
        body: smileDraft.trim(),
        added_by: activePerson,
      });
      setSmiles((prev) => [item, ...prev]);
      setSmileDraft('');
      setShowSmileForm(false);
      flashNotice('Smile note added! 😊');
    } catch (err) {
      setError(err?.message || 'Could not save smile note.');
    } finally {
      setSaving(false);
    }
  };

  const addFutureMsg = async (e) => {
    e.preventDefault();
    if (!fTitle.trim() || !fBody.trim() || !fDate || saving) return;
    setSaving(true);
    setError('');
    try {
      const item = await addCollectionItem('future_messages', {
        title: fTitle.trim(),
        body: fBody.trim(),
        target_date: fDate,
        is_private: fPrivate,
        added_by: activePerson,
      });
      setFutureMsgs((prev) => [item, ...prev]);
      setFTitle('');
      setFBody('');
      flashNotice('Future letter sealed! ⏳');
    } catch (err) {
      setError(err?.message || 'Could not seal future letter.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFuture = async (id) => {
    setError('');
    try {
      await deleteCollectionItem('future_messages', id);
      setFutureMsgs((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err?.message || 'Could not delete future letter.');
    }
  };

  const addPromise = async (e) => {
    e.preventDefault();
    if (!promiseDraft.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      const item = await addCollectionItem('promises', {
        body: promiseDraft.trim(),
        added_by: activePerson,
      });
      setPromises((prev) => [item, ...prev]);
      setPromiseDraft('');
      flashNotice('Promise saved for both of us! 💗');
    } catch (err) {
      setError(err?.message || 'Could not save promise.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePromise = async (id) => {
    setError('');
    try {
      await deleteCollectionItem('promises', id);
      setPromises((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err?.message || 'Could not delete promise.');
    }
  };

  const todayISO = new Date().toISOString().slice(0, 10);

  return (
    <section id="open-when" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10 overflow-x-clip">
      <div className="max-w-6xl mx-auto w-full min-w-0 space-y-24">
        {error && (
          <div className="max-w-2xl mx-auto flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-500/25 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
            <span className="flex items-start gap-2 min-w-0 break-words">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </span>
            <button
              type="button"
              onClick={loadAll}
              className="shrink-0 inline-flex items-center gap-1 font-semibold underline cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          </div>
        )}

        {notice && (
          <p className="max-w-2xl mx-auto text-center text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200/60 rounded-2xl px-4 py-2">
            {notice}
          </p>
        )}

        {/* A. Open When Letters */}
        <div>
          <SectionHeader
            kicker="sealed just for you"
            title="Open When Letters 💌"
            subtitle="Pick an envelope whenever you need a little warmth. Both of us can write new letters or edit existing ones."
          />

          <div className="flex justify-center mb-8">
            <button
              type="button"
              onClick={() => setShowNewLetter((s) => !s)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white/85 dark:bg-white/10 border border-pink-200/70 dark:border-pink-400/20 text-xs font-semibold text-[var(--accent-pink)] hover:bg-pink-50 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Write New Envelope
            </button>
          </div>

          {showNewLetter && (
            <form
              onSubmit={handleSaveNewLetter}
              className="scrap-card max-w-lg mx-auto p-5 mb-8 space-y-3"
            >
              <input
                type="text"
                value={newLetterTitle}
                onChange={(e) => setNewLetterTitle(e.target.value)}
                placeholder="Open when..."
                className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <textarea
                rows={3}
                value={newLetterBody}
                onChange={(e) => setNewLetterBody(e.target.value)}
                placeholder="Write your heartfelt note..."
                className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Seal Envelope 💌
              </button>
            </form>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {letters.map((letter) => (
              <motion.button
                key={letter.id}
                type="button"
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setOpenLetter(letter)}
                className="scrap-card p-6 text-center bg-gradient-to-br from-[#FFF9FB] to-[#F5EEFC] dark:from-[#261823] dark:to-[#21192E] border border-pink-200/60 dark:border-pink-400/20 cursor-pointer group min-w-0"
              >
                <div className="mx-auto w-14 h-12 rounded-xl bg-gradient-to-br from-pink-200 to-rose-200 dark:from-pink-500/30 dark:to-purple-500/30 flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform">
                  <Mail className="w-6 h-6 text-rose-700 dark:text-pink-100" />
                </div>
                <p className="text-lg mb-1">{letter.category || '💌'}</p>
                <h3 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] break-words">
                  {letter.title}
                </h3>
                <p className="font-handwriting text-lg text-[var(--accent-pink)] mt-1">
                  Tap to open →
                </p>
              </motion.button>
            ))}
          </div>
        </div>

        {/* B. Reasons to Smile */}
        <div id="smile" className="text-center max-w-2xl mx-auto w-full min-w-0">
          <SectionHeader
            kicker="instant brightness"
            title="Reasons to Smile 😊"
            subtitle="Press the button for a random funny memory, sweet note, compliment, or real WhatsApp moment."
          />
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={pickSmile}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-sm shadow-lg shadow-pink-300/45 hover:scale-105 transition cursor-pointer"
            >
              <Shuffle className="w-4 h-4" /> Give Me A Smile
            </button>
            <button
              type="button"
              onClick={() => setShowSmileForm((s) => !s)}
              className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-full bg-white/85 dark:bg-white/10 border border-pink-200/70 dark:border-pink-400/20 text-xs font-semibold text-[var(--accent-pink)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Smile Note
            </button>
          </div>

          {showSmileForm && (
            <form onSubmit={addSmileNote} className="mt-5 scrap-card p-4 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={smileDraft}
                onChange={(e) => setSmileDraft(e.target.value)}
                placeholder="Add a funny memory or sweet compliment..."
                className="flex-1 min-w-0 px-4 py-2 rounded-full bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-full bg-pink-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
              >
                {saving ? 'Saving...' : 'Add'}
              </button>
            </form>
          )}

          <AnimatePresence mode="wait">
            {currentSmile && (
              <motion.div
                key={currentSmile.id}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                className="mt-6 scrap-card tape-strip p-6 sm:p-7"
              >
                <p className="font-handwriting text-2xl sm:text-3xl text-[var(--text-primary)] leading-relaxed break-words">
                  &ldquo;{currentSmile.body}&rdquo;
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-3">
                  Added by {currentSmile.added_by || 'Thambi Dilli'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* C. A Message for Your Future Self */}
        <div id="future-self">
          <SectionHeader
            kicker="sealed in time"
            title="A Message for Your Future Self"
            subtitle="Write a letter for a future date — it stays locked until that exact day arrives."
          />
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={addFutureMsg} className="lg:col-span-5 scrap-card p-5 sm:p-6 space-y-3 min-w-0">
              <h3 className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
                Write a Future Letter
              </h3>
              <input
                type="text"
                value={fTitle}
                onChange={(e) => setFTitle(e.target.value)}
                placeholder="Letter title"
                className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <input
                type="date"
                value={fDate}
                onChange={(e) => setFDate(e.target.value)}
                className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <textarea
                rows={3}
                value={fBody}
                onChange={(e) => setFBody(e.target.value)}
                placeholder="Dear future us..."
                className="w-full min-w-0 px-4 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
              />
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={fPrivate}
                  onChange={(e) => setFPrivate(e.target.checked)}
                  className="accent-pink-400"
                />
                Mark as private note (for {activePerson})
              </label>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Sealing...' : 'Seal Future Letter ⏳'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3 min-w-0">
              {futureMsgs.length === 0 ? (
                <div className="scrap-card p-8 text-center text-sm text-[var(--text-secondary)]">
                  No future letters sealed yet. Write one to save it for a future day!
                </div>
              ) : (
                futureMsgs.map((fm) => {
                  const unlocked = fm.target_date && fm.target_date <= todayISO;
                  return (
                    <div key={fm.id} className="scrap-card p-5 flex items-start justify-between gap-3 min-w-0">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--accent-pink)]">
                          {unlocked ? <Unlock className="w-3.5 h-3.5 shrink-0" /> : <Lock className="w-3.5 h-3.5 shrink-0" />}
                          <span>Opens on {fm.target_date}</span>
                          {fm.is_private && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200">
                              Private
                            </span>
                          )}
                        </div>
                        <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)] break-words">
                          {fm.title}
                        </h4>
                        <p className="text-sm text-[var(--text-secondary)] break-words">
                          {unlocked ? fm.body : '🔒 This letter is safely locked until its opening date arrives.'}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">Added by {fm.added_by}</p>
                      </div>
                      {isUuid(fm.id) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteFuture(fm.id)}
                          className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                          aria-label="Delete future message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* D. Virtual Hug */}
        <div
          id="virtual-hug"
          className="scrap-card p-6 sm:p-12 text-center bg-gradient-to-br from-pink-50 via-white to-purple-50 dark:from-[#2A1927] dark:via-[#221620] dark:to-[#221933] relative overflow-hidden"
        >
          <SectionHeader
            kicker="whenever you need one"
            title="Virtual Hug 🤗"
            subtitle="One tap, zero distance."
          />
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setHugCount((c) => c + 1)}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-semibold text-base shadow-lg shadow-pink-300/45 cursor-pointer"
          >
            <span>Send a Little Hug</span>
          </motion.button>

          <AnimatePresence>
            {hugCount > 0 && (
              <motion.div
                key={hugCount}
                initial={{ opacity: 0, scale: 0.8, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-7 relative"
              >
                <motion.div
                  animate={{ scale: [1, 1.18, 1] }}
                  transition={{ duration: 0.9, repeat: 2 }}
                  className="text-6xl mb-3"
                >
                  🤗
                </motion.div>
                <p className="font-handwriting text-3xl text-[var(--accent-pink)]">
                  Sending you a little hug from your Thambi! 💗
                </p>
                <div className="pointer-events-none flex justify-center gap-2 mt-3 text-xl">
                  {['💗', '💕', '🤍', '✨', '💖'].map((g, i) => (
                    <motion.span
                      key={i}
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: -12 - i * 4, opacity: [0, 1, 0] }}
                      transition={{ duration: 1.6, delay: i * 0.08 }}
                    >
                      {g}
                    </motion.span>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* E. Our Little Promise */}
        <div id="promises">
          <SectionHeader
            kicker="gentle commitments"
            title="Our Little Promise 💗"
            subtitle="Simple promises we both can keep adding to as the years go by."
          />
          <div className="grid sm:grid-cols-2 gap-4 mb-6">
            {promises.map((pr) => (
              <div key={pr.id} className="scrap-card p-5 flex items-start justify-between gap-3 min-w-0">
                <div className="flex items-start gap-3 min-w-0">
                  <Sparkles className="w-4 h-4 text-pink-400 shrink-0 mt-1" />
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-medium text-[var(--text-primary)] leading-relaxed break-words">
                      {pr.body}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-1">Added by {pr.added_by}</p>
                  </div>
                </div>
                {isUuid(pr.id) && (
                  <button
                    type="button"
                    onClick={() => handleDeletePromise(pr.id)}
                    className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                    aria-label="Delete promise"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={addPromise} className="max-w-xl mx-auto flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={promiseDraft}
              onChange={(e) => setPromiseDraft(e.target.value)}
              placeholder="Add a new promise together..."
              className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-white dark:bg-[#221620] border border-pink-200/70 dark:border-pink-400/20 text-sm text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
            >
              <Heart className="w-3.5 h-3.5 fill-white" /> {saving ? 'Saving...' : 'Add'}
            </button>
          </form>
        </div>
      </div>

      {/* Open When Envelope Modal */}
      <AnimatePresence>
        {openLetter && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setOpenLetter(null);
              setEditingLetter(null);
            }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="scrap-card tape-strip max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 sm:p-9 relative bg-gradient-to-br from-[#FFFDFB] to-[#FFF2F7] dark:from-[#261823] dark:to-[#21172A]"
            >
              <button
                type="button"
                onClick={() => {
                  setOpenLetter(null);
                  setEditingLetter(null);
                }}
                aria-label="Close letter"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-pink-100 dark:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {editingLetter ? (
                <form onSubmit={handleUpdateLetter} className="space-y-3 pt-4">
                  <input
                    type="text"
                    value={editingLetter.title}
                    onChange={(e) => setEditingLetter({ ...editingLetter, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#221620] border border-pink-300 text-sm font-semibold text-[var(--text-primary)]"
                  />
                  <textarea
                    rows={5}
                    value={editingLetter.body}
                    onChange={(e) => setEditingLetter({ ...editingLetter, body: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#221620] border border-pink-300 text-sm text-[var(--text-primary)]"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingLetter(null)} className="px-3 py-1.5 text-xs text-[var(--text-muted)] cursor-pointer">
                      Cancel
                    </button>
                    <button type="submit" disabled={saving} className="px-4 py-1.5 rounded-full bg-pink-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60">
                      {saving ? 'Saving...' : 'Save Letter'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p className="text-3xl mb-2">{openLetter.category || '💌'}</p>
                  <h3 className="font-serif-display text-2xl font-bold text-[var(--text-primary)] mb-4 break-words">
                    {openLetter.title}
                  </h3>
                  <p className="font-handwriting text-2xl sm:text-[1.7rem] text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap break-words">
                    {openLetter.body}
                  </p>
                  <div className="mt-6 pt-4 border-t border-pink-200/50 dark:border-pink-400/15 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                    <span>Written by {openLetter.added_by || 'Thambi Dilli'}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingLetter({ ...openLetter })}
                        className="inline-flex items-center gap-1 text-[var(--accent-pink)] font-medium cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      {isUuid(openLetter.id) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteLetter(openLetter)}
                          className="inline-flex items-center gap-1 text-rose-500 font-medium cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
