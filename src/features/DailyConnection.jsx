import { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, Shuffle, Plus, AlertCircle, Loader2, RefreshCw, Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listCollection,
  addCollectionItem,
  updateCollectionItem,
  formatDisplayTimestamp,
} from '../lib/sharedStore';

const QUESTION_BANK = [
  'What made you smile today?',
  'How was your day?',
  'What is one thing you want to tell me?',
  'Which memory made you happy recently?',
  'What song matches your mood today?',
  'One small thing you are grateful for today?',
  'What are you looking forward to this week?',
  'If we could teleport anywhere right now, where?',
];

export default function DailyConnection() {
  const { activePerson, authenticated } = useAuth();
  const todayISO = new Date().toISOString().slice(0, 10);
  const defaultIdx =
    Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % QUESTION_BANK.length;

  const [entries, setEntries] = useState([]);
  const [question, setQuestion] = useState(QUESTION_BANK[defaultIdx]);
  const [customQ, setCustomQ] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingMine, setEditingMine] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await listCollection('daily_connection', []);
      setEntries(rows);
      // If a question was already chosen for today by either person, align to it
      const todayRow = rows.find((r) => r.target_date === todayISO && r.title);
      if (todayRow) setQuestion(todayRow.title);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load Daily Connection answers.');
    } finally {
      setLoading(false);
    }
  }, [todayISO]);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  useVisibilityRefresh(load, authenticated, 30000);

  const todayRows = entries.filter((e) => e.target_date === todayISO);
  const myEntry = todayRows.find((e) => e.added_by === activePerson && e.title === question);
  const otherPerson = activePerson === 'Jaanu Akka' ? 'Thambi Dilli' : 'Jaanu Akka';
  const otherEntry = todayRows.find((e) => e.added_by === otherPerson && e.title === question);
  const bothAnswered = Boolean(myEntry && otherEntry);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!answer.trim() || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (myEntry) {
        const updated = await updateCollectionItem('daily_connection', myEntry.id, {
          body: answer.trim(),
        });
        setEntries((prev) => prev.map((r) => (r.id === myEntry.id ? updated : r)));
        setEditingMine(false);
        setNotice('Answer updated! 💗');
      } else {
        const created = await addCollectionItem('daily_connection', {
          title: question,
          body: answer.trim(),
          target_date: todayISO,
          added_by: activePerson,
        });
        setEntries((prev) => [created, ...prev]);
        setAnswer('');
        setNotice('Answer saved! 💗');
      }
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err?.message || 'Could not save your answer.');
    } finally {
      setSaving(false);
    }
  };

  const pickRandomQuestion = () => {
    const idx = Math.floor(Math.random() * QUESTION_BANK.length);
    setQuestion(QUESTION_BANK[idx]);
    setEditingMine(false);
  };

  const applyCustomQuestion = () => {
    if (!customQ.trim()) return;
    setQuestion(customQ.trim());
    setCustomQ('');
    setEditingMine(false);
  };

  const historyByDate = entries
    .filter((e) => e.target_date !== todayISO)
    .reduce((acc, row) => {
      const k = row.target_date || 'Undated';
      acc[k] = [...(acc[k] || []), row];
      return acc;
    }, {});

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start justify-between gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          <span className="flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 font-semibold underline cursor-pointer shrink-0">
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}
      {notice && (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35 rounded-2xl px-4 py-2">
          {notice}
        </p>
      )}

      {/* Today's Question Card */}
      <div className="scrap-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--accent-pink)]">
            Today · {todayISO}
          </span>
          <button
            type="button"
            onClick={pickRandomQuestion}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-lavender)] hover:underline cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" /> Random question
          </button>
        </div>

        <h4 className="font-serif-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
          &ldquo;{question}&rdquo;
        </h4>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={customQ}
            onChange={(e) => setCustomQ(e.target.value)}
            placeholder="Or type a custom question for today..."
            className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-[var(--bg-soft)] border border-pink-200/70 text-xs text-[var(--text-primary)]"
          />
          <button
            type="button"
            onClick={applyCustomQuestion}
            className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full bg-white dark:bg-white/10 border border-pink-200/70 text-xs font-semibold text-[var(--accent-pink)] cursor-pointer shrink-0"
          >
            <Plus className="w-3 h-3" /> Use Question
          </button>
        </div>

        {bothAnswered && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Both Jaanu Akka and Thambi Dilli answered today! 💗
          </div>
        )}

        {/* My Answer Form (or Edit) */}
        {!myEntry || editingMine ? (
          <form onSubmit={handleSubmit} className="space-y-3 pt-2">
            <textarea
              rows={2}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={`Write your answer as ${activePerson}...`}
              className="w-full min-w-0 px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm text-[var(--text-primary)]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {myEntry ? 'Save Edit' : 'Submit Answer'}
              </button>
              {editingMine && (
                <button type="button" onClick={() => setEditingMine(false)} className="text-xs text-[var(--text-muted)] cursor-pointer">
                  Cancel
                </button>
              )}
            </div>
          </form>
        ) : null}

        {/* Shared Answers Side-by-Side */}
        {!loading && (myEntry || otherEntry) && (
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            {[
              { label: 'Jaanu Akka 💗', row: todayRows.find((e) => e.added_by === 'Jaanu Akka' && e.title === question) },
              { label: 'Thambi Dilli 🤍', row: todayRows.find((e) => e.added_by === 'Thambi Dilli' && e.title === question) },
            ].map((slot) => (
              <div
                key={slot.label}
                className="rounded-2xl bg-[var(--bg-canvas)] border border-pink-200/50 dark:border-pink-400/15 p-4"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-[var(--accent-pink)]">{slot.label}</span>
                  {slot.row && slot.row.added_by === activePerson && !editingMine && (
                    <button
                      type="button"
                      onClick={() => {
                        setAnswer(slot.row.body);
                        setEditingMine(true);
                      }}
                      className="text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-pink)] inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                  )}
                </div>
                <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap break-words">
                  {slot.row ? slot.row.body : 'Waiting for their answer...'}
                </p>
                {slot.row?.created_at && (
                  <p className="text-[10px] text-[var(--text-muted)] mt-1.5">
                    {formatDisplayTimestamp(slot.row.created_at)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* History */}
      <div className="space-y-3">
        <h4 className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
          Previous Days
        </h4>
        {loading ? (
          <p className="text-xs text-[var(--text-muted)]">Loading history...</p>
        ) : Object.keys(historyByDate).length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            Past daily connection answers will collect here automatically.
          </p>
        ) : (
          Object.entries(historyByDate)
            .sort(([a], [b]) => b.localeCompare(a))
            .slice(0, 14)
            .map(([date, rows]) => (
              <div key={date} className="scrap-card p-4 space-y-2">
                <p className="text-xs font-semibold text-[var(--accent-pink)]">{date}</p>
                {rows.map((r) => (
                  <div key={r.id} className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)]">{r.added_by}:</span>{' '}
                    {r.body} <span className="text-[11px] text-[var(--text-muted)]">({r.title})</span>
                  </div>
                ))}
              </div>
            ))
        )}
      </div>
    </div>
  );
}
