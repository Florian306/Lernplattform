import { verifyAdminRequest, verifySameOrigin, sanitizeDeep } from './_security.js';

const NO_STORE = { 'Cache-Control': 'no-store' };
const ID_RE = /^[a-zA-Z0-9_:-]{1,120}$/;

async function ensureAnalyticsTables(db) {
  await db.batch([
    db.prepare(
      'CREATE TABLE IF NOT EXISTS analytics_lessons (lesson_id TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, completions INTEGER NOT NULL DEFAULT 0, total_time_sec INTEGER NOT NULL DEFAULT 0, time_samples INTEGER NOT NULL DEFAULT 0, total_scroll_pct INTEGER NOT NULL DEFAULT 0, scroll_samples INTEGER NOT NULL DEFAULT 0)'
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS analytics_blocks (block_key TEXT PRIMARY KEY, lesson_id TEXT NOT NULL, block_type TEXT NOT NULL DEFAULT "", attempts INTEGER NOT NULL DEFAULT 0, solves INTEGER NOT NULL DEFAULT 0)'
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS analytics_daily (day TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, completions INTEGER NOT NULL DEFAULT 0)'
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS analytics_levels (level_key TEXT PRIMARY KEY, hits INTEGER NOT NULL DEFAULT 0)'
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS analytics_eval (id INTEGER PRIMARY KEY AUTOINCREMENT, lesson_id TEXT NOT NULL, clarity INTEGER NOT NULL, relevance INTEGER NOT NULL, pacing INTEGER NOT NULL, gain INTEGER NOT NULL, comment TEXT NOT NULL DEFAULT "", created_at TEXT NOT NULL)'
    )
  ]);
}

function clampInt(val, min, max) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request)) {
    return Response.json({ ok: false, error: 'Forbidden origin' }, { status: 403, headers: NO_STORE });
  }
  if (!env.DB) {
    return Response.json({ ok: true, skipped: 'no_db' }, { status: 200, headers: NO_STORE });
  }

  try {
    const raw = await request.json();
    const body = sanitizeDeep(raw);
    const type = String(body?.type || '');
    const today = new Date().toISOString().slice(0, 10);

    await ensureAnalyticsTables(env.DB);

    if (type === 'view') {
      const lessonId = String(body.lessonId || '').trim();
      if (!ID_RE.test(lessonId)) return Response.json({ ok: false }, { status: 400, headers: NO_STORE });
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO analytics_lessons (lesson_id, views) VALUES (?, 1) ON CONFLICT(lesson_id) DO UPDATE SET views = views + 1'
        ).bind(lessonId),
        env.DB.prepare(
          'INSERT INTO analytics_daily (day, views) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET views = views + 1'
        ).bind(today)
      ]);
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    if (type === 'complete') {
      const lessonId = String(body.lessonId || '').trim();
      if (!ID_RE.test(lessonId)) return Response.json({ ok: false }, { status: 400, headers: NO_STORE });
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO analytics_lessons (lesson_id, completions) VALUES (?, 1) ON CONFLICT(lesson_id) DO UPDATE SET completions = completions + 1'
        ).bind(lessonId),
        env.DB.prepare(
          'INSERT INTO analytics_daily (day, completions) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET completions = completions + 1'
        ).bind(today)
      ]);
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    if (type === 'engage') {
      const lessonId = String(body.lessonId || '').trim();
      if (!ID_RE.test(lessonId)) return Response.json({ ok: false }, { status: 400, headers: NO_STORE });
      const sec = clampInt(body.seconds, 1, 3600);
      const scroll = clampInt(body.scrollPct, 0, 100);
      await env.DB.prepare(
        'INSERT INTO analytics_lessons (lesson_id, total_time_sec, time_samples, total_scroll_pct, scroll_samples) VALUES (?, ?, 1, ?, 1) ON CONFLICT(lesson_id) DO UPDATE SET total_time_sec = total_time_sec + excluded.total_time_sec, time_samples = time_samples + 1, total_scroll_pct = total_scroll_pct + excluded.total_scroll_pct, scroll_samples = scroll_samples + 1'
      )
        .bind(lessonId, sec, scroll)
        .run();
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    if (type === 'block_attempt' || type === 'block_solve') {
      const blockKey = String(body.blockKey || '').trim();
      const lessonId = String(body.lessonId || '').trim();
      const blockType = String(body.blockType || '').trim().slice(0, 40);
      if (!ID_RE.test(blockKey) || !ID_RE.test(lessonId)) {
        return Response.json({ ok: false }, { status: 400, headers: NO_STORE });
      }
      const incAttempt = 1;
      const incSolve = type === 'block_solve' ? 1 : 0;
      await env.DB.prepare(
        'INSERT INTO analytics_blocks (block_key, lesson_id, block_type, attempts, solves) VALUES (?, ?, ?, ?, ?) ON CONFLICT(block_key) DO UPDATE SET attempts = attempts + excluded.attempts, solves = solves + excluded.solves'
      )
        .bind(blockKey, lessonId, blockType, incAttempt, incSolve)
        .run();
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    if (type === 'level') {
      const lvl = String(body.level || '').trim();
      if (!['basis', 'anwendung', 'vertiefung'].includes(lvl)) {
        return Response.json({ ok: false }, { status: 400, headers: NO_STORE });
      }
      await env.DB.prepare(
        'INSERT INTO analytics_levels (level_key, hits) VALUES (?, 1) ON CONFLICT(level_key) DO UPDATE SET hits = hits + 1'
      )
        .bind(lvl)
        .run();
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    if (type === 'eval') {
      const lessonId = String(body.lessonId || '').trim();
      if (!ID_RE.test(lessonId)) return Response.json({ ok: false }, { status: 400, headers: NO_STORE });
      const clarity = clampInt(body.clarity, 1, 5);
      const relevance = clampInt(body.relevance, 1, 5);
      const pacing = clampInt(body.pacing, 1, 5);
      const gain = clampInt(body.gain, 1, 5);
      const comment = String(body.comment || '').trim().slice(0, 400);
      const now = new Date().toISOString();
      await env.DB.prepare(
        'INSERT INTO analytics_eval (lesson_id, clarity, relevance, pacing, gain, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(lessonId, clarity, relevance, pacing, gain, comment, now)
        .run();
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    return Response.json({ ok: false, error: 'Unknown event type' }, { status: 400, headers: NO_STORE });
  } catch {
    return Response.json({ ok: false, error: 'Invalid payload' }, { status: 400, headers: NO_STORE });
  }
}

export async function onRequestGet({ request, env }) {
  const { authenticated } = await verifyAdminRequest(request, env);
  if (!authenticated) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers: NO_STORE });
  }
  if (!env.DB) {
    return Response.json({ ok: false, error: 'D1 not configured' }, { status: 503, headers: NO_STORE });
  }

  try {
    await ensureAnalyticsTables(env.DB);
    const [lessRes, blkRes, dailyRes, lvlRes, evalRes] = await env.DB.batch([
      env.DB.prepare('SELECT * FROM analytics_lessons ORDER BY views DESC'),
      env.DB.prepare('SELECT * FROM analytics_blocks ORDER BY attempts DESC LIMIT 100'),
      env.DB.prepare('SELECT day, views, completions FROM analytics_daily ORDER BY day DESC LIMIT 14'),
      env.DB.prepare('SELECT level_key, hits FROM analytics_levels'),
      env.DB.prepare('SELECT id, lesson_id, clarity, relevance, pacing, gain, comment, created_at FROM analytics_eval ORDER BY id DESC LIMIT 100')
    ]);

    return Response.json(
      {
        ok: true,
        lessons: lessRes.results || [],
        blocks: blkRes.results || [],
        daily: (dailyRes.results || []).reverse(),
        levels: lvlRes.results || [],
        evaluations: evalRes.results || []
      },
      { status: 200, headers: NO_STORE }
    );
  } catch {
    return Response.json({ ok: false, error: 'Internal server error' }, { status: 500, headers: NO_STORE });
  }
}

export async function onRequestDelete({ request, env }) {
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
    await ensureAnalyticsTables(env.DB);
    const url = new URL(request.url);
    const evalId = url.searchParams.get('evalId');
    if (evalId && /^\d+$/.test(evalId)) {
      await env.DB.prepare('DELETE FROM analytics_eval WHERE id = ?').bind(Number(evalId)).run();
      return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
    }

    await env.DB.batch([
      env.DB.prepare('DELETE FROM analytics_lessons'),
      env.DB.prepare('DELETE FROM analytics_blocks'),
      env.DB.prepare('DELETE FROM analytics_daily'),
      env.DB.prepare('DELETE FROM analytics_levels'),
      env.DB.prepare('DELETE FROM analytics_eval')
    ]);
    return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch {
    return Response.json({ ok: false, error: 'Internal server error' }, { status: 500, headers: NO_STORE });
  }
}
