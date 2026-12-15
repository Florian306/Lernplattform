// Shared security helpers for Cloudflare Pages Functions (HMAC sessions, constant-time auth, CSRF, rate limiting)

const SESSION_COOKIE = 'campus_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 8; // 8 hours
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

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
  const keyMaterial = await crypto.subtle.digest('SHA-256', encoder.encode(`campus-session-v1:${secret}`));
  return crypto.subtle.importKey('raw', keyMaterial, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function createSessionCookie(request, secret) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const payload = `${exp}.${toBase64Url(nonceBytes)}`;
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
    if (parts.length === 3) {
      const exp = Number(parts[0]);
      if (Number.isFinite(exp) && exp > Math.floor(Date.now() / 1000)) {
        try {
          const payload = `${parts[0]}.${parts[1]}`;
          const sigBytes = fromBase64Url(parts[2]);
          const key = await getHmacKey(secret);
          const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payload));
          if (valid) return { authenticated: true, authRequired: true };
        } catch {
          // Malformed signature
        }
      }
    }
  }

  // Fallback for direct Bearer token (constant-time)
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
  if (origin) {
    return origin === url.origin;
  }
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
    // Ignore rate-limit storage error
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
