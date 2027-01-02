import { useState, useEffect, useCallback } from 'react';
import { Trophy, RotateCcw, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listCollection, addCollectionItem } from '../lib/sharedStore';
import timeline from '../data/timeline.json';

const GAMES = [
  { id: 'guess', label: 'Guess the Memory' },
  { id: 'know', label: 'Who Knows Whom' },
  { id: 'emoji', label: 'Emoji Conversation' },
  { id: 'sentence', label: 'Complete Sentence' },
  { id: 'thisthat', label: 'This or That' },
];

const EMOJI_CHALLENGES = [
  { seq: '🌧️ 🚌 😂', answer: 'Our very first rainy bus ride chat (Oct 6, 2025)!' },
  { seq: '✨ 🌅 🫶🏻', answer: 'The 6:03 AM New Year wish on Jan 1, 2026!' },
  { seq: '🪔 ❤️ 🤧', answer: 'Our heartfelt Deepavali exchange (Nov 8, 2026)!' },
  { seq: '🤣 🍚 🌙', answer: 'Daily jokes, Saptiya da check-ins, and Gn texts!' },
];

const SENTENCES = [
  'The funniest chat we ever had was...',
  'Whenever I feel low, talking to you makes me feel...',
  'One thing I never want to change about us is...',
];

const THIS_OR_THAT = [
  ['Late-night chats', 'Morning check-ins'],
  ['Voice notes', 'Long text paragraphs'],
  ['Movies at home', 'Outside dinner'],
  ['Funny memes', 'Deep talks'],
];

const KNOW_QUESTIONS = [
  'What is their favourite comfort food?',
  'Which song instantly reminds them of a happy day?',
  'Are they a night owl or an early bird?',
];

export default function LittleArcade() {
  const { activePerson, authenticated } = useAuth();
  const [game, setGame] = useState('guess');
  const [scores, setScores] = useState([]);
  const [error, setError] = useState('');

  // Guess the memory
  const [guessIdx, setGuessIdx] = useState(0);
  const [guessReveal, setGuessReveal] = useState(false);

  // Emoji
  const [emojiIdx, setEmojiIdx] = useState(0);
  const [emojiReveal, setEmojiReveal] = useState(false);

  // Sentence & Know
  const [textAns, setTextAns] = useState('');
  const [knowAns, setKnowAns] = useState('');
  const [knowIdx, setKnowIdx] = useState(0);
  const [sentIdx, setSentIdx] = useState(0);

  // This or That
  const [totIdx, setTotIdx] = useState(0);
  const [totChoice, setTotChoice] = useState('');

  const loadScores = useCallback(async () => {
    try {
      const rows = await listCollection('arcade_scores', []);
      setScores(rows);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load arcade history.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) loadScores();
  }, [authenticated, loadScores]);

  const recordScore = async (gameName, points, note) => {
    try {
      const created = await addCollectionItem('arcade_scores', {
        title: gameName,
        category: gameName,
        body: note,
        added_by: activePerson,
        meta: { points },
      });
      setScores((prev) => [created, ...prev]);
    } catch (err) {
      setError(err?.message || 'Could not save score.');
    }
  };

  const leaderboard = ['Jaanu Akka', 'Thambi Dilli'].map((p) => ({
    person: p,
    total: scores
      .filter((s) => s.added_by === p)
      .reduce((sum, s) => sum + Number(s.meta?.points || 1), 0),
  }));

  const currentTimeline = timeline[guessIdx % timeline.length];
  const currentEmoji = EMOJI_CHALLENGES[emojiIdx % EMOJI_CHALLENGES.length];
  const currentTot = THIS_OR_THAT[totIdx % THIS_OR_THAT.length];

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {/* Leaderboard */}
      <div className="grid grid-cols-2 gap-3">
        {leaderboard.map((l) => (
          <div key={l.person} className="scrap-card p-3.5 text-center">
            <Trophy className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <p className="text-xs font-semibold text-[var(--text-primary)]">{l.person}</p>
            <p className="font-serif-display text-xl font-bold text-[var(--accent-pink)]">{l.total} pts</p>
          </div>
        ))}
      </div>

      {/* Game Tabs */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              setGame(g.id);
              setGuessReveal(false);
              setEmojiReveal(false);
              setTotChoice('');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              game === g.id
                ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent'
                : 'bg-white/80 dark:bg-white/10 border-pink-200/60 text-[var(--text-secondary)]'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className="scrap-card p-6 space-y-4 text-center">
        {game === 'guess' && (
          <>
            <p className="text-xs font-semibold text-[var(--accent-pink)]">Guess the Date &amp; Moment</p>
            <p className="text-sm sm:text-base text-[var(--text-primary)] italic">
              &ldquo;{currentTimeline.quote}&rdquo;
            </p>
            {guessReveal ? (
              <div className="rounded-2xl bg-[var(--bg-soft)] p-4 space-y-2">
                <p className="font-semibold text-sm text-[var(--text-primary)]">{currentTimeline.title}</p>
                <p className="text-xs text-[var(--accent-pink)]">{currentTimeline.date}</p>
                <button
                  type="button"
                  onClick={() => {
                    recordScore('Guess the Memory', 1, `Played: ${currentTimeline.title}`);
                    setGuessIdx((i) => i + 1);
                    setGuessReveal(false);
                  }}
                  className="px-4 py-1.5 rounded-full bg-pink-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Next (+1 pt)
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setGuessReveal(true)}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer"
              >
                Reveal Answer
              </button>
            )}
          </>
        )}

        {game === 'know' && (
          <>
            <p className="text-xs font-semibold text-[var(--accent-pink)]">Who Knows Whom Better?</p>
            <h4 className="font-serif-display text-xl text-[var(--text-primary)]">
              {KNOW_QUESTIONS[knowIdx % KNOW_QUESTIONS.length]}
            </h4>
            <input
              type="text"
              value={knowAns}
              onChange={(e) => setKnowAns(e.target.value)}
              placeholder={`Your answer as ${activePerson}...`}
              className="w-full max-w-md mx-auto px-4 py-2 rounded-full bg-[var(--bg-soft)] text-sm"
            />
            <div>
              <button
                type="button"
                onClick={() => {
                  if (!knowAns.trim()) return;
                  recordScore('Who Knows Whom', 1, `${KNOW_QUESTIONS[knowIdx % KNOW_QUESTIONS.length]} → ${knowAns.trim()}`);
                  setKnowAns('');
                  setKnowIdx((i) => i + 1);
                }}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer"
              >
                Save Answer (+1 pt)
              </button>
            </div>
          </>
        )}

        {game === 'emoji' && (
          <>
            <p className="text-xs font-semibold text-[var(--accent-pink)]">Guess the Memory from Emojis</p>
            <p className="text-5xl py-3">{currentEmoji.seq}</p>
            {emojiReveal ? (
              <div className="rounded-2xl bg-[var(--bg-soft)] p-4 space-y-2">
                <p className="text-sm font-medium text-[var(--text-primary)]">{currentEmoji.answer}</p>
                <button
                  type="button"
                  onClick={() => {
                    recordScore('Emoji Conversation', 1, `${currentEmoji.seq} = ${currentEmoji.answer}`);
                    setEmojiIdx((i) => i + 1);
                    setEmojiReveal(false);
                  }}
                  className="px-4 py-1.5 rounded-full bg-pink-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Next (+1 pt)
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEmojiReveal(true)}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer"
              >
                Reveal Meaning
              </button>
            )}
          </>
        )}

        {game === 'sentence' && (
          <>
            <p className="text-xs font-semibold text-[var(--accent-pink)]">Complete the Sentence</p>
            <h4 className="font-serif-display text-xl text-[var(--text-primary)]">
              &ldquo;{SENTENCES[sentIdx % SENTENCES.length]}&rdquo;
            </h4>
            <input
              type="text"
              value={textAns}
              onChange={(e) => setTextAns(e.target.value)}
              placeholder="Finish the sentence..."
              className="w-full max-w-md mx-auto px-4 py-2 rounded-full bg-[var(--bg-soft)] text-sm"
            />
            <div>
              <button
                type="button"
                onClick={() => {
                  if (!textAns.trim()) return;
                  recordScore('Complete Sentence', 1, `${SENTENCES[sentIdx % SENTENCES.length]} ${textAns.trim()}`);
                  setTextAns('');
                  setSentIdx((i) => i + 1);
                }}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer"
              >
                Share Answer (+1 pt)
              </button>
            </div>
          </>
        )}

        {game === 'thisthat' && (
          <>
            <p className="text-xs font-semibold text-[var(--accent-pink)]">This or That</p>
            <div className="grid sm:grid-cols-2 gap-3 max-w-md mx-auto">
              {currentTot.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => {
                    setTotChoice(choice);
                    recordScore('This or That', 1, `Picked: ${choice}`);
                  }}
                  className={`p-4 rounded-2xl border text-sm font-semibold cursor-pointer transition ${
                    totChoice === choice
                      ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent'
                      : 'bg-[var(--bg-soft)] border-pink-200/70'
                  }`}
                >
                  {choice}
                </button>
              ))}
            </div>
            {totChoice && (
              <button
                type="button"
                onClick={() => {
                  setTotChoice('');
                  setTotIdx((i) => i + 1);
                }}
                className="text-xs font-semibold text-[var(--accent-lavender)] underline cursor-pointer"
              >
                Next pair →
              </button>
            )}
          </>
        )}
      </div>

      {/* Recent Game History */}
      {scores.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-serif-display text-base font-semibold text-[var(--text-primary)]">
            Recent Arcade Answers
          </h4>
          {scores.slice(0, 8).map((s) => (
            <div key={s.id} className="scrap-card px-4 py-2.5 text-xs flex justify-between gap-2">
              <span className="text-[var(--text-primary)] break-words">
                <strong>{s.added_by}</strong> ({s.category}): {s.body}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
