import { useState, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import { Download, Printer, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listMemories, listCollection, listPhotos } from '../lib/sharedStore';
import stats from '../data/chatStats.json';

export default function OurYearbook() {
  const { authenticated } = useAuth();
  const [year, setYear] = useState('2026');
  const [memories, setMemories] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [jar, setJar] = useState([]);
  const [bucket, setBucket] = useState([]);
  const [daily, setDaily] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, p, j, b, d] = await Promise.all([
        listMemories().catch(() => []),
        listPhotos().catch(() => []),
        listCollection('appreciation_jar', []).catch(() => []),
        listCollection('bucket_list', []).catch(() => []),
        listCollection('daily_connection', []).catch(() => []),
      ]);
      setMemories(m);
      setPhotos(p);
      setJar(j);
      setBucket(b);
      setDaily(d);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load yearbook entries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  const yearStats = stats.monthly.filter((m) => String(m.year) === year);
  const yearMemories = memories.filter((m) => (m.memory_date || m.created_at || '').startsWith(year));
  const yearPhotos = photos.filter((p) => (p.memory_date || p.created_at || '').startsWith(year));
  const completedBucket = bucket.filter((b) => b.meta?.completed);

  const exportPdf = () => {
    setGenerating(true);
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const w = doc.internal.pageSize.getWidth();
      const h = doc.internal.pageSize.getHeight();
      let page = 1;

      const addFooter = () => {
        doc.setFontSize(9);
        doc.setTextColor(152, 122, 138);
        doc.text(`Our Little World Yearbook (${year}) · Page ${page}`, w / 2, h - 28, { align: 'center' });
      };

      // Cover page
      doc.setFillColor(255, 244, 247);
      doc.rect(0, 0, w, h, 'F');
      doc.setTextColor(54, 32, 44);
      doc.setFontSize(34);
      doc.text('Our Little World', w / 2, 260, { align: 'center' });
      doc.setFontSize(22);
      doc.setTextColor(217, 107, 150);
      doc.text(`${year} Yearbook`, w / 2, 305, { align: 'center' });
      doc.setFontSize(13);
      doc.setTextColor(110, 80, 96);
      doc.text('Jaanu Akka & Thambi Dilli', w / 2, 345, { align: 'center' });
      addFooter();

      // Table of Contents
      doc.addPage();
      page += 1;
      doc.setTextColor(54, 32, 44);
      doc.setFontSize(22);
      doc.text('Table of Contents', 50, 72);
      doc.setFontSize(12);
      doc.setTextColor(110, 80, 96);
      ['1. Monthly Chat Statistics', '2. Shared Memories', '3. Appreciation Notes & Daily Highlights', '4. Bucket-List Achievements'].forEach((line, i) => {
        doc.text(line, 60, 112 + i * 24);
      });
      addFooter();

      // Monthly stats page
      doc.addPage();
      page += 1;
      doc.setFontSize(20);
      doc.setTextColor(217, 107, 150);
      doc.text(`Monthly Statistics — ${year}`, 50, 68);
      doc.setFontSize(11);
      doc.setTextColor(54, 32, 44);
      yearStats.forEach((m, i) => {
        doc.text(`${m.month}: ${m.total.toLocaleString()} messages (Jaanu: ${m.jaanu.toLocaleString()}, Dilli: ${m.dilli.toLocaleString()})`, 55, 108 + i * 24);
      });
      addFooter();

      // Memories + notes page
      doc.addPage();
      page += 1;
      let y = 72;
      const writeLine = (txt, size = 11, color = [54, 32, 44]) => {
        doc.setFontSize(size);
        doc.setTextColor(...color);
        const wrapped = doc.splitTextToSize(txt, w - 100);
        for (const l of wrapped) {
          if (y > h - 60) {
            addFooter();
            doc.addPage();
            page += 1;
            y = 64;
          }
          doc.text(l, 50, y);
          y += size + 6;
        }
      };

      writeLine('Shared Memories', 18, [217, 107, 150]);
      if (yearMemories.length === 0) {
        writeLine('No shared memories added for this year yet.', 11, [110, 80, 96]);
      } else {
        yearMemories.forEach((m) => {
          writeLine(`${m.title} (${m.memory_date || 'Undated'} · ${m.added_by})`, 12, [54, 32, 44]);
          writeLine(m.note, 10, [110, 80, 96]);
          y += 8;
        });
      }

      y += 12;
      writeLine('Appreciation Notes', 18, [217, 107, 150]);
      (jar.length ? jar : [{ body: 'Add notes inside Appreciation Jar to include them here!', added_by: 'Our Little World' }]).forEach((n) => {
        writeLine(`"${n.body}" — ${n.added_by}`, 10, [54, 32, 44]);
      });

      y += 12;
      writeLine('Daily Connection Highlights', 18, [217, 107, 150]);
      daily.slice(0, 12).forEach((d) => {
        writeLine(`${d.target_date} · ${d.added_by}: ${d.body}`, 10, [54, 32, 44]);
      });

      y += 12;
      writeLine('Completed Bucket List', 18, [217, 107, 150]);
      (completedBucket.length ? completedBucket : [{ title: 'Complete items in Our Bucket List!' }]).forEach((b) => {
        writeLine(`✓ ${b.title}`, 10, [54, 32, 44]);
      });

      addFooter();
      doc.save(`Our-Little-World-Yearbook-${year}.pdf`);
    } catch (err) {
      setError(err?.message || 'PDF generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full p-1 bg-[var(--bg-soft)]">
          {['2025', '2026'].map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setYear(y)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                year === y ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {y}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-white/10 border border-pink-200/70 text-xs font-semibold cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            type="button"
            onClick={exportPdf}
            disabled={generating || loading}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Download PDF
          </button>
        </div>
      </div>

      {/* Preview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Months', val: yearStats.length },
          { label: 'Messages', val: yearStats.reduce((s, m) => s + m.total, 0).toLocaleString() },
          { label: 'Shared Photos', val: yearPhotos.length },
          { label: 'Memories', val: yearMemories.length },
        ].map((c) => (
          <div key={c.label} className="scrap-card p-4 text-center">
            <p className="font-serif-display text-2xl font-bold text-[var(--accent-pink)]">{c.val}</p>
            <p className="text-[11px] text-[var(--text-muted)]">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Month-by-month preview */}
      <div className="space-y-2.5">
        {yearStats.map((m) => (
          <div key={m.month} className="scrap-card px-4 py-3 flex flex-wrap justify-between gap-2 text-xs sm:text-sm">
            <strong className="text-[var(--text-primary)]">{m.month}</strong>
            <span className="text-[var(--text-secondary)]">
              {m.total.toLocaleString()} msgs (Jaanu: {m.jaanu.toLocaleString()} · Dilli: {m.dilli.toLocaleString()})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
