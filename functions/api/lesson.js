import {
  verifyAdminRequest,
  verifySameOrigin,
  sanitizeDeep,
  enforceBodyLimit,
  logSecurityEvent,
  getSecurityConfig,
  isIpBanned,
  addThreatScore
} from './_security.js';

const NO_STORE = { 'Cache-Control': 'no-store' };

// Cloudflare Pages Function: GET / POST /api/lesson
// Loads or updates a single lesson (levels + blocks) without touching the rest of the database.

function htmlToMarkdownLight(raw) {
  if (typeof raw !== 'string') return '';
  let s = raw;
  s = s.replace(/<(b|strong)\b[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
  s = s.replace(/<(i|em)\b[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');
  s = s.replace(/<u\b[^>]*>([\s\S]*?)<\/u>/gi, '__$1__');
  s = s.replace(/<(s|strike|del)\b[^>]*>([\s\S]*?)<\/\1>/gi, '~~$2~~');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/(div|p|li)>/gi, '\n');
  s = s.replace(/<[^>]+>/g, '');
  s = s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"');
  return s.replace(/\n{3,}/g, '\n\n').trim();
}

function sanitizeBlockForDb(block) {
  const clean = { ...block };
  if (clean.html) {
    clean.text = htmlToMarkdownLight(clean.html);
    delete clean.html;
  } else if (typeof clean.text === 'string' && /<[a-z][\s\S]*>/i.test(clean.text)) {
    clean.text = htmlToMarkdownLight(clean.text);
  }
  if (clean.leftHtml) {
    clean.left = htmlToMarkdownLight(clean.leftHtml);
    delete clean.leftHtml;
  }
  if (clean.rightHtml) {
    clean.right = htmlToMarkdownLight(clean.rightHtml);
    delete clean.rightHtml;
  }
  ['itemsText', 'points', 'formulas', 'prompt', 'question', 'reflection'].forEach((k) => {
    if (typeof clean[k] === 'string' && /<[a-z][\s\S]*>/i.test(clean[k])) {
      clean[k] = htmlToMarkdownLight(clean[k]);
    }
  });
  if (Array.isArray(clean.scenes)) {
    clean.scenes = clean.scenes.map((sc) => ({
      ...sc,
      text: typeof sc.text === 'string' ? htmlToMarkdownLight(sc.text) : '',
      reflection: typeof sc.reflection === 'string' ? htmlToMarkdownLight(sc.reflection) : ''
    }));
  }

  const meta = {
    type: clean.type || 'paragraph',
    bg_color: clean.bgColor || '',
    size: clean.size || '',
    align: clean.align || 'left',
    gate_next: clean.gateNext ? 1 : 0
  };
  delete clean.type;
  delete clean.bgColor;
  delete clean.size;
  delete clean.align;
  delete clean.gateNext;
  return { meta, contentJson: JSON.stringify(clean) };
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) {
    return Response.json({ ok: false, reason: 'no_db_binding' }, { status: 200 });
  }

  const url = new URL(request.url);
  const id = (url.searchParams.get('id') || '').trim();
  if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
    if (id) await addThreatScore(request, env, 35, `Ungültige Lesson-ID (Injection-Verdacht): ${id.slice(0, 60)}`);
    return Response.json({ ok: false, error: 'Invalid lesson id' }, { status: 400 });
  }

  try {
    const [lessRes, lvlRes, blkRes] = await env.DB.batch([
      env.DB.prepare(
        "SELECT l.id, l.subject_id, l.section, l.chapter_number, l.title, l.points, l.status, l.use_levels, s.title AS subject_title FROM lessons l LEFT JOIN subjects s ON s.id = l.subject_id WHERE l.id = ? AND l.status NOT IN ('draft', 'trash') AND (COALESCE(l.publish_at, '') = '' OR l.publish_at <= ?)"
      ).bind(id, new Date().toISOString().slice(0, 16)),
      env.DB.prepare('SELECT level_key, label, summary, enabled FROM lesson_levels WHERE lesson_id = ?').bind(id),
      env.DB.prepare(
        'SELECT level_key, sort_order, type, bg_color, size, align, gate_next, content_json FROM lesson_blocks WHERE lesson_id = ? ORDER BY sort_order ASC'
      ).bind(id)
    ]);

    const row = (lessRes.results || [])[0];
    if (!row) {
      return Response.json({ ok: true, data: null }, { status: 200 });
    }

    const lesson = {
      id: row.id,
      subject: row.subject_title || '',
      chapter: `Kapitel ${row.chapter_number || ''}`,
      title: row.title,
      points: row.points,
      useLevels: row.use_levels !== 0,
      levels: {}
    };

    (lvlRes.results || []).forEach((lv) => {
      lesson.levels[lv.level_key] = {
        label: lv.label || '',
        summary: lv.summary || '',
        enabled: lv.enabled !== 0,
        blocks: []
      };
    });

    (blkRes.results || []).forEach((b) => {
      if (!lesson.levels[b.level_key]) {
        lesson.levels[b.level_key] = { label: b.level_key, summary: '', enabled: true, blocks: [] };
      }
      let content = {};
      try {
        content = JSON.parse(b.content_json || '{}');
      } catch (_) {
        content = {};
      }
      const blk = { type: b.type, ...content };
      if (b.bg_color) blk.bgColor = b.bg_color;
      if (b.size) blk.size = b.size;
      if (b.align && b.align !== 'left') blk.align = b.align;
      if (b.gate_next) blk.gateNext = true;
      lesson.levels[b.level_key].blocks.push(blk);
    });

    return Response.json(
      { ok: true, data: lesson },
      { status: 200, headers: { 'Cache-Control': 'public, max-age=15, stale-while-revalidate=60' } }
    );
  } catch {
    return Response.json({ ok: false, error: 'Internal server error' }, { status: 500, headers: NO_STORE });
  }
}

export async function onRequestPost({ request, env }) {
  if (await isIpBanned(request, env)) {
    return Response.json({ ok: false, error: 'Blocked by Smart Shield' }, { status: 403, headers: NO_STORE });
  }

  if (!verifySameOrigin(request)) {
    await logSecurityEvent(request, env, 'origin_blocked', 'POST /api/lesson von fremder Origin');
    return Response.json({ ok: false, error: 'Forbidden origin' }, { status: 403, headers: NO_STORE });
  }

  if (!enforceBodyLimit(request, 1024 * 1024)) {
    await logSecurityEvent(request, env, 'payload_blocked', 'POST /api/lesson Payload > 1 MB');
    return Response.json({ ok: false, error: 'Payload too large' }, { status: 413, headers: NO_STORE });
  }

  if (!env.DB) {
    return Response.json({ ok: false, error: 'D1 binding DB not configured' }, { status: 503, headers: NO_STORE });
  }

  const { authenticated } = await verifyAdminRequest(request, env);
  if (!authenticated) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers: NO_STORE });
  }

  const secCfg = await getSecurityConfig(env);
  if (secCfg.dbFrozen) {
    return Response.json({ ok: false, error: 'DB-Tresor aktiv (Read-Only-Modus)' }, { status: 423, headers: NO_STORE });
  }

  try {
    const rawBody = await request.json();
    const body = sanitizeDeep(rawBody);
    if (!body || !body.id || !body.lesson || !/^[a-zA-Z0-9_-]{1,120}$/.test(String(body.id))) {
      return Response.json({ ok: false, error: 'Invalid lesson payload' }, { status: 400, headers: NO_STORE });
    }

    const now = new Date().toISOString();
    const id = body.id;
    const lesson = body.lesson;
    const ch = body.chapter || {};

    const stmts = [
      env.DB.prepare('DELETE FROM lesson_blocks WHERE lesson_id = ?').bind(id),
      env.DB.prepare('DELETE FROM lesson_levels WHERE lesson_id = ?').bind(id),
      env.DB.prepare(
        'INSERT INTO lessons (id, subject_id, section, chapter_number, title, points, status, use_levels, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET subject_id=excluded.subject_id, section=excluded.section, chapter_number=excluded.chapter_number, title=excluded.title, points=excluded.points, status=excluded.status, use_levels=excluded.use_levels, updated_at=excluded.updated_at'
      ).bind(
        id,
        body.subjectId || '',
        ch.section || '',
        ch.number || '',
        lesson.title || ch.title || '',
        Number(lesson.points ?? ch.points ?? 10),
        ch.status === 'draft' ? 'draft' : 'published',
        lesson.useLevels === false ? 0 : 1,
        Number(body.sortOrder || 0),
        now
      )
    ];

    const levels = lesson.levels && typeof lesson.levels === 'object' ? lesson.levels : {};
    Object.keys(levels).forEach((lvlKey) => {
      const lvl = levels[lvlKey] || {};
      stmts.push(
        env.DB.prepare('INSERT INTO lesson_levels (lesson_id, level_key, label, summary, enabled) VALUES (?, ?, ?, ?, ?)').bind(
          id,
          lvlKey,
          lvl.label || '',
          lvl.summary || '',
          lvl.enabled === false ? 0 : 1
        )
      );
      (lvl.blocks || []).forEach((blk, bIdx) => {
        const { meta, contentJson } = sanitizeBlockForDb(blk);
        stmts.push(
          env.DB.prepare(
            'INSERT INTO lesson_blocks (id, lesson_id, level_key, sort_order, type, bg_color, size, align, gate_next, content_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          ).bind(
            `${id}__${lvlKey}__${bIdx}`,
            id,
            lvlKey,
            bIdx,
            meta.type,
            meta.bg_color,
            meta.size,
            meta.align,
            meta.gate_next,
            contentJson
          )
        );
      });
    });

    await env.DB.batch(stmts);
    return Response.json({ ok: true, updatedAt: now }, { status: 200 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}
