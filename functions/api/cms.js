// Cloudflare Pages Function: GET / POST /api/cms backed by D1 binding `DB`

async function ensureTable(db) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS cms_state (id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL)'
    )
    .run();
}

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return Response.json({ ok: false, reason: 'no_db_binding' }, { status: 200 });
  }

  try {
    await ensureTable(env.DB);
    const row = await env.DB.prepare('SELECT payload, updated_at FROM cms_state WHERE id = ?')
      .bind('main')
      .first();

    if (!row) {
      return Response.json({ ok: true, data: null }, { status: 200 });
    }

    return Response.json(
      { ok: true, data: JSON.parse(row.payload), updatedAt: row.updated_at },
      { status: 200 }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return Response.json({ ok: false, error: 'D1 binding DB not configured' }, { status: 503 });
  }

  // Optional admin password protection via Cloudflare Pages Environment Variable `ADMIN_PASSWORD`
  if (env.ADMIN_PASSWORD) {
    const authHeader = request.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token || token !== env.ADMIN_PASSWORD) {
      return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }
  }

  try {
    const body = await request.json();
    if (!body || !Array.isArray(body.subjects)) {
      return Response.json({ ok: false, error: 'Invalid CMS payload' }, { status: 400 });
    }

    await ensureTable(env.DB);
    const now = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO cms_state (id, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at'
    )
      .bind('main', JSON.stringify(body), now)
      .run();

    return Response.json({ ok: true, updatedAt: now }, { status: 200 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}
