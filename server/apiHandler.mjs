import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const COOKIE_NAME = 'olw_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const MAX_JSON_BYTES = 20 * 1024 * 1024; // 20 MB (for MP3/photo uploads)
const ALLOWED_COLLECTIONS = new Set([
  'open_when',
  'future_messages',
  'promises',
  'calendar_events',
  'message_wall',
  'hidden_hearts',
  'smile_notes',
]);

// Load .env values into process.env (without overwriting existing env vars)
export function loadServerEnv(rootDir = process.cwd()) {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function isProductionLike() {
  return Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
}

let cachedDevSecret = null;
function getSessionSecret() {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (isProductionLike()) {
    return '';
  }
  if (!cachedDevSecret) {
    cachedDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return cachedDevSecret;
}

function getServerPin() {
  const pin = process.env.SHARED_PIN?.trim();
  return pin || '';
}

function getSupabaseAdmin() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey || url.includes('YOUR_PROJECT_ID') || serviceKey.includes('YOUR_')) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function timingSafePinMatch(input, expected) {
  if (!expected) return false;
  const a = crypto.createHash('sha256').update(String(input)).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

// Simple sliding-window rate limiter per IP for PIN attempts
const attemptBuckets = new Map();
function isRateLimited(ip) {
  const now = Date.now();
  const windowMs = 5 * 60 * 1000;
  const maxAttempts = 10;
  const list = (attemptBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
  attemptBuckets.set(ip, list);
  return list.length >= maxAttempts;
}
function recordFailedAttempt(ip) {
  const now = Date.now();
  const list = attemptBuckets.get(ip) || [];
  list.push(now);
  attemptBuckets.set(ip, list);
}
function clearAttempts(ip) {
  attemptBuckets.delete(ip);
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function signSession(payloadObj) {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('SESSION_SECRET is missing or too short (minimum 16 characters).');
  }
  const data = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifySessionToken(token) {
  const secret = getSessionSecret();
  if (!secret || !token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function isSecureRequest(req) {
  return (
    Boolean(process.env.VERCEL) ||
    process.env.NODE_ENV === 'production' ||
    req.headers['x-forwarded-proto'] === 'https'
  );
}

function setSessionCookie(req, res, token) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function readJsonBody(req) {
  // Handle Vercel Node.js serverless pre-parsed body
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return Promise.resolve(req.body);
    }
    try {
      const raw = Buffer.isBuffer(req.body)
        ? req.body.toString('utf-8')
        : String(req.body);
      return Promise.resolve(raw ? JSON.parse(raw) : {});
    } catch {
      return Promise.reject(new Error('Invalid JSON'));
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (total === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function decodeBase64DataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return {
    mimeType: match[1],
    buffer: Buffer.from(match[2], 'base64'),
  };
}

function makeStoragePath(prefix, filename = 'file') {
  const safe = String(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${prefix}/${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${safe}`;
}

async function resolveSignedUrl(admin, bucket, storagePath, fallback) {
  if (!admin || !storagePath) return fallback;
  const { data } = await admin.storage
    .from(bucket)
    .createSignedUrl(storagePath, 60 * 60 * 24);
  return data?.signedUrl || fallback;
}

export async function handleApiRequest(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  const rawPathname = url.pathname;
  const method = (req.method || 'GET').toUpperCase();

  // Support Vercel rewrites forwarding path via query parameter if needed
  let pathname = rawPathname;
  if (rawPathname === '/api/index' && url.searchParams.has('__path')) {
    const forwarded = String(url.searchParams.get('__path') || '').replace(/^\/+/, '');
    pathname = `/api/${forwarded}`;
  }

  if (!pathname.startsWith('/api/')) return false;

  const cookies = parseCookies(req);
  const session = verifySessionToken(cookies[COOKIE_NAME]);
  const admin = getSupabaseAdmin();
  const ip =
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  try {
    /* ---------- PUBLIC AUTH ENDPOINTS ---------- */
    if (pathname === '/api/auth/session' && method === 'GET') {
      sendJson(res, 200, {
        authenticated: Boolean(session),
        supabaseReady: Boolean(admin),
        pinConfigured: Boolean(getServerPin()),
        sessionConfigured: Boolean(getSessionSecret()),
      });
      return true;
    }

    if (pathname === '/api/auth/pin' && method === 'POST') {
      const serverPin = getServerPin();
      if (!serverPin) {
        sendJson(res, 500, {
          error: 'Server PIN is not configured. Set SHARED_PIN in your environment variables and redeploy.',
        });
        return true;
      }
      if (!getSessionSecret()) {
        sendJson(res, 500, {
          error: 'SESSION_SECRET is not configured on the server. Set SESSION_SECRET (16+ chars) and redeploy.',
        });
        return true;
      }
      if (isRateLimited(ip)) {
        sendJson(res, 429, {
          error: 'Too many attempts. Please wait a few minutes and try again. 💗',
        });
        return true;
      }

      const body = await readJsonBody(req);
      const pin = String(body?.pin || '').trim();
      if (!timingSafePinMatch(pin, serverPin)) {
        recordFailedAttempt(ip);
        sendJson(res, 401, {
          error: "Oops! That's not the right key to this little world 😅💗",
        });
        return true;
      }

      clearAttempts(ip);
      const token = signSession({
        role: 'shared',
        iat: Date.now(),
        exp: Date.now() + SESSION_TTL_SECONDS * 1000,
      });
      setSessionCookie(req, res, token);
      sendJson(res, 200, {
        authenticated: true,
        supabaseReady: Boolean(admin),
      });
      return true;
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      clearSessionCookie(req, res);
      sendJson(res, 200, { ok: true });
      return true;
    }

    /* ---------- PROTECTED API GATE ---------- */
    if (!session) {
      sendJson(res, 401, { error: 'Unauthorized. Please enter the shared PIN first.' });
      return true;
    }

    /* ---------- PROTECTED SUPABASE PROXY ---------- */
    if (pathname.startsWith('/api/store/')) {
      if (!admin) {
        sendJson(res, 503, { error: 'Supabase backend is not configured on the server.' });
        return true;
      }

      // PHOTOS
      if (pathname === '/api/store/photos' && method === 'GET') {
        const { data, error } = await admin
          .from('shared_photos')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        const rows = await Promise.all(
          (data || []).map(async (p) => ({
            ...p,
            image_url: await resolveSignedUrl(admin, 'shared-photos', p.storage_path, p.image_url),
          }))
        );
        sendJson(res, 200, { data: rows });
        return true;
      }

      if (pathname === '/api/store/photos' && method === 'POST') {
        const body = await readJsonBody(req);
        const decoded = decodeBase64DataUrl(body.fileDataUrl);
        if (!decoded) {
          sendJson(res, 400, { error: 'Invalid photo upload data.' });
          return true;
        }
        const storagePath = makeStoragePath('photos', body.fileName || 'photo.jpg');
        const { error: upErr } = await admin.storage
          .from('shared-photos')
          .upload(storagePath, decoded.buffer, {
            contentType: decoded.mimeType,
            upsert: false,
          });
        if (upErr) throw upErr;

        const { data: row, error: dbErr } = await admin
          .from('shared_photos')
          .insert({
            image_url: storagePath,
            storage_path: storagePath,
            caption: String(body.caption || '').trim(),
            description: String(body.description || '').trim(),
            memory_date: body.memory_date || null,
            is_favourite: false,
            added_by: body.added_by === 'Jaanu Akka' ? 'Jaanu Akka' : 'Thambi Dilli',
          })
          .select()
          .single();
        if (dbErr) throw dbErr;
        row.image_url = await resolveSignedUrl(admin, 'shared-photos', storagePath, row.image_url);
        sendJson(res, 201, { data: row });
        return true;
      }

      const photoMatch = pathname.match(/^\/api\/store\/photos\/([^/]+)$/);
      if (photoMatch) {
        const id = photoMatch[1];
        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const allowed = {};
          if ('caption' in body) allowed.caption = String(body.caption || '');
          if ('description' in body) allowed.description = String(body.description || '');
          if ('memory_date' in body) allowed.memory_date = body.memory_date || null;
          if ('is_favourite' in body) allowed.is_favourite = Boolean(body.is_favourite);
          allowed.updated_at = new Date().toISOString();
          const { data: row, error } = await admin
            .from('shared_photos')
            .update(allowed)
            .eq('id', id)
            .select()
            .single();
          if (error) throw error;
          row.image_url = await resolveSignedUrl(admin, 'shared-photos', row.storage_path, row.image_url);
          sendJson(res, 200, { data: row });
          return true;
        }
        if (method === 'DELETE') {
          const { data: existing } = await admin
            .from('shared_photos')
            .select('storage_path')
            .eq('id', id)
            .maybeSingle();
          if (existing?.storage_path) {
            await admin.storage.from('shared-photos').remove([existing.storage_path]);
          }
          const { error } = await admin.from('shared_photos').delete().eq('id', id);
          if (error) throw error;
          sendJson(res, 200, { ok: true });
          return true;
        }
      }

      // MEMORIES
      if (pathname === '/api/store/memories' && method === 'GET') {
        const { data, error } = await admin
          .from('shared_memories')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        const rows = await Promise.all(
          (data || []).map(async (m) => ({
            ...m,
            image_url: m.storage_path
              ? await resolveSignedUrl(admin, 'shared-photos', m.storage_path, m.image_url)
              : m.image_url,
          }))
        );
        sendJson(res, 200, { data: rows });
        return true;
      }

      if (pathname === '/api/store/memories' && method === 'POST') {
        const body = await readJsonBody(req);
        let storagePath = null;
        if (body.fileDataUrl) {
          const decoded = decodeBase64DataUrl(body.fileDataUrl);
          if (decoded) {
            storagePath = makeStoragePath('memories', body.fileName || 'memory.jpg');
            const { error: upErr } = await admin.storage
              .from('shared-photos')
              .upload(storagePath, decoded.buffer, {
                contentType: decoded.mimeType,
                upsert: false,
              });
            if (upErr) throw upErr;
          }
        }
        const { data: row, error } = await admin
          .from('shared_memories')
          .insert({
            title: String(body.title || '').trim(),
            note: String(body.note || '').trim(),
            memory_date: body.memory_date || null,
            image_url: storagePath,
            storage_path: storagePath,
            added_by: body.added_by === 'Jaanu Akka' ? 'Jaanu Akka' : 'Thambi Dilli',
          })
          .select()
          .single();
        if (error) throw error;
        if (storagePath) {
          row.image_url = await resolveSignedUrl(admin, 'shared-photos', storagePath, row.image_url);
        }
        sendJson(res, 201, { data: row });
        return true;
      }

      const memMatch = pathname.match(/^\/api\/store\/memories\/([^/]+)$/);
      if (memMatch) {
        const id = memMatch[1];
        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const allowed = { updated_at: new Date().toISOString() };
          if ('title' in body) allowed.title = String(body.title || '');
          if ('note' in body) allowed.note = String(body.note || '');
          if ('memory_date' in body) allowed.memory_date = body.memory_date || null;
          const { data: row, error } = await admin
            .from('shared_memories')
            .update(allowed)
            .eq('id', id)
            .select()
            .single();
          if (error) throw error;
          if (row.storage_path) {
            row.image_url = await resolveSignedUrl(admin, 'shared-photos', row.storage_path, row.image_url);
          }
          sendJson(res, 200, { data: row });
          return true;
        }
        if (method === 'DELETE') {
          const { data: existing } = await admin
            .from('shared_memories')
            .select('storage_path')
            .eq('id', id)
            .maybeSingle();
          if (existing?.storage_path) {
            await admin.storage.from('shared-photos').remove([existing.storage_path]);
          }
          const { error } = await admin.from('shared_memories').delete().eq('id', id);
          if (error) throw error;
          sendJson(res, 200, { ok: true });
          return true;
        }
      }

      // SONGS
      if (pathname === '/api/store/songs' && method === 'GET') {
        const { data, error } = await admin
          .from('shared_songs')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        const rows = await Promise.all(
          (data || []).map(async (s) => ({
            ...s,
            audio_url: await resolveSignedUrl(admin, 'shared-songs', s.storage_path, s.audio_url),
          }))
        );
        sendJson(res, 200, { data: rows });
        return true;
      }

      if (pathname === '/api/store/songs' && method === 'POST') {
        const body = await readJsonBody(req);
        const decoded = decodeBase64DataUrl(body.fileDataUrl);
        if (!decoded) {
          sendJson(res, 400, { error: 'Invalid audio upload data.' });
          return true;
        }
        const storagePath = makeStoragePath('songs', body.fileName || 'song.mp3');
        const { error: upErr } = await admin.storage
          .from('shared-songs')
          .upload(storagePath, decoded.buffer, {
            contentType: decoded.mimeType || 'audio/mpeg',
            upsert: false,
          });
        if (upErr) throw upErr;

        const { data: row, error } = await admin
          .from('shared_songs')
          .insert({
            title: String(body.title || '').trim() || 'Shared Track',
            artist: String(body.artist || '').trim(),
            audio_url: storagePath,
            storage_path: storagePath,
            added_by: body.added_by === 'Jaanu Akka' ? 'Jaanu Akka' : 'Thambi Dilli',
          })
          .select()
          .single();
        if (error) throw error;
        row.audio_url = await resolveSignedUrl(admin, 'shared-songs', storagePath, row.audio_url);
        sendJson(res, 201, { data: row });
        return true;
      }

      const songMatch = pathname.match(/^\/api\/store\/songs\/([^/]+)$/);
      if (songMatch) {
        const id = songMatch[1];
        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const { data: row, error } = await admin
            .from('shared_songs')
            .update({ title: String(body.title || '').trim() })
            .eq('id', id)
            .select()
            .single();
          if (error) throw error;
          sendJson(res, 200, { data: row });
          return true;
        }
        if (method === 'DELETE') {
          const { data: existing } = await admin
            .from('shared_songs')
            .select('storage_path')
            .eq('id', id)
            .maybeSingle();
          if (existing?.storage_path) {
            await admin.storage.from('shared-songs').remove([existing.storage_path]);
          }
          const { error } = await admin.from('shared_songs').delete().eq('id', id);
          if (error) throw error;
          sendJson(res, 200, { ok: true });
          return true;
        }
      }

      // COLLECTIONS (open_when, future_messages, promises, calendar_events, message_wall, hidden_hearts, smile_notes)
      const colMatch = pathname.match(/^\/api\/store\/collections\/([^/]+)(?:\/([^/]+))?$/);
      if (colMatch) {
        const colName = colMatch[1];
        const id = colMatch[2];
        if (!ALLOWED_COLLECTIONS.has(colName)) {
          sendJson(res, 400, { error: 'Unknown collection.' });
          return true;
        }
        if (!id && method === 'GET') {
          const { data, error } = await admin
            .from('shared_collection_items')
            .select('*')
            .eq('collection', colName)
            .order('created_at', { ascending: false });
          if (error) throw error;
          sendJson(res, 200, { data: data || [] });
          return true;
        }
        if (!id && method === 'POST') {
          const body = await readJsonBody(req);
          const { data: row, error } = await admin
            .from('shared_collection_items')
            .insert({
              collection: colName,
              title: String(body.title || ''),
              body: String(body.body || ''),
              category: String(body.category || ''),
              target_date: body.target_date || null,
              is_private: Boolean(body.is_private),
              added_by: body.added_by === 'Jaanu Akka' ? 'Jaanu Akka' : 'Thambi Dilli',
              meta: body.meta || {},
            })
            .select()
            .single();
          if (error) throw error;
          sendJson(res, 201, { data: row });
          return true;
        }
        if (id && method === 'PATCH') {
          const body = await readJsonBody(req);
          const allowed = { updated_at: new Date().toISOString() };
          if ('title' in body) allowed.title = String(body.title || '');
          if ('body' in body) allowed.body = String(body.body || '');
          if ('category' in body) allowed.category = String(body.category || '');
          if ('target_date' in body) allowed.target_date = body.target_date || null;
          if ('is_private' in body) allowed.is_private = Boolean(body.is_private);
          const { data: row, error } = await admin
            .from('shared_collection_items')
            .update(allowed)
            .eq('id', id)
            .eq('collection', colName)
            .select()
            .single();
          if (error) throw error;
          sendJson(res, 200, { data: row });
          return true;
        }
        if (id && method === 'DELETE') {
          const { error } = await admin
            .from('shared_collection_items')
            .delete()
            .eq('id', id)
            .eq('collection', colName);
          if (error) throw error;
          sendJson(res, 200, { ok: true });
          return true;
        }
      }
    }

    sendJson(res, 404, { error: 'API endpoint not found.' });
    return true;
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Internal server error' });
    return true;
  }
}
