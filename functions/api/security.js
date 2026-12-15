import {
  verifyAdminRequest,
  verifySameOrigin,
  ensureSecurityEventsTable,
  logSecurityEvent
} from './_security.js';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function onRequestGet({ request, env }) {
  const { authenticated, authRequired } = await verifyAdminRequest(request, env);
  if (!authenticated) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers: NO_STORE });
  }

  let attempts = [];
  let events = [];

  if (env.DB) {
    try {
      await env.DB.prepare(
        'CREATE TABLE IF NOT EXISTS auth_attempts (ip TEXT PRIMARY KEY, attempts INTEGER NOT NULL DEFAULT 0, first_attempt_ms INTEGER NOT NULL)'
      ).run();
      await ensureSecurityEventsTable(env.DB);

      const [attRes, evtRes] = await env.DB.batch([
        env.DB.prepare('SELECT ip, attempts, first_attempt_ms FROM auth_attempts ORDER BY first_attempt_ms DESC LIMIT 50'),
        env.DB.prepare('SELECT id, event_type, ip, detail, created_at FROM security_events ORDER BY id DESC LIMIT 50')
      ]);
      attempts = attRes.results || [];
      events = evtRes.results || [];
    } catch {
      // Ignore read errors
    }
  }

  return Response.json(
    {
      ok: true,
      status: {
        adminPasswordSet: authRequired,
        httpOnlySession: true,
        csrfOriginCheck: true,
        rateLimiting: true,
        cspHeaders: true,
        deepInjectionFilter: true,
        preparedStatements: true,
        d1Connected: Boolean(env.DB)
      },
      attempts,
      events
    },
    { status: 200, headers: NO_STORE }
  );
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request)) {
    return Response.json({ ok: false, error: 'Forbidden origin' }, { status: 403, headers: NO_STORE });
  }

  const { authenticated } = await verifyAdminRequest(request, env);
  if (!authenticated) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers: NO_STORE });
  }

  if (!env.DB) {
    return Response.json({ ok: false, error: 'D1 not configured' }, { status: 503, headers: NO_STORE });
  }

  try {
    const body = await request.json();
    const action = String(body?.action || '');

    if (action === 'unblock_ip' && typeof body.ip === 'string' && body.ip.trim()) {
      const ip = body.ip.trim();
      await env.DB.prepare('DELETE FROM auth_attempts WHERE ip = ?').bind(ip).run();
      await logSecurityEvent(request, env, 'ip_unblocked', `IP ${ip} manuell entsperrt`);
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    if (action === 'clear_attempts') {
      await env.DB.prepare('DELETE FROM auth_attempts').run();
      await logSecurityEvent(request, env, 'attempts_cleared', 'Alle IP-Sperren zurückgesetzt');
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    if (action === 'clear_logs') {
      await ensureSecurityEventsTable(env.DB);
      await env.DB.prepare('DELETE FROM security_events').run();
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    return Response.json({ ok: false, error: 'Unknown action' }, { status: 400, headers: NO_STORE });
  } catch {
    return Response.json({ ok: false, error: 'Invalid request' }, { status: 400, headers: NO_STORE });
  }
}
