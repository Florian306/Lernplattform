import { verifyAdminRequest, verifySameOrigin } from './_security.js';

const NO_STORE = { 'Cache-Control': 'no-store' };
const ID_RE = /^[a-zA-Z0-9_-]{1,120}$/;

async function ensureSnapshotsTable(db) {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS lesson_snapshots (id INTEGER PRIMARY KEY AUTOINCREMENT, lesson_id TEXT NOT NULL, title TEXT NOT NULL DEFAULT "", block_count INTEGER NOT NULL DEFAULT 0, snapshot_json TEXT NOT NULL, created_at TEXT NOT NULL)'
    )
    .run();
}

export async function onRequestGet({ request, env }) {
  const { authenticated } = await verifyAdminRequest(request, env);
  if (!authenticated) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers: NO_STORE });
  }
  if (!env.DB) {
    return Response.json({ ok: false, error: 'D1 not configured' }, { status: 503, headers: NO_STORE });
  }

  const url = new URL(request.url);
  const lessonId = (url.searchParams.get('lessonId') || '').trim();
  const snapId = url.searchParams.get('id');

  try {
    await ensureSnapshotsTable(env.DB);
    if (snapId && /^\d+$/.test(snapId)) {
      const row = await env.DB.prepare('SELECT id, lesson_id, title, snapshot_json, created_at FROM lesson_snapshots WHERE id = ?')
        .bind(Number(snapId))
        .first();
      if (!row) return Response.json({ ok: false, error: 'Not found' }, { status: 404, headers: NO_STORE });
      return Response.json({ ok: true, snapshot: JSON.parse(row.snapshot_json), meta: { id: row.id, created_at: row.created_at } }, { status: 200, headers: NO_STORE });
    }

    if (!ID_RE.test(lessonId)) {
      return Response.json({ ok: false, error: 'Invalid lessonId' }, { status: 400, headers: NO_STORE });
    }

    const res = await env.DB.prepare(
      'SELECT id, lesson_id, title, block_count, created_at FROM lesson_snapshots WHERE lesson_id = ? ORDER BY id DESC LIMIT 20'
    )
      .bind(lessonId)
      .all();

    return Response.json({ ok: true, snapshots: res.results || [] }, { status: 200, headers: NO_STORE });
  } catch {
    return Response.json({ ok: false, error: 'Internal server error' }, { status: 500, headers: NO_STORE });
  }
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
    return Response.json({ ok: true, skipped: 'no_db' }, { status: 200, headers: NO_STORE });
  }

  try {
    const body = await request.json();
    const lessonId = String(body?.lessonId || '').trim();
    const lesson = body?.lesson;
    if (!ID_RE.test(lessonId) || !lesson || typeof lesson !== 'object') {
      return Response.json({ ok: false, error: 'Invalid payload' }, { status: 400, headers: NO_STORE });
    }

    await ensureSnapshotsTable(env.DB);
    const levels = lesson.levels || {};
    const blockCount = Object.values(levels).reduce(
      (sum, lvl) => sum + (Array.isArray(lvl?.blocks) ? lvl.blocks.length : 0),
      0
    );
    const now = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO lesson_snapshots (lesson_id, title, block_count, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(lessonId, String(lesson.title || '').slice(0, 160), blockCount, JSON.stringify(lesson), now)
      .run();

    // Keep max 20 snapshots per lesson
    await env.DB.prepare(
      'DELETE FROM lesson_snapshots WHERE lesson_id = ? AND id NOT IN (SELECT id FROM lesson_snapshots WHERE lesson_id = ? ORDER BY id DESC LIMIT 20)'
    )
      .bind(lessonId, lessonId)
      .run();

    return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch {
    return Response.json({ ok: false, error: 'Internal server error' }, { status: 500, headers: NO_STORE });
  }
}
