// Shared security helpers for Cloudflare Pages Functions:
// - HMAC-SHA-256 HttpOnly sessions with Device/Geo fingerprint & global session_version (Panic-Button)
// - Constant-time password comparison & D1 brute-force rate limiting
// - Smart Shield (Honeypot + Threat-Score + 24h Auto-Ban)
// - DB-Tresor (Read-Only Freeze Mode)
// - Deep XSS/Prototype-Pollution sanitization & D1 Audit Log

const SESSION_COOKIE = 'campus_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 8; // 8 hours
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const BAN_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours
const BAN_THRESHOLD = 100;

const encoder = new TextEncoder();

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function toHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function timingSafeEqual(a, b) {
  const hashA = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(String(a || ''))));
  const hashB = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(String(b || ''))));
  let diff = 0;
  for (let i = 0; i < hashA.length; i += 1) {
    diff |= hashA[i] ^ hashB[i];
  }
  return diff === 0;
}

async function getHmacKey(secret) {
  const keyMaterial = await crypto.subtle.digest('SHA-256', encoder.encode(`campus-session-v2:${secret}`));
  return crypto.subtle.importKey('raw', keyMaterial, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function computeClientFingerprint(request) {
  const ua = request.headers.get('User-Agent') || '';
  const country = request.headers.get('CF-IPCountry') || 'XX';
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(`${ua}|${country}`)));
  return toHex(digest).slice(0, 16);
}

// --- Security Config (session_version & db_frozen) ---

async function ensureSecurityConfigTable(db) {
  await db
    .prepare('CREATE TABLE IF NOT EXISTS security_config (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
    .run();
}

export async function getSecurityConfig(env) {
  const defaults = { sessionVersion: 1, dbFrozen: false };
  if (!env.DB) return defaults;
  try {
    await ensureSecurityConfigTable(env.DB);
    const res = await env.DB.prepare('SELECT key, value FROM security_config').all();
    const map = {};
    (res.results || []).forEach((r) => {
      map[r.key] = r.value;
    });
    return {
      sessionVersion: Math.max(1, Number(map.session_version || 1)),
      dbFrozen: map.db_frozen === '1'
    };
  } catch {
    return defaults;
  }
}

export async function bumpSessionVersion(env) {
  if (!env.DB) return 1;
  const cfg = await getSecurityConfig(env);
  const next = cfg.sessionVersion + 1;
  await ensureSecurityConfigTable(env.DB);
  await env.DB.prepare(
    "INSERT INTO security_config (key, value) VALUES ('session_version', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
  )
    .bind(String(next))
    .run();
  return next;
}

export async function setDbFrozen(env, frozen) {
  if (!env.DB) return false;
  await ensureSecurityConfigTable(env.DB);
  await env.DB.prepare(
    "INSERT INTO security_config (key, value) VALUES ('db_frozen', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value"
  )
    .bind(frozen ? '1' : '0')
    .run();
  return Boolean(frozen);
}

export async function createSessionCookie(request, env, secret) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const cfg = await getSecurityConfig(env);
  const fp = await computeClientFingerprint(request);
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const payload = `${exp}.${cfg.sessionVersion}.${fp}.${toBase64Url(nonceBytes)}`;
  const key = await getHmacKey(secret);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
  const token = `${payload}.${toBase64Url(sig)}`;

  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    `Max-Age=${SESSION_TTL_SEC}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(request) {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE}=`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    'Max-Age=0'
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  const pairs = raw.split(';');
  for (let i = 0; i < pairs.length; i += 1) {
    const idx = pairs[i].indexOf('=');
    if (idx === -1) continue;
    const k = pairs[i].slice(0, idx).trim();
    if (k === name) return pairs[i].slice(idx + 1).trim();
  }
  return '';
}

export async function verifyAdminRequest(request, env) {
  if (!env.ADMIN_PASSWORD) {
    return { authenticated: true, authRequired: false };
  }

  const secret = env.ADMIN_PASSWORD;
  const cookieVal = getCookie(request, SESSION_COOKIE);
  if (cookieVal) {
    const parts = cookieVal.split('.');
    if (parts.length === 5) {
      const exp = Number(parts[0]);
      const ver = Number(parts[1]);
      const fp = parts[2];
      if (Number.isFinite(exp) && exp > Math.floor(Date.now() / 1000)) {
        try {
          const [cfg, currentFp] = await Promise.all([
            getSecurityConfig(env),
            computeClientFingerprint(request)
          ]);
          if (ver === cfg.sessionVersion && fp === currentFp) {
            const payload = `${parts[0]}.${parts[1]}.${parts[2]}.${parts[3]}`;
            const sigBytes = fromBase64Url(parts[4]);
            const key = await getHmacKey(secret);
            const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payload));
            if (valid) return { authenticated: true, authRequired: true };
          }
        } catch {
          // Malformed signature
        }
      }
    }
  }

  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (bearer && (await timingSafeEqual(bearer, secret))) {
    return { authenticated: true, authRequired: true };
  }

  return { authenticated: false, authRequired: true };
}

export function verifySameOrigin(request) {
  const url = new URL(request.url);
  const origin = request.headers.get('Origin');
  if (origin) return origin === url.origin;
  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      return new URL(referer).origin === url.origin;
    } catch {
      return false;
    }
  }
  return false;
}

// --- Brute-Force Rate Limiting (D1) ---

async function ensureRateLimitTable(db) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS auth_attempts (ip TEXT PRIMARY KEY, attempts INTEGER NOT NULL DEFAULT 0, first_attempt_ms INTEGER NOT NULL)'
    )
    .run();
}

export async function checkRateLimit(request, env) {
  if (!env.DB) return { blocked: false, remaining: MAX_LOGIN_ATTEMPTS };
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  try {
    await ensureRateLimitTable(env.DB);
    const row = await env.DB.prepare('SELECT attempts, first_attempt_ms FROM auth_attempts WHERE ip = ?')
      .bind(ip)
      .first();
    if (!row) return { blocked: false, remaining: MAX_LOGIN_ATTEMPTS };

    const elapsed = Date.now() - Number(row.first_attempt_ms || 0);
    if (elapsed > LOCKOUT_WINDOW_MS) {
      await env.DB.prepare('DELETE FROM auth_attempts WHERE ip = ?').bind(ip).run();
      return { blocked: false, remaining: MAX_LOGIN_ATTEMPTS };
    }
    if (Number(row.attempts) >= MAX_LOGIN_ATTEMPTS) {
      const retryAfterSec = Math.max(1, Math.ceil((LOCKOUT_WINDOW_MS - elapsed) / 1000));
      return { blocked: true, retryAfterSec };
    }
    return { blocked: false, remaining: MAX_LOGIN_ATTEMPTS - Number(row.attempts) };
  } catch {
    return { blocked: false, remaining: MAX_LOGIN_ATTEMPTS };
  }
}

export async function recordFailedAttempt(request, env) {
  if (!env.DB) return;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  try {
    await ensureRateLimitTable(env.DB);
    const row = await env.DB.prepare('SELECT attempts, first_attempt_ms FROM auth_attempts WHERE ip = ?')
      .bind(ip)
      .first();
    if (!row || now - Number(row.first_attempt_ms || 0) > LOCKOUT_WINDOW_MS) {
      await env.DB.prepare(
        'INSERT INTO auth_attempts (ip, attempts, first_attempt_ms) VALUES (?, 1, ?) ON CONFLICT(ip) DO UPDATE SET attempts=1, first_attempt_ms=excluded.first_attempt_ms'
      )
        .bind(ip, now)
        .run();
    } else {
      await env.DB.prepare('UPDATE auth_attempts SET attempts = attempts + 1 WHERE ip = ?').bind(ip).run();
    }
  } catch {
    // Ignore
  }
}

export async function clearFailedAttempts(request, env) {
  if (!env.DB) return;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  try {
    await env.DB.prepare('DELETE FROM auth_attempts WHERE ip = ?').bind(ip).run();
  } catch {
    // Ignore
  }
}

// --- Smart Shield (Threat-Score & Auto-Ban) ---

export async function ensureIpBansTable(db) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS ip_bans (ip TEXT PRIMARY KEY, score INTEGER NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT "", banned_until_ms INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)'
    )
    .run();
}

export async function isIpBanned(request, env) {
  if (!env.DB) return false;
  const ip = request.headers.get('CF-Connecting-IP') || '';
  if (!ip) return false;
  try {
    await ensureIpBansTable(env.DB);
    const row = await env.DB.prepare('SELECT banned_until_ms FROM ip_bans WHERE ip = ?').bind(ip).first();
    if (!row) return false;
    return Number(row.banned_until_ms || 0) > Date.now();
  } catch {
    return false;
  }
}

export async function addThreatScore(request, env, points, reason) {
  if (!env.DB) return;
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const now = Date.now();
  const iso = new Date(now).toISOString();
  try {
    await ensureIpBansTable(env.DB);
    const row = await env.DB.prepare('SELECT score, banned_until_ms FROM ip_bans WHERE ip = ?').bind(ip).first();
    const nextScore = Number(row?.score || 0) + Number(points || 0);
    const bannedUntil = nextScore >= BAN_THRESHOLD ? now + BAN_DURATION_MS : Number(row?.banned_until_ms || 0);
    await env.DB.prepare(
      'INSERT INTO ip_bans (ip, score, reason, banned_until_ms, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(ip) DO UPDATE SET score=excluded.score, reason=excluded.reason, banned_until_ms=excluded.banned_until_ms, updated_at=excluded.updated_at'
    )
      .bind(ip, nextScore, String(reason || '').slice(0, 180), bannedUntil, iso)
      .run();
    await logSecurityEvent(
      request,
      env,
      nextScore >= BAN_THRESHOLD ? 'smart_shield_ban' : 'threat_detected',
      `${reason} (Score: ${nextScore})`
    );
  } catch {
    // Ignore
  }
}

// --- Deep Injection & XSS Sanitization ---

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeString(raw) {
  if (typeof raw !== 'string') return raw;
  let s = raw;
  s = s.replace(/<\s*(script|iframe|object|embed|applet|meta|link|base)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  s = s.replace(/<\s*(script|iframe|object|embed|applet|meta|link|base)\b[^>]*\/?>/gi, '');
  s = s.replace(/\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/(?:javascript|vbscript)\s*:/gi, 'blocked:');
  s = s.replace(/data\s*:\s*text\/html/gi, 'blocked:text/html');
  return s;
}

export function sanitizeDeep(value, depth = 0) {
  if (depth > 25) return null;
  if (typeof value === 'string') return sanitizeString(value);
  if (Array.isArray(value)) return value.map((item) => sanitizeDeep(item, depth + 1));
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      clean[k] = sanitizeDeep(v, depth + 1);
    }
    return clean;
  }
  return value;
}

export function enforceBodyLimit(request, maxBytes = 2 * 1024 * 1024) {
  const len = Number(request.headers.get('Content-Length') || 0);
  return !(Number.isFinite(len) && len > maxBytes);
}

// --- Security Audit Log (D1) ---

export async function ensureSecurityEventsTable(db) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS security_events (id INTEGER PRIMARY KEY AUTOINCREMENT, event_type TEXT NOT NULL, ip TEXT NOT NULL, detail TEXT NOT NULL DEFAULT "", created_at TEXT NOT NULL)'
    )
    .run();
}

export async function logSecurityEvent(request, env, eventType, detail = '') {
  if (!env.DB) return;
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const now = new Date().toISOString();
  try {
    await ensureSecurityEventsTable(env.DB);
    await env.DB.prepare(
      'INSERT INTO security_events (event_type, ip, detail, created_at) VALUES (?, ?, ?, ?)'
    )
      .bind(String(eventType).slice(0, 64), String(ip).slice(0, 64), String(detail).slice(0, 240), now)
      .run();
    await env.DB.prepare(
      'DELETE FROM security_events WHERE id NOT IN (SELECT id FROM security_events ORDER BY id DESC LIMIT 200)'
    ).run();
  } catch {
    // Ignore
  }
}
