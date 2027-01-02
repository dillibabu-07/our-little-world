import { useState, useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useVisibilityRefresh } from '../hooks/useVisibilityRefresh';
import {
  listCollection,
  addCollectionItem,
  deleteCollectionItem,
  uploadSharedAsset,
  getSignedReadUrl,
} from '../lib/sharedStore';

const CATEGORIES = ['Hangout', 'College', 'Travel', 'Food', 'Festival', 'Dream Place'];

export default function MemoryMap() {
  const { activePerson, authenticated } = useAuth();
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const fileRef = useRef(null);

  const [places, setPlaces] = useState([]);
  const [filterCat, setFilterCat] = useState('All');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [date, setDate] = useState('');
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    try {
      const rows = await listCollection('memory_map', []);
      const hydrated = await Promise.all(
        rows.map(async (r) => {
          const url = r.meta?.storagePath
            ? await getSignedReadUrl('shared-photos', r.meta.storagePath).catch(() => '')
            : '';
          return { ...r, _imgUrl: url };
        })
      );
      setPlaces(hydrated);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load memory map places.');
    }
  }, []);

  useEffect(() => {
    if (authenticated) load();
  }, [authenticated, load]);

  useVisibilityRefresh(load, authenticated, 30000);

  // Initialize Leaflet map (OpenStreetMap tiles — zero API key required!)
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;
    const map = L.map(mapElRef.current).setView([13.0827, 80.2707], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    map.on('click', (ev) => {
      setLat(ev.latlng.lat.toFixed(5));
      setLng(ev.latlng.lng.toFixed(5));
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const visible = filterCat === 'All' ? places : places.filter((p) => p.category === filterCat);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    visible.forEach((p) => {
      const pLat = Number(p.meta?.lat);
      const pLng = Number(p.meta?.lng);
      if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) return;
      const marker = L.circleMarker([pLat, pLng], {
        radius: 9,
        color: '#D96B96',
        fillColor: '#F472B6',
        fillOpacity: 0.85,
        weight: 2,
      })
        .addTo(map)
        .on('click', () => setSelected(p));
      markersRef.current.push(marker);
    });
  }, [visible]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      let storagePath = null;
      if (file) {
        storagePath = await uploadSharedAsset({
          bucket: 'shared-photos',
          folder: 'map',
          file,
        });
      }
      await addCollectionItem('memory_map', {
        title: name.trim(),
        body: desc.trim(),
        category,
        target_date: date || null,
        added_by: activePerson,
        meta: {
          address: address.trim(),
          lat: lat ? Number(lat) : null,
          lng: lng ? Number(lng) : null,
          storagePath,
        },
      });
      setName('');
      setAddress('');
      setDesc('');
      setDate('');
      setLat('');
      setLng('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      await load();
    } catch (err) {
      setError(err?.message || 'Could not save place.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <p className="text-xs text-[var(--text-muted)]">
        Tap anywhere on the map to prefill coordinates manually (no automatic GPS tracking).
      </p>

      <div ref={mapElRef} className="w-full h-64 sm:h-80 rounded-2xl overflow-hidden border border-pink-200/70 z-0" />

      {selected && (
        <div className="scrap-card p-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold text-[var(--accent-pink)]">{selected.category}</span>
              <h4 className="font-serif-display text-lg font-bold text-[var(--text-primary)]">{selected.title}</h4>
              {selected.meta?.address && <p className="text-xs text-[var(--text-muted)]">{selected.meta.address}</p>}
            </div>
            <button type="button" onClick={() => setSelected(null)} className="text-xs text-[var(--text-muted)] cursor-pointer">Close</button>
          </div>
          {selected._imgUrl && <img src={selected._imgUrl} alt={selected.title} className="w-full max-h-48 object-cover rounded-xl" />}
          {selected.body && <p className="text-xs text-[var(--text-secondary)]">{selected.body}</p>}
        </div>
      )}

      <form onSubmit={handleAdd} className="scrap-card p-5 space-y-3">
        <div className="grid sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Location name"
            className="w-full min-w-0 px-3.5 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-soft)] border border-pink-200/70 text-xs"
          >
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="grid sm:grid-cols-3 gap-2.5">
          <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address / area (optional)" className="min-w-0 px-3 py-2 rounded-xl bg-[var(--bg-soft)] text-xs" />
          <input type="text" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Lat (tap map)" className="min-w-0 px-3 py-2 rounded-xl bg-[var(--bg-soft)] text-xs" />
          <input type="text" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Lng (tap map)" className="min-w-0 px-3 py-2 rounded-xl bg-[var(--bg-soft)] text-xs" />
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-w-0 px-3 py-2 rounded-xl bg-[var(--bg-soft)] text-xs" />
          <input ref={fileRef} type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full max-w-full text-[11px] file:mr-2 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-pink-100 file:text-pink-700" />
        </div>
        <textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What happened here?" className="w-full min-w-0 px-3.5 py-2 rounded-xl bg-[var(--bg-soft)] text-sm" />
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-pink-400 to-purple-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          Pin Memory Place
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {['All', ...CATEGORIES].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilterCat(c)}
            className={`px-3 py-1 rounded-full text-[11px] border cursor-pointer ${
              filterCat === c ? 'bg-pink-400 text-white border-transparent' : 'bg-white/80 dark:bg-white/10 border-pink-200/60'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {visible.map((p) => (
          <div key={p.id} className="scrap-card px-4 py-3 flex items-center justify-between gap-2">
            <button type="button" onClick={() => setSelected(p)} className="flex items-center gap-2 text-left min-w-0 cursor-pointer">
              <MapPin className="w-4 h-4 text-[var(--accent-pink)] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{p.title}</p>
                <p className="text-[10px] text-[var(--text-muted)]">{p.category} · {p.added_by} {p.target_date ? `· ${p.target_date}` : ''}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={async () => {
                await deleteCollectionItem('memory_map', p.id);
                setPlaces((prev) => prev.filter((x) => x.id !== p.id));
                if (selected?.id === p.id) setSelected(null);
              }}
              className="p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
              aria-label="Delete location"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
