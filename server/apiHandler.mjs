import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const COOKIE_NAME = 'olw_session';
// Strict 30-minute maximum session lifetime (enforced server-side on every request)
const SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_JSON_BYTES = 20 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_COLLECTIONS = new Set([
  'open_when',
  'future_messages',
  'promises',
  'calendar_events',
  'message_wall',
  'hidden_hearts',
  'smile_notes',
  // 15-feature expansion
  'daily_connection',
  'mood_garden',
  'bucket_list',
  'photo_of_the_day',
  'arcade_scores',
  'date_night',
  'memory_map',
  'appreciation_jar',
  'story_chapters',
  'radio_playlists',
  'scrapbook_projects',
  'favourites',
]);

const ALLOWED_BUCKETS = new Set(['shared-photos', 'shared-songs', 'shared-voices']);
const ALLOWED_FOLDERS = new Set(['photos', 'memories', 'songs', 'voices', 'potd', 'map', 'bucket']);

const BUCKET_LIMITS = {
  'shared-photos': { maxBytes: 15 * 1024 * 1024, mimePrefix: 'image/' },
  'shared-songs': { maxBytes: 25 * 1024 * 1024, mimePrefix: 'audio/' },
  'shared-voices': { maxBytes: 15 * 1024 * 1024, mimePrefix: 'audio/' },
};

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
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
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
  // NEVER use a random fallback secret in Vercel or production
  if (isProductionLike()) {
    return '';
  }
  if (!cachedDevSecret) {
    cachedDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return cachedDevSecret;
}

function getServerPin() {
  return (process.env.SHARED_PIN || '').trim();
}

function getSupabaseConfigStatus() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const hasUrl = Boolean(url && !url.includes('YOUR_PROJECT_ID'));
  const hasServiceKey = Boolean(serviceKey && !serviceKey.includes('YOUR_'));
  return { url, serviceKey, hasUrl, hasServiceKey, ready: hasUrl && hasServiceKey };
}

function getSupabaseAdmin() {
  const { url, serviceKey, ready } = getSupabaseConfigStatus();
  if (!ready) return null;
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

// Sliding-window rate limiter per IP for PIN attempts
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
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

function signSession(payloadObj) {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('SESSION_SECRET is missing or too short (minimum 16 characters).');
  }
  const data = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifySessionToken(token) {
  const secret = getSessionSecret();
  if (!secret || !token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8'));
    const now = Date.now();
    if (!payload.iat || !payload.exp) return null;
    // Enforce absolute 30-minute maximum lifetime even if a token was somehow forged with a longer exp
    if (now > payload.exp || now - payload.iat > SESSION_TTL_MS) return null;
    if (payload.exp - payload.iat > SESSION_TTL_MS) return null;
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

// Browser session cookie: NO Max-Age and NO Expires so closing the browser discards it.
// Server-side 30-minute expiry is enforced inside the signed token on every request.
function setSessionCookie(req, res, token) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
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
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(obj));
}

function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return Promise.resolve(req.body);
    }
    try {
      const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf-8') : String(req.body);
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

function normalizeAuthor(val) {
  return val === 'Jaanu Akka' ? 'Jaanu Akka' : 'Thambi Dilli';
}

function normalizeDateOrNull(val) {
  const s = String(val || '').trim();
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return s;
}

function makeStoragePath(prefix, filename = 'file') {
  const safe = String(filename)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
  return `${prefix}/${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${safe}`;
}

function isSafeStoragePath(storagePath, expectedPrefix) {
  const s = String(storagePath || '').trim();
  if (!s || s.includes('..') || s.startsWith('/')) return false;
  return s.startsWith(`${expectedPrefix}/`);
}

async function resolveSignedUrl(admin, bucket, storagePath, fallback) {
  if (!admin || !storagePath) return fallback;
  const { data } = await admin.storage
    .from(bucket)
    .createSignedUrl(storagePath, 60 * 60); // 1 hour signed read URL
  return data?.signedUrl || fallback;
}

function formatSupabaseError(err) {
  const code = err?.code || '';
  const statusRaw = Number(err?.statusCode || err?.status || 0);
  const msg = err?.message || 'Database error';
  if (code === 'PGRST205' || /could not find the table/i.test(msg)) {
    return {
      status: 503,
      message:
        'Supabase tables are not created yet. Please run supabase/schema.sql inside your Supabase SQL Editor.',
    };
  }
  if (code === '22P02') {
    return { status: 400, message: 'Invalid record identifier or field format.' };
  }
  if (code === '42501') {
    return {
      status: 403,
      message: 'Database permission denied. Check SUPABASE_SERVICE_ROLE_KEY on the server.',
    };
  }
  if (statusRaw >= 400 && statusRaw < 600) {
    return { status: statusRaw, message: msg };
  }
  return { status: 500, message: msg };
}

function getSafeSupabaseHost() {
  try {
    const raw = (process.env.SUPABASE_URL || '').trim();
    return raw ? new URL(raw).host : '';
  } catch {
    return '';
  }
}

function missingSupabaseMessage() {
  const st = getSupabaseConfigStatus();
  const missing = [];
  if (!st.hasUrl) missing.push('SUPABASE_URL');
  if (!st.hasServiceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  return `Shared database is not configured on the server (missing: ${missing.join(', ')}). Please add these server environment variables and restart/redeploy.`;
}

export async function handleApiRequest(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  const rawPathname = url.pathname;
  const method = (req.method || 'GET').toUpperCase();

  let pathname = rawPathname;
  if (rawPathname === '/api/index' && url.searchParams.has('__path')) {
    const forwarded = String(url.searchParams.get('__path') || '').replace(/^\/+/, '');
    pathname = `/api/${forwarded}`;
  }

  if (!pathname.startsWith('/api/')) return false;

  const cookies = parseCookies(req);
  const rawCookie = cookies[COOKIE_NAME];
  const session = verifySessionToken(rawCookie);
  const admin = getSupabaseAdmin();
  const ip =
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  try {
    /* ---------- PUBLIC AUTH ENDPOINTS ---------- */
    if (pathname === '/api/auth/session' && method === 'GET') {
      // Clear stale/expired cookie automatically
      if (rawCookie && !session) {
        clearSessionCookie(req, res);
      }
      sendJson(res, 200, {
        authenticated: Boolean(session),
        expiresAt: session ? session.exp : null,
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
      const now = Date.now();
      const exp = now + SESSION_TTL_MS;
      const token = signSession({ role: 'shared', iat: now, exp });
      setSessionCookie(req, res, token);
      sendJson(res, 200, {
        authenticated: true,
        expiresAt: exp,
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
      if (rawCookie) {
        clearSessionCookie(req, res);
      }
      sendJson(res, 401, {
        error: rawCookie
          ? 'Your 30-minute session has expired. Please enter the PIN again. 💗'
          : 'Unauthorized. Please enter the shared PIN first.',
        code: rawCookie ? 'SESSION_EXPIRED' : 'UNAUTHORIZED',
      });
      return true;
    }

    /* ---------- PROTECTED SUPABASE PROXY ---------- */
    if (pathname.startsWith('/api/store/')) {
      if (!admin) {
        sendJson(res, 503, {
          error: missingSupabaseMessage(),
          code: 'SUPABASE_NOT_CONFIGURED',
        });
        return true;
      }

      // SIGNED DIRECT UPLOAD URL (bypasses Vercel 4.5 MB body limit for large photos & audio)
      if (pathname === '/api/store/upload-url' && method === 'POST') {
        const body = await readJsonBody(req);
        const bucket = String(body.bucket || '').trim();
        const folder = String(body.folder || '').trim();
        const contentType = String(body.contentType || '').trim().toLowerCase();
        const fileSize = Number(body.fileSize || 0);

        if (!ALLOWED_BUCKETS.has(bucket) || !ALLOWED_FOLDERS.has(folder)) {
          sendJson(res, 400, { error: 'Invalid upload destination.' });
          return true;
        }
        const rules = BUCKET_LIMITS[bucket];
        if (rules && contentType && !contentType.startsWith(rules.mimePrefix)) {
          sendJson(res, 400, {
            error: `Invalid file type for ${bucket}. Expected ${rules.mimePrefix}* file.`,
          });
          return true;
        }
        if (rules && fileSize > rules.maxBytes) {
          sendJson(res, 400, {
            error: `File too large. Maximum allowed size is ${Math.round(rules.maxBytes / (1024 * 1024))} MB.`,
          });
          return true;
        }
        const storagePath = makeStoragePath(folder, body.fileName || 'upload');
        const { data, error } = await admin.storage
          .from(bucket)
          .createSignedUploadUrl(storagePath);
        if (error) {
          console.error('[upload-url] createSignedUploadUrl failed', {
            bucket,
            folder,
            contentType: contentType || '(empty)',
            fileSize,
            status: error?.status ?? error?.statusCode ?? null,
            code: error?.code ?? null,
            message: error?.message || 'Unknown error',
            projectHost: getSafeSupabaseHost(),
          });
          const mapped = formatSupabaseError(error);
          sendJson(res, mapped.status, {
            error: `Storage sign failed (${mapped.status}): ${mapped.message}`,
            code: error?.code || null,
            status: mapped.status,
          });
          return true;
        }
        if (!data?.token || !data?.signedUrl) {
          console.error('[upload-url] missing token in response', {
            bucket,
            folder,
            hasToken: Boolean(data?.token),
            hasSignedUrl: Boolean(data?.signedUrl),
            projectHost: getSafeSupabaseHost(),
          });
          sendJson(res, 502, {
            error: 'Supabase did not return a signed upload token for this bucket.',
          });
          return true;
        }
        sendJson(res, 200, {
          data: {
            storagePath: data.path || storagePath,
            signedUrl: data.signedUrl,
            token: data.token,
            bucket,
            projectHost: getSafeSupabaseHost(),
          },
        });
        return true;
      }

      // READ SIGNED URL FOR ANY STORED PHOTO (used by Photo of the Day / Memory Map)
      if (pathname === '/api/store/sign-read' && method === 'POST') {
        const body = await readJsonBody(req);
        const bucket = String(body.bucket || 'shared-photos').trim();
        const storagePath = String(body.storagePath || '').trim();
        if (!ALLOWED_BUCKETS.has(bucket) || !storagePath || storagePath.includes('..')) {
          sendJson(res, 400, { error: 'Invalid file reference.' });
          return true;
        }
        const signedUrl = await resolveSignedUrl(admin, bucket, storagePath, '');
        sendJson(res, 200, { data: { signedUrl } });
        return true;
      }

      // SAFE CLEANUP FOR ORPHANED UPLOADS (when storage upload succeeded but DB insert failed)
      if (pathname === '/api/store/delete-file' && method === 'POST') {
        const body = await readJsonBody(req);
        const bucket = String(body.bucket || '').trim();
        const storagePath = String(body.storagePath || '').trim();
        const prefix = storagePath.split('/')[0];
        if (
          !ALLOWED_BUCKETS.has(bucket) ||
          !storagePath ||
          storagePath.includes('..') ||
          storagePath.startsWith('/') ||
          !ALLOWED_FOLDERS.has(prefix)
        ) {
          sendJson(res, 400, { error: 'Invalid storage file reference.' });
          return true;
        }
        const { error: rmErr } = await admin.storage.from(bucket).remove([storagePath]);
        if (rmErr) {
          const mapped = formatSupabaseError(rmErr);
          sendJson(res, mapped.status, { error: mapped.message });
          return true;
        }
        sendJson(res, 200, { ok: true });
        return true;
      }

      // VOICE MESSAGES CORNER
      if (pathname === '/api/store/voices' && method === 'GET') {
        const { data, error } = await admin
          .from('voice_messages')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        const rows = await Promise.all(
          (data || []).map(async (v) => ({
            ...v,
            audio_url: await resolveSignedUrl(admin, 'shared-voices', v.storage_path, ''),
          }))
        );
        sendJson(res, 200, { data: rows });
        return true;
      }

      if (pathname === '/api/store/voices' && method === 'POST') {
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim();
        const storagePath = String(body.storagePath || '').trim();
        if (!title || !isSafeStoragePath(storagePath, 'voices')) {
          sendJson(res, 400, { error: 'Please provide a title and valid audio recording.' });
          return true;
        }
        const { data: row, error } = await admin
          .from('voice_messages')
          .insert({
            title,
            description: String(body.description || '').trim(),
            storage_path: storagePath,
            mime_type: String(body.mime_type || 'audio/webm'),
            duration_sec: Math.max(0, Math.round(Number(body.duration_sec || 0))),
            added_by: normalizeAuthor(body.added_by),
          })
          .select()
          .single();
        if (error) throw error;
        row.audio_url = await resolveSignedUrl(admin, 'shared-voices', storagePath, '');
        sendJson(res, 201, { data: row });
        return true;
      }

      const voiceMatch = pathname.match(/^\/api\/store\/voices\/([^/]+)$/);
      if (voiceMatch && method === 'DELETE') {
        const id = voiceMatch[1];
        if (!UUID_RE.test(id)) {
          sendJson(res, 400, { error: 'Invalid voice message ID.' });
          return true;
        }
        const { data: existing } = await admin
          .from('voice_messages')
          .select('storage_path')
          .eq('id', id)
          .maybeSingle();
        if (existing?.storage_path) {
          await admin.storage.from('shared-voices').remove([existing.storage_path]);
        }
        const { error } = await admin.from('voice_messages').delete().eq('id', id);
        if (error) throw error;
        sendJson(res, 200, { ok: true });
        return true;
      }

      // SHARED PRESENCE ("Akka is here 💗" / "Thambi is here 💗")
      if (pathname === '/api/store/presence' && method === 'GET') {
        const { data, error } = await admin.from('shared_presence').select('*');
        if (error) throw error;
        // Also fetch latest activity timestamp across shared tables for notification badge
        const [lastMem, lastPhoto, lastCol] = await Promise.all([
          admin.from('shared_memories').select('id, title, added_by, created_at').order('created_at', { ascending: false }).limit(1),
          admin.from('shared_photos').select('id, caption, added_by, created_at').order('created_at', { ascending: false }).limit(1),
          admin.from('shared_collection_items').select('id, collection, title, added_by, created_at').order('created_at', { ascending: false }).limit(1),
        ]);
        const recent = [
          ...(lastMem.data || []).map((r) => ({ type: 'memory', label: r.title || 'New memory', added_by: r.added_by, created_at: r.created_at })),
          ...(lastPhoto.data || []).map((r) => ({ type: 'photo', label: r.caption || 'New photo', added_by: r.added_by, created_at: r.created_at })),
          ...(lastCol.data || []).map((r) => ({ type: r.collection, label: r.title || r.collection.replace(/_/g, ' '), added_by: r.added_by, created_at: r.created_at })),
        ].sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0));

        sendJson(res, 200, {
          data: {
            presence: data || [],
            latestActivity: recent[0] || null,
            serverTime: new Date().toISOString(),
          },
        });
        return true;
      }

      if (pathname === '/api/store/presence' && method === 'POST') {
        const body = await readJsonBody(req);
        const person = normalizeAuthor(body.person);
        const status_note = String(body.status_note || '').trim().slice(0, 80);
        const { data, error } = await admin
          .from('shared_presence')
          .upsert({ person, status_note, last_seen_at: new Date().toISOString() }, { onConflict: 'person' })
          .select()
          .single();
        if (error) throw error;
        sendJson(res, 200, { data });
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
        let storagePath = null;

        if (body.storagePath) {
          if (!isSafeStoragePath(body.storagePath, 'photos')) {
            sendJson(res, 400, { error: 'Invalid storage path.' });
            return true;
          }
          storagePath = body.storagePath;
        } else {
          const decoded = decodeBase64DataUrl(body.fileDataUrl);
          if (!decoded) {
            sendJson(res, 400, { error: 'Invalid photo upload data.' });
            return true;
          }
          storagePath = makeStoragePath('photos', body.fileName || 'photo.jpg');
          const { error: upErr } = await admin.storage
            .from('shared-photos')
            .upload(storagePath, decoded.buffer, {
              contentType: decoded.mimeType,
              upsert: false,
            });
          if (upErr) throw upErr;
        }

        const { data: row, error: dbErr } = await admin
          .from('shared_photos')
          .insert({
            image_url: storagePath,
            storage_path: storagePath,
            caption: String(body.caption || '').trim(),
            description: String(body.description || '').trim(),
            memory_date: normalizeDateOrNull(body.memory_date),
            is_favourite: false,
            added_by: normalizeAuthor(body.added_by),
          })
          .select()
          .single();

        if (dbErr) {
          if (!body.storagePath && storagePath) {
            await admin.storage.from('shared-photos').remove([storagePath]).catch(() => {});
          }
          throw dbErr;
        }
        row.image_url = await resolveSignedUrl(admin, 'shared-photos', storagePath, row.image_url);
        sendJson(res, 201, { data: row });
        return true;
      }

      const photoMatch = pathname.match(/^\/api\/store\/photos\/([^/]+)$/);
      if (photoMatch) {
        const id = photoMatch[1];
        if (!UUID_RE.test(id)) {
          sendJson(res, 400, { error: 'Invalid photo ID.' });
          return true;
        }
        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const allowed = { updated_at: new Date().toISOString() };
          if ('caption' in body) allowed.caption = String(body.caption || '');
          if ('description' in body) allowed.description = String(body.description || '');
          if ('memory_date' in body) allowed.memory_date = normalizeDateOrNull(body.memory_date);
          if ('is_favourite' in body) allowed.is_favourite = Boolean(body.is_favourite);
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
        const title = String(body.title || '').trim();
        const note = String(body.note || '').trim();
        if (!title || !note) {
          sendJson(res, 400, { error: 'Please provide both a title and a note.' });
          return true;
        }

        let storagePath = null;
        if (body.storagePath) {
          if (!isSafeStoragePath(body.storagePath, 'memories')) {
            sendJson(res, 400, { error: 'Invalid storage path.' });
            return true;
          }
          storagePath = body.storagePath;
        } else if (body.fileDataUrl) {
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
            title,
            note,
            memory_date: normalizeDateOrNull(body.memory_date),
            image_url: storagePath,
            storage_path: storagePath,
            added_by: normalizeAuthor(body.added_by),
          })
          .select()
          .single();
        if (error) {
          if (!body.storagePath && storagePath) {
            await admin.storage.from('shared-photos').remove([storagePath]).catch(() => {});
          }
          throw error;
        }
        if (storagePath) {
          row.image_url = await resolveSignedUrl(admin, 'shared-photos', storagePath, row.image_url);
        }
        sendJson(res, 201, { data: row });
        return true;
      }

      const memMatch = pathname.match(/^\/api\/store\/memories\/([^/]+)$/);
      if (memMatch) {
        const id = memMatch[1];
        if (!UUID_RE.test(id)) {
          sendJson(res, 400, { error: 'Invalid memory ID.' });
          return true;
        }
        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const allowed = { updated_at: new Date().toISOString() };
          if ('title' in body) allowed.title = String(body.title || '').trim();
          if ('note' in body) allowed.note = String(body.note || '').trim();
          if ('memory_date' in body) allowed.memory_date = normalizeDateOrNull(body.memory_date);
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
        let storagePath = null;

        if (body.storagePath) {
          if (!isSafeStoragePath(body.storagePath, 'songs')) {
            sendJson(res, 400, { error: 'Invalid storage path.' });
            return true;
          }
          storagePath = body.storagePath;
        } else {
          const decoded = decodeBase64DataUrl(body.fileDataUrl);
          if (!decoded) {
            sendJson(res, 400, { error: 'Invalid audio upload data.' });
            return true;
          }
          storagePath = makeStoragePath('songs', body.fileName || 'song.mp3');
          const { error: upErr } = await admin.storage
            .from('shared-songs')
            .upload(storagePath, decoded.buffer, {
              contentType: decoded.mimeType || 'audio/mpeg',
              upsert: false,
            });
          if (upErr) throw upErr;
        }

        const { data: row, error } = await admin
          .from('shared_songs')
          .insert({
            title: String(body.title || '').trim() || 'Shared Track',
            artist: String(body.artist || '').trim(),
            audio_url: storagePath,
            storage_path: storagePath,
            added_by: normalizeAuthor(body.added_by),
          })
          .select()
          .single();
        if (error) {
          if (!body.storagePath && storagePath) {
            await admin.storage.from('shared-songs').remove([storagePath]).catch(() => {});
          }
          throw error;
        }
        row.audio_url = await resolveSignedUrl(admin, 'shared-songs', storagePath, row.audio_url);
        sendJson(res, 201, { data: row });
        return true;
      }

      const songMatch = pathname.match(/^\/api\/store\/songs\/([^/]+)$/);
      if (songMatch) {
        const id = songMatch[1];
        if (!UUID_RE.test(id)) {
          sendJson(res, 400, { error: 'Invalid song ID.' });
          return true;
        }
        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const allowed = {};
          if ('title' in body) {
            const title = String(body.title || '').trim();
            if (!title) {
              sendJson(res, 400, { error: 'Song title cannot be empty.' });
              return true;
            }
            allowed.title = title;
          }
          if ('description' in body) allowed.description = String(body.description || '').trim();
          if ('dedicated_to' in body) allowed.dedicated_to = String(body.dedicated_to || '').trim();
          if ('is_favourite' in body) allowed.is_favourite = Boolean(body.is_favourite);
          if ('playlist_id' in body) allowed.playlist_id = body.playlist_id ? String(body.playlist_id) : null;
          if (Object.keys(allowed).length === 0) {
            sendJson(res, 400, { error: 'No fields to update.' });
            return true;
          }
          const { data: row, error } = await admin
            .from('shared_songs')
            .update(allowed)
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
              title: String(body.title || '').trim(),
              body: String(body.body || '').trim(),
              category: String(body.category || '').trim(),
              target_date: normalizeDateOrNull(body.target_date),
              is_private: Boolean(body.is_private),
              added_by: normalizeAuthor(body.added_by),
              meta: body.meta && typeof body.meta === 'object' ? body.meta : {},
            })
            .select()
            .single();
          if (error) throw error;
          sendJson(res, 201, { data: row });
          return true;
        }
        if (id) {
          if (!UUID_RE.test(id)) {
            sendJson(res, 400, { error: 'Invalid item ID.' });
            return true;
          }
          if (method === 'PATCH') {
            const body = await readJsonBody(req);
            const allowed = { updated_at: new Date().toISOString() };
            if ('title' in body) allowed.title = String(body.title || '').trim();
            if ('body' in body) allowed.body = String(body.body || '').trim();
            if ('category' in body) allowed.category = String(body.category || '').trim();
            if ('target_date' in body) allowed.target_date = normalizeDateOrNull(body.target_date);
            if ('is_private' in body) allowed.is_private = Boolean(body.is_private);
            if ('meta' in body && body.meta && typeof body.meta === 'object') allowed.meta = body.meta;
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
          if (method === 'DELETE') {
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
    }

    sendJson(res, 404, { error: 'API endpoint not found.' });
    return true;
  } catch (err) {
    const mapped = formatSupabaseError(err);
    sendJson(res, mapped.status, { error: mapped.message });
    return true;
  }
}
