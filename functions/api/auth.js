import {
  verifyAdminRequest,
  timingSafeEqual,
  createSessionCookie,
  clearSessionCookie,
  verifySameOrigin,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  logSecurityEvent,
  isIpBanned
} from './_security.js';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function onRequestGet({ request, env }) {
  const { authenticated, authRequired } = await verifyAdminRequest(request, env);
  return Response.json({ ok: true, authenticated, authRequired }, { status: 200, headers: NO_STORE });
}

export async function onRequestPost({ request, env }) {
  if (await isIpBanned(request, env)) {
    return Response.json({ ok: false, error: 'Zugriff gesperrt (Smart Shield).' }, { status: 403, headers: NO_STORE });
  }

  if (!verifySameOrigin(request)) {
    await logSecurityEvent(request, env, 'origin_blocked', 'POST /api/auth von fremder Origin');
    return Response.json({ ok: false, error: 'Forbidden origin' }, { status: 403, headers: NO_STORE });
  }

  const authRequired = Boolean(env.ADMIN_PASSWORD);
  if (!authRequired) {
    return Response.json({ ok: true, authenticated: true, authRequired: false }, { status: 200, headers: NO_STORE });
  }

  const limit = await checkRateLimit(request, env);
  if (limit.blocked) {
    await logSecurityEvent(request, env, 'rate_limited', 'Login blockiert (Brute-Force-Schutz)');
    return Response.json(
      { ok: false, error: `Zu viele Fehlversuche. Bitte warte ${Math.ceil(limit.retryAfterSec / 60)} Minuten.` },
      { status: 429, headers: { ...NO_STORE, 'Retry-After': String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    const valid = Boolean(password) && (await timingSafeEqual(password, env.ADMIN_PASSWORD));

    if (!valid) {
      await recordFailedAttempt(request, env);
      await logSecurityEvent(request, env, 'login_failed', 'Falsches Admin-Passwort eingegeben');
      await new Promise((r) => setTimeout(r, 400));
      return Response.json({ ok: false, error: 'Falsches Passwort' }, { status: 401, headers: NO_STORE });
    }

    await clearFailedAttempts(request, env);
    await logSecurityEvent(request, env, 'login_success', 'Admin erfolgreich angemeldet');
    const cookie = await createSessionCookie(request, env, env.ADMIN_PASSWORD);
    return Response.json(
      { ok: true, authenticated: true, authRequired: true },
      { status: 200, headers: { ...NO_STORE, 'Set-Cookie': cookie } }
    );
  } catch {
    return Response.json({ ok: false, error: 'Ungültige Anfrage' }, { status: 400, headers: NO_STORE });
  }
}

export async function onRequestDelete({ request, env }) {
  if (!verifySameOrigin(request)) {
    return Response.json({ ok: false, error: 'Forbidden origin' }, { status: 403, headers: NO_STORE });
  }
  await logSecurityEvent(request, env, 'logout', 'Admin abgemeldet');
  return Response.json(
    { ok: true },
    { status: 200, headers: { ...NO_STORE, 'Set-Cookie': clearSessionCookie(request) } }
  );
}
