import {
  verifyAdminRequest,
  verifySameOrigin,
  sanitizeDeep,
  enforceBodyLimit,
  logSecurityEvent,
  getSecurityConfig,
  isIpBanned
} from './_security.js';

const NO_STORE = { 'Cache-Control': 'no-store' };

// Cloudflare Pages Function: GET / POST /api/cms
// Relational 5-table D1 storage (subjects, lessons, lesson_levels, lesson_blocks, app_settings)
// Stores clean Markdown-Light instead of raw HTML tags; auto-migrates legacy cms_state once.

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

  // Extract relational columns so content_json stays lean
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

async function ensureSchema(db) {
  await db.batch([
    db.prepare(
      'CREATE TABLE IF NOT EXISTS subjects (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT DEFAULT "", sort_order INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)'
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, subject_id TEXT NOT NULL, section TEXT DEFAULT "", chapter_number TEXT DEFAULT "", title TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 10, status TEXT NOT NULL DEFAULT "published", locked INTEGER NOT NULL DEFAULT 0, use_levels INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)'
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS lesson_levels (lesson_id TEXT NOT NULL, level_key TEXT NOT NULL, label TEXT DEFAULT "", summary TEXT DEFAULT "", enabled INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (lesson_id, level_key))'
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS lesson_blocks (id TEXT PRIMARY KEY, lesson_id TEXT NOT NULL, level_key TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0, type TEXT NOT NULL, bg_color TEXT DEFAULT "", size TEXT DEFAULT "", align TEXT DEFAULT "left", gate_next INTEGER NOT NULL DEFAULT 0, content_json TEXT NOT NULL)'
    ),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)'
    )
  ]);
  // Add locked column on existing D1 tables if missing
  try {
    await db.prepare('ALTER TABLE lessons ADD COLUMN locked INTEGER NOT NULL DEFAULT 0').run();
  } catch (_) { /* column already exists */ }
  try {
    await db.prepare("ALTER TABLE lessons ADD COLUMN publish_at TEXT NOT NULL DEFAULT ''").run();
  } catch (_) { /* column already exists */ }
}

async function writeRelationalCms(db, body, now) {
  const stmts = [
    db.prepare('DELETE FROM lesson_blocks'),
    db.prepare('DELETE FROM lesson_levels'),
    db.prepare('DELETE FROM lessons'),
    db.prepare('DELETE FROM subjects')
  ];

  const subjects = Array.isArray(body.subjects) ? body.subjects : [];
  const lessonsMap = body.lessons && typeof body.lessons === 'object' ? body.lessons : {};

  subjects.forEach((subj, sIdx) => {
    stmts.push(
      db
        .prepare('INSERT INTO subjects (id, title, description, sort_order, updated_at) VALUES (?, ?, ?, ?, ?)')
        .bind(subj.id, subj.title || '', subj.description || '', sIdx, now)
    );

    const chapters = Array.isArray(subj.chapters) ? subj.chapters : [];
    chapters.forEach((ch, cIdx) => {
      const lessonObj = lessonsMap[ch.id] || {};
      const useLevels = lessonObj.useLevels === false ? 0 : 1;
      const status = ch.status === 'draft' ? 'draft' : 'published';
      const locked = ch.locked ? 1 : 0;

      stmts.push(
        db
          .prepare(
            'INSERT INTO lessons (id, subject_id, section, chapter_number, title, points, status, locked, publish_at, use_levels, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(
            ch.id,
            subj.id,
            ch.section || '',
            ch.number || '',
            ch.title || lessonObj.title || '',
            Number(ch.points ?? lessonObj.points ?? 10),
            status,
            locked,
            ch.publishAt || '',
            useLevels,
            cIdx,
            now
          )
      );

      const levels = lessonObj.levels && typeof lessonObj.levels === 'object' ? lessonObj.levels : {};
      Object.keys(levels).forEach((lvlKey) => {
        const lvl = levels[lvlKey] || {};
        stmts.push(
          db
            .prepare(
              'INSERT INTO lesson_levels (lesson_id, level_key, label, summary, enabled) VALUES (?, ?, ?, ?, ?)'
            )
            .bind(
              ch.id,
              lvlKey,
              lvl.label || '',
              lvl.summary || '',
              lvl.enabled === false ? 0 : 1
            )
        );

        const blocks = Array.isArray(lvl.blocks) ? lvl.blocks : [];
        blocks.forEach((blk, bIdx) => {
          const { meta, contentJson } = sanitizeBlockForDb(blk);
          const blkId = `${ch.id}__${lvlKey}__${bIdx}`;
          stmts.push(
            db
              .prepare(
                'INSERT INTO lesson_blocks (id, lesson_id, level_key, sort_order, type, bg_color, size, align, gate_next, content_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
              )
              .bind(
                blkId,
                ch.id,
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
    });
  });

  if (Array.isArray(body.enabledH5PModules)) {
    stmts.push(
      db
        .prepare(
          'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
        )
        .bind('enabled_h5p_modules', JSON.stringify(body.enabledH5PModules), now)
    );
  }
  if (Array.isArray(body.glossary)) {
    stmts.push(
      db
        .prepare(
          'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
        )
        .bind('glossary', JSON.stringify(body.glossary), now)
    );
  }

  await db.batch(stmts);
}

async function readRelationalCms(db) {
  const [subjRes, lessRes, lvlRes, blkRes, setRes] = await db.batch([
    db.prepare('SELECT id, title, description, sort_order, updated_at FROM subjects ORDER BY sort_order ASC'),
    db.prepare('SELECT id, subject_id, section, chapter_number, title, points, status, locked, publish_at, use_levels, sort_order FROM lessons ORDER BY sort_order ASC'),
    db.prepare('SELECT lesson_id, level_key, label, summary, enabled FROM lesson_levels'),
    db.prepare('SELECT lesson_id, level_key, sort_order, type, bg_color, size, align, gate_next, content_json FROM lesson_blocks ORDER BY sort_order ASC'),
    db.prepare('SELECT key, value, updated_at FROM app_settings')
  ]);

  const subjectRows = subjRes.results || [];
  if (subjectRows.length === 0) return null;

  const subjectMap = new Map();
  const subjects = subjectRows.map((s) => {
    const obj = { id: s.id, title: s.title, description: s.description || '', chapters: [] };
    subjectMap.set(s.id, obj);
    return obj;
  });

  const lessons = {};
  (lessRes.results || []).forEach((l) => {
    const subj = subjectMap.get(l.subject_id);
    if (subj) {
      subj.chapters.push({
        id: l.id,
        section: l.section || '',
        number: l.chapter_number || '',
        title: l.title,
        points: l.points,
        status: l.status || 'published',
        locked: l.locked === 1,
        publishAt: l.publish_at || '',
        file: `cms://${l.id}`
      });
    }
    lessons[l.id] = {
      id: l.id,
      subject: subj ? subj.title : '',
      chapter: `Kapitel ${l.chapter_number || ''}`,
      title: l.title,
      points: l.points,
      useLevels: l.use_levels !== 0,
      levels: {}
    };
  });

  (lvlRes.results || []).forEach((lv) => {
    if (!lessons[lv.lesson_id]) return;
    lessons[lv.lesson_id].levels[lv.level_key] = {
      label: lv.label || '',
      summary: lv.summary || '',
      enabled: lv.enabled !== 0,
      blocks: []
    };
  });

  (blkRes.results || []).forEach((b) => {
    const lesson = lessons[b.lesson_id];
    if (!lesson) return;
    if (!lesson.levels[b.level_key]) {
      lesson.levels[b.level_key] = { label: b.level_key, summary: '', enabled: true, blocks: [] };
    }
    let content = {};
    try {
      content = JSON.parse(b.content_json || '{}');
    } catch (_) {
      content = {};
    }
    const blockObj = {
      type: b.type,
      ...content
    };
    if (b.bg_color) blockObj.bgColor = b.bg_color;
    if (b.size) blockObj.size = b.size;
    if (b.align && b.align !== 'left') blockObj.align = b.align;
    if (b.gate_next) blockObj.gateNext = true;

    lesson.levels[b.level_key].blocks.push(blockObj);
  });

  let enabledH5PModules = null;
  let glossary = [];
  let updatedAt = subjectRows[0]?.updated_at || null;
  (setRes.results || []).forEach((row) => {
    if (row.key === 'enabled_h5p_modules') {
      try {
        enabledH5PModules = JSON.parse(row.value);
      } catch (_) { /* ignore */ }
      if (row.updated_at) updatedAt = row.updated_at;
    } else if (row.key === 'glossary') {
      try {
        const g = JSON.parse(row.value);
        if (Array.isArray(g)) glossary = g;
      } catch (_) { /* ignore */ }
    }
  });

  return {
    data: {
      subjects,
      lessons,
      glossary,
      ...(Array.isArray(enabledH5PModules) ? { enabledH5PModules } : {})
    },
    updatedAt
  };
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) {
    return Response.json({ ok: false, reason: 'no_db_binding' }, { status: 200 });
  }

  const { authenticated } = await verifyAdminRequest(request, env);
  if (!authenticated) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers: NO_STORE });
  }

  try {
    await ensureSchema(env.DB);
    let result = await readRelationalCms(env.DB);

    // Auto-migrate once from legacy cms_state blob if relational tables are still empty
    if (!result) {
      try {
        const legacy = await env.DB.prepare('SELECT payload, updated_at FROM cms_state WHERE id = ?')
          .bind('main')
          .first();
        if (legacy && legacy.payload) {
          const parsed = JSON.parse(legacy.payload);
          if (parsed && Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
            await writeRelationalCms(env.DB, parsed, legacy.updated_at || new Date().toISOString());
            await env.DB.prepare('DROP TABLE IF EXISTS cms_state').run();
            result = await readRelationalCms(env.DB);
          }
        }
      } catch (_) {
        // Legacy table does not exist — fresh install
      }
    }

    if (!result) {
      return Response.json({ ok: true, data: null }, { status: 200 });
    }

    return Response.json(
      { ok: true, data: result.data, updatedAt: result.updatedAt },
      { status: 200, headers: NO_STORE }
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
    await logSecurityEvent(request, env, 'origin_blocked', 'POST /api/cms von fremder Origin');
    return Response.json({ ok: false, error: 'Forbidden origin' }, { status: 403, headers: NO_STORE });
  }

  if (!enforceBodyLimit(request, 2 * 1024 * 1024)) {
    await logSecurityEvent(request, env, 'payload_blocked', 'POST /api/cms Payload > 2 MB');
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
    if (!body || !Array.isArray(body.subjects)) {
      return Response.json({ ok: false, error: 'Invalid CMS payload' }, { status: 400, headers: NO_STORE });
    }

    await ensureSchema(env.DB);
    const now = new Date().toISOString();
    await writeRelationalCms(env.DB, body, now);

    return Response.json({ ok: true, updatedAt: now }, { status: 200 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}
