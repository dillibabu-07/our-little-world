import { APP_CONFIG } from '../config/appConfig';
import { supabase, isSupabaseConfigured } from './supabaseClient';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CLIENT_BUCKET_LIMITS = {
  'shared-photos': { maxBytes: 15 * 1024 * 1024, mimePrefix: 'image/', label: 'image' },
  'shared-songs': { maxBytes: 25 * 1024 * 1024, mimePrefix: 'audio/', label: 'audio' },
  'shared-voices': { maxBytes: 15 * 1024 * 1024, mimePrefix: 'audio/', label: 'audio' },
};

export function isUuid(id) {
  return UUID_RE.test(String(id || ''));
}

export function formatDisplayTimestamp(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export const SEED_PHOTOS = [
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

export const SEED_SONGS = [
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

async function apiFetch(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      credentials: 'include',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
  } catch (networkErr) {
    const detail = networkErr?.message ? ` (${networkErr.message})` : '';
    const err = new Error(
      `Network error reaching ${url}${detail}. Please check your internet connection and try again.`
    );
    err.stage = 'network';
    throw err;
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const json = isJson ? await res.json().catch(() => ({})) : {};

  if (res.status === 401) {
    const msg =
      json.error || 'Your 30-minute session has expired. Please enter the PIN again. 💗';
    window.dispatchEvent(new CustomEvent('olw:unauthorized', { detail: { message: msg } }));
    const err = new Error(msg);
    err.status = 401;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(
      json.error ||
        (res.status === 503
          ? 'Shared database is temporarily unavailable. Check Supabase configuration on the server.'
          : `Server error (${res.status}). Changes were NOT saved.`)
    );
    err.status = res.status;
    throw err;
  }

  return json;
}

// Upload binary files directly to Supabase private Storage using the official
// supabase.storage.from(bucket).uploadToSignedUrl(path, token, file) SDK method.
// Uses only the public publishable/anon key + short-lived server-issued upload token.
// Never uses or exposes the service-role key in frontend code.
async function uploadFileViaSignedUrl({ bucket, folder, file }) {
  if (!file) {
    const err = new Error('Please choose a file to upload.');
    err.stage = 'validation';
    throw err;
  }

  const rules = CLIENT_BUCKET_LIMITS[bucket];
  if (rules) {
    const contentType = String(file.type || '').toLowerCase();
    if (contentType && !contentType.startsWith(rules.mimePrefix)) {
      const err = new Error(
        `Invalid file type (${contentType}). Please choose a valid ${rules.label} file.`
      );
      err.stage = 'validation';
      throw err;
    }
    if (file.size > rules.maxBytes) {
      const err = new Error(
        `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is ${Math.round(
          rules.maxBytes / (1024 * 1024)
        )} MB.`
      );
      err.stage = 'validation';
      throw err;
    }
  }

  if (!supabase || !isSupabaseConfigured) {
    const err = new Error(
      'Supabase client is not configured (missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY).'
    );
    err.stage = 'config';
    throw err;
  }

  let data;
  try {
    const res = await apiFetch('/api/store/upload-url', {
      method: 'POST',
      body: JSON.stringify({
        bucket,
        folder,
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        fileSize: file.size || 0,
      }),
    });
    data = res?.data;
  } catch (err) {
    err.stage = err.stage || 'upload-url';
    throw err;
  }

  if (!data?.storagePath || !data?.token) {
    const err = new Error('Server did not return a valid signed upload token.');
    err.stage = 'upload-url';
    throw err;
  }

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(data.storagePath, data.token, file, {
      contentType: file.type || 'application/octet-stream',
    });

  if (uploadError) {
    const err = new Error(
      `Storage upload failed: ${uploadError.message || 'Could not upload file to shared storage.'}`
    );
    err.stage = 'upload';
    throw err;
  }

  return data.storagePath;
}

export async function deleteStoredFile({ bucket, storagePath }) {
  if (!bucket || !storagePath) return;
  try {
    await apiFetch('/api/store/delete-file', {
      method: 'POST',
      body: JSON.stringify({ bucket, storagePath }),
    });
  } catch {
    // Best-effort orphan cleanup; do not mask the original database error
  }
}

export async function uploadSharedAsset({ bucket, folder, file }) {
  return uploadFileViaSignedUrl({ bucket, folder, file });
}

export async function getSignedReadUrl(bucket, storagePath) {
  if (!storagePath) return '';
  const res = await apiFetch('/api/store/sign-read', {
    method: 'POST',
    body: JSON.stringify({ bucket, storagePath }),
  });
  return res.data?.signedUrl || '';
}

/* ---------------- PHOTOS ---------------- */
export async function listPhotos() {
  const res = await apiFetch('/api/store/photos');
  const rows = res.data || [];
  // Always keep our starter photo visible alongside every uploaded photo from Supabase
  return [...rows, ...SEED_PHOTOS];
}

export async function uploadPhoto({ file, caption, description, memory_date, added_by }) {
  const storagePath = await uploadFileViaSignedUrl({
    bucket: 'shared-photos',
    folder: 'photos',
    file,
  });
  const res = await apiFetch('/api/store/photos', {
    method: 'POST',
    body: JSON.stringify({
      storagePath,
      fileName: file.name,
      caption,
      description,
      memory_date,
      added_by,
    }),
  });
  return res.data;
}

export async function updatePhoto(id, updates) {
  if (!isUuid(id)) {
    throw new Error('Starter photo cannot be edited in place. Upload a new photo to customize.');
  }
  const res = await apiFetch(`/api/store/photos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return res.data;
}

export async function deletePhoto(item) {
  if (item.isSeed || !isUuid(item.id)) return;
  await apiFetch(`/api/store/photos/${item.id}`, { method: 'DELETE' });
}

/* ---------------- MEMORIES ---------------- */
export async function listMemories() {
  const res = await apiFetch('/api/store/memories');
  return res.data || [];
}

export async function createMemory({ title, note, memory_date, file, added_by }) {
  let storagePath = null;
  if (file) {
    storagePath = await uploadFileViaSignedUrl({
      bucket: 'shared-photos',
      folder: 'memories',
      file,
    });
  }
  const res = await apiFetch('/api/store/memories', {
    method: 'POST',
    body: JSON.stringify({
      title,
      note,
      memory_date,
      storagePath,
      added_by,
    }),
  });
  return res.data;
}

export async function updateMemory(id, updates) {
  const res = await apiFetch(`/api/store/memories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return res.data;
}

export async function deleteMemory(item) {
  await apiFetch(`/api/store/memories/${item.id}`, { method: 'DELETE' });
}

/* ---------------- SONGS ---------------- */
export async function listSongs() {
  const res = await apiFetch('/api/store/songs');
  return [...SEED_SONGS, ...(res.data || [])];
}

export async function uploadSong({ file, title, artist, added_by }) {
  const storagePath = await uploadFileViaSignedUrl({
    bucket: 'shared-songs',
    folder: 'songs',
    file,
  });
  const res = await apiFetch('/api/store/songs', {
    method: 'POST',
    body: JSON.stringify({
      storagePath,
      fileName: file.name,
      title,
      artist,
      added_by,
    }),
  });
  return res.data;
}

export async function updateSong(id, updates) {
  const payload = typeof updates === 'string' ? { title: updates } : updates;
  const res = await apiFetch(`/api/store/songs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateSongTitle(id, title) {
  return updateSong(id, { title });
}

export async function deleteSong(item) {
  if (item.isDefault || !isUuid(item.id)) return;
  await apiFetch(`/api/store/songs/${item.id}`, { method: 'DELETE' });
}

/* ---------------- VOICE MESSAGES ---------------- */
export async function listVoices() {
  const res = await apiFetch('/api/store/voices');
  return res.data || [];
}

export async function uploadVoice({ file, title, description, duration_sec, added_by }) {
  const storagePath = await uploadFileViaSignedUrl({
    bucket: 'shared-voices',
    folder: 'voices',
    file,
  });
  const res = await apiFetch('/api/store/voices', {
    method: 'POST',
    body: JSON.stringify({
      title,
      description,
      storagePath,
      mime_type: file.type || 'audio/webm',
      duration_sec,
      added_by,
    }),
  });
  return res.data;
}

export async function deleteVoice(item) {
  if (!isUuid(item.id)) return;
  await apiFetch(`/api/store/voices/${item.id}`, { method: 'DELETE' });
}

/* ---------------- SHARED PRESENCE ---------------- */
export async function getPresence() {
  const res = await apiFetch('/api/store/presence');
  return res.data;
}

export async function sendHeartbeat({ person, status_note = '' }) {
  const res = await apiFetch('/api/store/presence', {
    method: 'POST',
    body: JSON.stringify({ person, status_note }),
  });
  return res.data;
}

/* ---------------- GENERIC SHARED COLLECTIONS ---------------- */
// Merges persisted Supabase rows with default starter items.
// If a starter item was edited and saved to Supabase with meta.seedKey, the saved DB row replaces it.
export function mergeWithSeeds(dbRows, seedItems = []) {
  const overriddenSeedKeys = new Set(
    (dbRows || []).map((r) => r?.meta?.seedKey).filter(Boolean)
  );
  const remainingSeeds = seedItems.filter((s) => !overriddenSeedKeys.has(s.id));
  return [...(dbRows || []), ...remainingSeeds];
}

export async function listCollection(collection, seedItems = []) {
  const res = await apiFetch(`/api/store/collections/${collection}`);
  return mergeWithSeeds(res.data || [], seedItems);
}

export async function addCollectionItem(collection, item) {
  const res = await apiFetch(`/api/store/collections/${collection}`, {
    method: 'POST',
    body: JSON.stringify(item),
  });
  return res.data;
}

export async function updateCollectionItem(collection, id, updates) {
  const res = await apiFetch(`/api/store/collections/${collection}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return res.data;
}

export async function deleteCollectionItem(collection, id) {
  if (!isUuid(id)) return;
  await apiFetch(`/api/store/collections/${collection}/${id}`, { method: 'DELETE' });
}
