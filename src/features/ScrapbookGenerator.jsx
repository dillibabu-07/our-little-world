import { useState, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import { Download, Save, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listMemories, listCollection, addCollectionItem } from '../lib/sharedStore';

const THEMES = [
  { id: 'pink', label: 'Pastel Pink', bg: [255, 244, 247], accent: [217, 107, 150] },
  { id: 'cream', label: 'Warm Cream', bg: [255, 248, 240], accent: [180, 120, 80] },
  { id: 'lavender', label: 'Soft Lavender', bg: [244, 239, 251], accent: [142, 112, 199] },
];

export default function ScrapbookGenerator() {
  const { activePerson, authenticated } = useAuth();
  const [coverTitle, setCoverTitle] = useState('Our Little World Scrapbook');
  const [themeId, setThemeId] = useState('pink');
  const [memories, setMemories] = useState([]);
  const [wallNotes, setWallNotes] = useState([]);
  const [selectedIds, setSelectedIds] = useState({});
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [m, w] = await Promise.all([
        listMemories().catch(() => []),
        listCollection('message_wall', []).catch(() => []),
      ]);
      setMemories(m);
      setWallNotes(w);
    } catch (err) {
      setError(err?.message || 'Could not load scrapbook items.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  const allItems = [
    ...memories.map((m) => ({ id: `m-${m.id}`, kind: 'Memory', title: m.title, body: m.note, date: m.memory_date, by: m.added_by })),
    ...wallNotes.map((w) => ({ id: `w-${w.id}`, kind: 'Wall Note', title: w.category, body: w.body, date: w.created_at?.slice(0, 10), by: w.added_by })),
  ];

  const toggleItem = (id) =>
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const chosenItems = allItems.filter((it) => selectedIds[it.id]);
  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];

  const saveProject = async () => {
    setSaving(true);
    setError('');
    try {
      await addCollectionItem('scrapbook_projects', {
        title: coverTitle.trim() || 'Our Scrapbook',
        category: themeId,
        body: `${chosenItems.length} selected items`,
        added_by: activePerson,
        meta: { selectedIds: Object.keys(selectedIds).filter((k) => selectedIds[k]) },
      });
      setNotice('Scrapbook project saved for later editing! 💌');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err?.message || 'Could not save scrapbook project.');
    } finally {
      setSaving(false);
    }
  };

  const downloadPdf = () => {
    setGenerating(true);
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const w = doc.internal.pageSize.getWidth();
      const h = doc.internal.pageSize.getHeight();
      let page = 1;

      const paintPage = () => {
        doc.setFillColor(...theme.bg);
        doc.rect(0, 0, w, h, 'F');
      };
      const footer = () => {
        doc.setFontSize(9);
        doc.setTextColor(140, 110, 125);
        doc.text(`${coverTitle} · Page ${page}`, w / 2, h - 26, { align: 'center' });
      };

      paintPage();
      doc.setFontSize(30);
      doc.setTextColor(...theme.accent);
      doc.text(coverTitle, w / 2, 270, { align: 'center' });
      doc.setFontSize(13);
      doc.setTextColor(90, 65, 80);
      doc.text('Jaanu Akka & Thambi Dilli', w / 2, 310, { align: 'center' });
      footer();

      doc.addPage();
      page += 1;
      paintPage();
      let y = 72;
      (chosenItems.length ? chosenItems : allItems.slice(0, 10)).forEach((item) => {
        if (y > h - 100) {
          footer();
          doc.addPage();
          page += 1;
          paintPage();
          y = 68;
        }
        doc.setFontSize(10);
        doc.setTextColor(...theme.accent);
        doc.text(`${item.kind} · ${item.date || ''} · ${item.by || ''}`, 50, y);
        y += 16;
        doc.setFontSize(13);
        doc.setTextColor(54, 32, 44);
        doc.text(doc.splitTextToSize(item.title || '', w - 100), 50, y);
        y += 18;
        doc.setFontSize(11);
        doc.setTextColor(95, 70, 82);
        const lines = doc.splitTextToSize(item.body || '', w - 100);
        doc.text(lines, 50, y);
        y += lines.length * 14 + 22;
      });
      footer();

      doc.save(`${coverTitle.replace(/[^a-zA-Z0-9_-]/g, '_') || 'scrapbook'}.pdf`);
    } catch (err) {
      setError(err?.message || 'PDF export failed.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}
      {notice && (
        <p className="text-xs font-medium text-emerald-700 bg-emerald-50 rounded-2xl px-4 py-2">{notice}</p>
      )}

      <div className="scrap-card p-5 space-y-4">
        <input
          type="text"
          value={coverTitle}
          onChange={(e) => setCoverTitle(e.target.value)}
          placeholder="Scrapbook cover title..."
          className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm font-semibold"
        />
        <div className="flex flex-wrap gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeId(t.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                themeId === t.id ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white border-transparent' : 'bg-white dark:bg-white/10 border-pink-200/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
        {allItems.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] text-center py-6">
            Add memories or Pin to Wall notes to include them in your custom scrapbook!
          </p>
        ) : (
          allItems.map((it) => (
            <label key={it.id} className="scrap-card px-4 py-3 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(selectedIds[it.id])}
                onChange={() => toggleItem(it.id)}
                className="mt-1 accent-pink-400"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--accent-pink)]">{it.kind} · {it.title}</p>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{it.body}</p>
              </div>
            </label>
          ))
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={saveProject}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white dark:bg-white/10 border border-pink-200/70 text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Project
        </button>
        <button
          type="button"
          onClick={downloadPdf}
          disabled={generating}
          className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          Download PDF ({chosenItems.length || 'All'})
        </button>
      </div>
    </div>
  );
}
