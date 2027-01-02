import { useState, useEffect, useCallback } from 'react';
import { Shuffle, Heart, MoonStar, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMusic } from '../context/MusicContext';
import { listCollection, addCollectionItem } from '../lib/sharedStore';

const MOVIES = ['Comfort Tamil Rom-Com', 'Feel-Good Animated Movie', 'Cozy Thriller Night', 'Classic Nostalgia Rewatch'];
const TOPICS = [
  'Our funniest memory from college so far',
  'One dream you want to achieve in the next year',
  'A song that instantly brings back memories',
  'If we had a whole free Sunday, what would we do?',
];
const FOODS = ['Hot Maggi + Tea', 'Pizza & Fries', 'Biryani Night', 'Ice Cream & Snacks'];

export default function VirtualDateNight() {
  const { activePerson, authenticated } = useAuth();
  const { playlist } = useMusic();

  const [movie, setMovie] = useState(MOVIES[0]);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [food, setFood] = useState(FOODS[0]);
  const [song, setSong] = useState(playlist[0]?.title || 'Our Little Song 💗');
  const [saved, setSaved] = useState([]);
  const [customIdea, setCustomIdea] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const rows = await listCollection('date_night', []);
      setSaved(rows);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load date-night memories.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  const spinAll = () => {
    setMovie(MOVIES[Math.floor(Math.random() * MOVIES.length)]);
    setTopic(TOPICS[Math.floor(Math.random() * TOPICS.length)]);
    setFood(FOODS[Math.floor(Math.random() * FOODS.length)]);
    if (playlist.length > 0) {
      setSong(playlist[Math.floor(Math.random() * playlist.length)].title);
    }
  };

  const saveMemory = async () => {
    setError('');
    try {
      const created = await addCollectionItem('date_night', {
        title: `Virtual Date Night · ${new Date().toISOString().slice(0, 10)}`,
        body: `Movie: ${movie}\nFood: ${food}\nSong: ${song}\nTopic: ${topic}${customIdea ? `\nExtra: ${customIdea}` : ''}`,
        category: 'Completed',
        added_by: activePerson,
      });
      setSaved((prev) => [created, ...prev]);
      setCustomIdea('');
      setNotice('Date night saved as a shared memory! 🌙');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err?.message || 'Could not save date night.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}
      {notice && (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 rounded-2xl px-4 py-2">
          {notice}
        </p>
      )}

      <div className="scrap-card p-6 text-center bg-gradient-to-br from-[#23152A] via-[#341E35] to-[#1E1428] text-white space-y-4">
        <MoonStar className="w-8 h-8 text-pink-300 mx-auto" />
        <h4 className="font-serif-display text-2xl font-bold">Cozy Night Plan</h4>
        <div className="grid sm:grid-cols-2 gap-3 text-left">
          {[
            { label: '🎬 Movie Pick', val: movie },
            { label: '🍕 Food Pick', val: food },
            { label: '🎶 Song from Playlist', val: song },
            { label: '💬 Topic to Talk About', val: topic },
          ].map((x) => (
            <div key={x.label} className="rounded-2xl bg-white/10 p-3.5 border border-white/10">
              <p className="text-[11px] text-pink-200 font-semibold">{x.label}</p>
              <p className="text-sm font-medium mt-0.5">{x.val}</p>
            </div>
          ))}
        </div>

        <input
          type="text"
          value={customIdea}
          onChange={(e) => setCustomIdea(e.target.value)}
          placeholder="Add your own custom activity idea..."
          className="w-full px-4 py-2 rounded-full bg-white/15 border border-white/20 text-xs text-white placeholder:text-white/60"
        />

        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={spinAll}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white/15 border border-white/25 text-white text-xs font-semibold cursor-pointer hover:bg-white/25"
          >
            <Shuffle className="w-3.5 h-3.5" /> Shuffle Plan
          </button>
          <button
            type="button"
            onClick={saveMemory}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 fill-white" /> Save This Night
          </button>
        </div>
      </div>

      {saved.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
            Saved Date Nights
          </h4>
          {saved.map((s) => (
            <div key={s.id} className="scrap-card p-4">
              <p className="text-xs font-semibold text-[var(--accent-pink)]">{s.title} · {s.added_by}</p>
              <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap mt-1">{s.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
