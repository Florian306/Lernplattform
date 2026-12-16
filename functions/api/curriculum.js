// Cloudflare Pages Function: GET /api/curriculum
// Lightweight endpoint returning only subjects + chapter metadata (no blocks) for instant startpage load.

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return Response.json({ ok: false, reason: 'no_db_binding' }, { status: 200 });
  }

  try {
    const [subjRes, lessRes, glosRes] = await env.DB.batch([
      env.DB.prepare('SELECT id, title, description, sort_order FROM subjects ORDER BY sort_order ASC'),
      env.DB.prepare(
        "SELECT id, subject_id, section, chapter_number, title, points, status, locked, sort_order FROM lessons WHERE status NOT IN ('draft', 'trash') AND (COALESCE(publish_at, '') = '' OR publish_at <= ?) ORDER BY sort_order ASC"
      ).bind(new Date().toISOString().slice(0, 16)),
      env.DB.prepare("SELECT value FROM app_settings WHERE key = 'glossary'")
    ]);

    const subjectRows = subjRes.results || [];
    if (subjectRows.length === 0) {
      return Response.json({ ok: true, data: null }, { status: 200 });
    }

    const subjectMap = new Map();
    const subjects = subjectRows.map((s) => {
      const obj = { id: s.id, title: s.title, description: s.description || '', chapters: [] };
      subjectMap.set(s.id, obj);
      return obj;
    });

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
          file: `cms://${l.id}`
        });
      }
    });

    let glossary = [];
    try {
      const gRow = (glosRes.results || [])[0];
      if (gRow && gRow.value) {
        const parsed = JSON.parse(gRow.value);
        if (Array.isArray(parsed)) glossary = parsed;
      }
    } catch { /* ignore */ }

    return Response.json(
      { ok: true, data: { subjects, glossary } },
      {
        status: 200,
        headers: { 'Cache-Control': 'public, max-age=15, stale-while-revalidate=60' }
      }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message }, { status: 200 });
  }
}
