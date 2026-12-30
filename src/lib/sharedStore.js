import { APP_CONFIG } from '../config/appConfig';

const LOCAL_KEYS = {
  photos: 'olw_shared_photos_v1',
  memories: 'olw_shared_memories_v1',
  songs: 'olw_shared_songs_v1',
};

const SEED_PHOTOS = [
  {
    id: 'seed-photo-1',
    image_url: APP_CONFIG.LOGIN_PHOTO,
    storage_path: null,
    caption: 'Our Special Photo 💗',
    description: 'Right where this little world begins.',
    memory_date: '2025-10-06',
    is_favourite: true,
    added_by: 'Thambi Dilli',
    created_at: '2025-10-06T15:43:00.000Z',
    isSeed: true,
  },
];

const SEED_SONGS = [
  {
    id: 'seed-song-1',
    title: APP_CONFIG.SONG_TITLE,
    artist: 'Our Little World',
    audio_url: APP_CONFIG.SONG_SRC,
    storage_path: null,
    added_by: 'Thambi Dilli',
    created_at: '2025-10-06T15:43:00.000Z',
    isDefault: true,
  },
];

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully handle quota limits in local preview mode
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (res.status === 503) {
    // Server running without Supabase configured -> fall back gracefully to local preview
    const err = new Error('LOCAL_FALLBACK');
    err.code = 'LOCAL_FALLBACK';
    throw err;
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return json;
}

/* ---------------- PHOTOS ---------------- */
export async function listPhotos() {
  try {
    const res = await apiFetch('/api/store/photos');
    return res.data && res.data.length > 0 ? res.data : SEED_PHOTOS;
  } catch (err) {
    if (err.code === 'LOCAL_FALLBACK' || err.status === 401) {
      return readLocal(LOCAL_KEYS.photos, SEED_PHOTOS);
    }
    throw err;
  }
}

export async function uploadPhoto({ file, caption, description, memory_date, added_by }) {
  const dataUrl = await fileToDataUrl(file);
  try {
    const res = await apiFetch('/api/store/photos', {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        fileDataUrl: dataUrl,
        caption,
        description,
        memory_date,
        added_by,
      }),
    });
    return res.data;
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(LOCAL_KEYS.photos, SEED_PHOTOS);
    const newItem = {
      id: `local-p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      image_url: dataUrl,
      storage_path: null,
      caption: caption?.trim() || file.name.replace(/\.[^/.]+$/, ''),
      description: description?.trim() || '',
      memory_date: memory_date || new Date().toISOString().slice(0, 10),
      is_favourite: false,
      added_by,
      created_at: new Date().toISOString(),
    };
    writeLocal(LOCAL_KEYS.photos, [newItem, ...current]);
    return newItem;
  }
}

export async function updatePhoto(id, updates) {
  try {
    const res = await apiFetch(`/api/store/photos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.data;
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(LOCAL_KEYS.photos, SEED_PHOTOS);
    const next = current.map((p) =>
      p.id === id ? { ...p, ...updates, updated_at: new Date().toISOString() } : p
    );
    writeLocal(LOCAL_KEYS.photos, next);
    return next.find((p) => p.id === id);
  }
}

export async function deletePhoto(item) {
  if (item.isSeed) return;
  try {
    await apiFetch(`/api/store/photos/${item.id}`, { method: 'DELETE' });
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(LOCAL_KEYS.photos, SEED_PHOTOS);
    writeLocal(LOCAL_KEYS.photos, current.filter((p) => p.id !== item.id));
  }
}

/* ---------------- MEMORIES ---------------- */
export async function listMemories() {
  try {
    const res = await apiFetch('/api/store/memories');
    return res.data || [];
  } catch (err) {
    if (err.code === 'LOCAL_FALLBACK' || err.status === 401) {
      return readLocal(LOCAL_KEYS.memories, []);
    }
    throw err;
  }
}

export async function createMemory({ title, note, memory_date, file, added_by }) {
  const fileDataUrl = file ? await fileToDataUrl(file) : null;
  try {
    const res = await apiFetch('/api/store/memories', {
      method: 'POST',
      body: JSON.stringify({
        title,
        note,
        memory_date,
        fileName: file?.name,
        fileDataUrl,
        added_by,
      }),
    });
    return res.data;
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(LOCAL_KEYS.memories, []);
    const newItem = {
      id: `local-m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      note: note.trim(),
      memory_date: memory_date || new Date().toISOString().slice(0, 10),
      image_url: fileDataUrl,
      storage_path: null,
      added_by,
      created_at: new Date().toISOString(),
    };
    writeLocal(LOCAL_KEYS.memories, [newItem, ...current]);
    return newItem;
  }
}

export async function updateMemory(id, updates) {
  try {
    const res = await apiFetch(`/api/store/memories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.data;
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(LOCAL_KEYS.memories, []);
    const next = current.map((m) =>
      m.id === id ? { ...m, ...updates, updated_at: new Date().toISOString() } : m
    );
    writeLocal(LOCAL_KEYS.memories, next);
    return next.find((m) => m.id === id);
  }
}

export async function deleteMemory(item) {
  try {
    await apiFetch(`/api/store/memories/${item.id}`, { method: 'DELETE' });
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(LOCAL_KEYS.memories, []);
    writeLocal(LOCAL_KEYS.memories, current.filter((m) => m.id !== item.id));
  }
}

/* ---------------- SONGS ---------------- */
export async function listSongs() {
  try {
    const res = await apiFetch('/api/store/songs');
    return [...SEED_SONGS, ...(res.data || [])];
  } catch (err) {
    if (err.code === 'LOCAL_FALLBACK' || err.status === 401) {
      return [...SEED_SONGS, ...readLocal(LOCAL_KEYS.songs, [])];
    }
    return [...SEED_SONGS];
  }
}

export async function uploadSong({ file, title, artist, added_by }) {
  try {
    const fileDataUrl = await fileToDataUrl(file);
    const res = await apiFetch('/api/store/songs', {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        fileDataUrl,
        title,
        artist,
        added_by,
      }),
    });
    return res.data;
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    return {
      id: `local-s-${Date.now()}`,
      title: title?.trim() || file.name.replace(/\.[^/.]+$/, ''),
      artist: artist?.trim() || 'Shared Track',
      audio_url: URL.createObjectURL(file),
      storage_path: null,
      added_by,
      created_at: new Date().toISOString(),
      isSessionOnly: true,
    };
  }
}

export async function updateSongTitle(id, title) {
  try {
    const res = await apiFetch(`/api/store/songs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
    return res.data;
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    return { id, title };
  }
}

export async function deleteSong(item) {
  if (item.isDefault) return;
  try {
    await apiFetch(`/api/store/songs/${item.id}`, { method: 'DELETE' });
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
  }
}

/* ---------------- GENERIC SHARED COLLECTIONS ---------------- */
function colKey(collection) {
  return `olw_col_${collection}_v1`;
}

export async function listCollection(collection, seedItems = []) {
  try {
    const res = await apiFetch(`/api/store/collections/${collection}`);
    return res.data && res.data.length > 0 ? res.data : seedItems;
  } catch (err) {
    if (err.code === 'LOCAL_FALLBACK' || err.status === 401) {
      const saved = readLocal(colKey(collection), null);
      return saved === null ? seedItems : saved;
    }
    return seedItems;
  }
}

export async function addCollectionItem(collection, item) {
  try {
    const res = await apiFetch(`/api/store/collections/${collection}`, {
      method: 'POST',
      body: JSON.stringify(item),
    });
    return res.data;
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(colKey(collection), []);
    const created = {
      id: `local-${collection}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      collection,
      title: item.title || '',
      body: item.body || '',
      category: item.category || '',
      target_date: item.target_date || null,
      is_private: Boolean(item.is_private),
      added_by: item.added_by || 'Thambi Dilli',
      meta: item.meta || {},
      created_at: new Date().toISOString(),
    };
    writeLocal(colKey(collection), [created, ...current]);
    return created;
  }
}

export async function updateCollectionItem(collection, id, updates) {
  try {
    const res = await apiFetch(`/api/store/collections/${collection}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.data;
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(colKey(collection), []);
    const next = current.map((row) =>
      row.id === id ? { ...row, ...updates, updated_at: new Date().toISOString() } : row
    );
    writeLocal(colKey(collection), next);
    return next.find((row) => row.id === id);
  }
}

export async function deleteCollectionItem(collection, id) {
  try {
    await apiFetch(`/api/store/collections/${collection}/${id}`, { method: 'DELETE' });
  } catch (err) {
    if (err.code !== 'LOCAL_FALLBACK') throw err;
    const current = readLocal(colKey(collection), []);
    writeLocal(colKey(collection), current.filter((row) => row.id !== id));
  }
}
