import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalIcon, MessageCircleHeart, Plus, Trash2 } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import ExactChatModal from '../components/ExactChatModal';
import { useAuth } from '../context/AuthContext';
import { listCollection, addCollectionItem, deleteCollectionItem } from '../lib/sharedStore';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function MemoryCalendarSection() {
  const { activePerson } = useAuth();
  const [datesIndex, setDatesIndex] = useState({});
  const [events, setEvents] = useState([]);
  const [viewYear, setViewYear] = useState(2025);
  const [viewMonth, setViewMonth] = useState(9); // October 2025 (0-indexed)
  const [selectedISO, setSelectedISO] = useState('2025-10-06');
  const [chatModal, setChatModal] = useState(null);
  const [eventTitle, setEventTitle] = useState('');

  useEffect(() => {
    fetch('/data/datesIndex.json')
      .then((r) => r.json())
      .then((d) => setDatesIndex(d))
      .catch(() => {});
    listCollection('calendar_events', []).then(setEvents).catch(() => {});
  }, []);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (!ev.target_date) continue;
      map[ev.target_date] = [...(map[ev.target_date] || []), ev];
    }
    return map;
  }, [events]);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const shiftMonth = (delta) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const selectedChat = datesIndex[selectedISO];
  const selectedEvents = eventsByDate[selectedISO] || [];

  const handleAddEvent = async (e) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    const item = await addCollectionItem('calendar_events', {
      title: eventTitle.trim(),
      target_date: selectedISO,
      added_by: activePerson,
    });
    setEvents((prev) => [item, ...prev]);
    setEventTitle('');
  };

  return (
    <section id="calendar" className="py-20 sm:py-24 px-4 sm:px-6 relative z-10">
      <div className="max-w-6xl mx-auto">
        <SectionHeader
          kicker="every day has a story"
          title="Memory Calendar 📅"
          subtitle="Browse all 440 real WhatsApp chat dates, see exact message counts, add birthdays or special occasions, and open any day's full original conversation."
        />

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Calendar grid */}
          <div className="lg:col-span-7 scrap-card p-5 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="w-9 h-9 rounded-full bg-[var(--bg-soft)] flex items-center justify-center cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3 className="font-serif-display text-xl font-bold text-[var(--text-primary)]">
                {MONTHS[viewMonth]} {viewYear}
              </h3>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="w-9 h-9 rounded-full bg-[var(--bg-soft)] flex items-center justify-center cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--text-muted)] mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const info = datesIndex[iso];
                const hasEvent = Boolean(eventsByDate[iso]?.length);
                const isSelected = selectedISO === iso;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedISO(iso)}
                    className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-medium transition relative cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-br from-pink-400 to-purple-400 text-white shadow-md'
                        : info
                        ? 'bg-pink-50 dark:bg-pink-500/15 text-[var(--text-primary)] hover:bg-pink-100'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-pink-50/50'
                    }`}
                  >
                    <span>{day}</span>
                    {info && (
                      <span
                        className={`text-[9px] leading-none mt-0.5 ${
                          isSelected ? 'text-white/90' : 'text-[var(--accent-pink)]'
                        }`}
                      >
                        {info.count}
                      </span>
                    )}
                    {hasEvent && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-purple-500" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap justify-between gap-2 text-[11px] text-[var(--text-muted)]">
              <span>Shaded dates = real WhatsApp messages (number = msg count)</span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-purple-500" /> Special occasion added
              </span>
            </div>
          </div>

          {/* Selected Date Details */}
          <div className="lg:col-span-5 scrap-card p-6 space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-pink)] mb-1">
                <CalIcon className="w-3.5 h-3.5" />
                Selected Date
              </span>
              <h3 className="font-serif-display text-2xl font-bold text-[var(--text-primary)]">
                {selectedChat?.displayDate || selectedISO}
              </h3>
            </div>

            {selectedChat ? (
              <div className="rounded-2xl bg-[var(--bg-soft)] p-4 space-y-3 border border-pink-200/50 dark:border-pink-400/15">
                <p className="text-sm text-[var(--text-primary)]">
                  <strong>{selectedChat.count}</strong> original WhatsApp messages recorded on this day.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setChatModal({
                      isoDate: selectedISO,
                      title: `Chat from ${selectedChat.displayDate}`,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer hover:scale-[1.02] transition"
                >
                  <MessageCircleHeart className="w-4 h-4" />
                  <span>Open Exact WhatsApp Chat</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-[var(--bg-canvas)] p-4 text-xs text-[var(--text-muted)]">
                No exported WhatsApp conversation exists for this date.
              </div>
            )}

            {/* Special occasions for selected date */}
            <div className="space-y-2.5 pt-2 border-t border-pink-200/40 dark:border-pink-400/15">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-lavender)]">
                Occasions &amp; Notes
              </h4>
              {selectedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl bg-[var(--bg-lavender)] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{ev.title}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">Added by {ev.added_by}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCollectionItem('calendar_events', ev.id);
                      setEvents((prev) => prev.filter((x) => x.id !== ev.id));
                    }}
                    className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                    aria-label="Delete occasion"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              <form onSubmit={handleAddEvent} className="flex gap-2">
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Add birthday or occasion..."
                  className="flex-1 px-3.5 py-2 rounded-full bg-[var(--bg-soft)] border border-pink-200/70 text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-full bg-pink-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <ExactChatModal
        isoDate={chatModal?.isoDate}
        title={chatModal?.title}
        onClose={() => setChatModal(null)}
      />
    </section>
  );
}
