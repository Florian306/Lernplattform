export async function onRequestGet({ request, env }) {
  const authRequired = Boolean(env.ADMIN_PASSWORD);
  if (!authRequired) {
    return Response.json({ ok: true, authenticated: true, authRequired: false }, { status: 200 });
  }

  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const authenticated = Boolean(token && token === env.ADMIN_PASSWORD);

  return Response.json({ ok: true, authenticated, authRequired: true }, { status: 200 });
}

export async function onRequestPost({ request, env }) {
  const authRequired = Boolean(env.ADMIN_PASSWORD);
  if (!authRequired) {
    return Response.json({ ok: true, authenticated: true, authRequired: false }, { status: 200 });
  }

  try {
    const body = await request.json();
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (!password || password !== env.ADMIN_PASSWORD) {
      return Response.json({ ok: false, error: 'Falsches Passwort' }, { status: 401 });
    }
    return Response.json({ ok: true, authenticated: true, authRequired: true }, { status: 200 });
  } catch {
    return Response.json({ ok: false, error: 'Ungültige Anfrage' }, { status: 400 });
  }
}
