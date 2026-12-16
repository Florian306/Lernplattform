(() => {
  'use strict';

  window.KompendiumBlocks = window.KompendiumBlocks || {};

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readProgressStats() {
    let points = 0;
    let completedCount = 0;
    try {
      const raw = localStorage.getItem('kompendium_progress_v1');
      if (raw) {
        const p = JSON.parse(raw);
        if (typeof p.points === 'number') points = p.points;
        if (Array.isArray(p.completedLessons)) completedCount = p.completedLessons.length;
      }
    } catch { /* ignore */ }
    return { points, completedCount };
  }

  function launchConfetti() {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }

    const colors = ['#1D4ED8', '#3B82F6', '#0D9488', '#16A34A', '#F59E0B', '#6366F1'];
    const pieces = Array.from({ length: 85 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.35 + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 9,
      vy: -Math.random() * 9 - 3,
      size: 5 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    const tick = () => {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const alpha = frame > 110 ? Math.max(0, 1 - (frame - 110) / 40) : 1;
      ctx.globalAlpha = alpha;
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      if (frame < 150) requestAnimationFrame(tick);
      else canvas.remove();
    };
    requestAnimationFrame(tick);
  }

  function printCertificate({ learnerName, courseTitle, issuer, points }) {
    const today = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' });
    const win = window.open('', '_blank', 'width=900,height=650');
    if (!win) return;
    win.document.write(`<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Teilnahmezertifikat — ${escapeHtml(courseTitle)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 36px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F1F5F9; color: #0F172A; display: flex; justify-content: center; }
    .cert { width: 100%; max-width: 780px; background: #FFFFFF; border: 2px solid #1D4ED8; border-radius: 18px; padding: 48px 54px; text-align: center; box-shadow: 0 12px 36px rgba(15,23,42,0.08); position: relative; }
    .cert::before { content: ''; position: absolute; inset: 10px; border: 1px solid #BFDBFE; border-radius: 12px; pointer-events: none; }
    .badge { display: inline-block; padding: 6px 16px; border-radius: 999px; background: #EFF6FF; color: #1D4ED8; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 18px; }
    h1 { margin: 0 0 8px; font-size: 30px; color: #0F172A; }
    .sub { margin: 0 0 28px; color: #64748B; font-size: 15px; }
    .name { font-size: 28px; font-weight: 700; color: #1D4ED8; margin: 10px 0 22px; padding-bottom: 10px; border-bottom: 2px solid #E2E8F0; display: inline-block; min-width: 280px; }
    .course { font-size: 20px; font-weight: 700; color: #0F172A; margin: 12px 0 26px; }
    .meta { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 18px; border-top: 1px solid #E2E8F0; font-size: 13px; color: #64748B; }
    @media print { body { background: #fff; padding: 0; } .cert { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="cert">
    <div class="badge">Teilnahmezertifikat</div>
    <h1>Erfolgreich abgeschlossen</h1>
    <p class="sub">Hiermit wird bestätigt, dass</p>
    <div class="name">${escapeHtml(learnerName || 'Teilnehmende Person')}</div>
    <p class="sub" style="margin-bottom:6px;">den folgenden Kurs erfolgreich absolviert hat:</p>
    <div class="course">${escapeHtml(courseTitle)}</div>
    <p class="sub">Gesammelte Lernpunkte: <strong>${points} Punkte</strong></p>
    <div class="meta">
      <span>Ausgestellt am ${escapeHtml(today)}</span>
      <span>${escapeHtml(issuer || 'Campus Lernplattform')}</span>
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    win.document.close();
  }

  window.KompendiumBlocks.course_complete = {
    label: 'Kursabschluss',
    defaultBlock() {
      return {
        type: 'course_complete',
        title: 'Herzlichen Glückwunsch! Kurs abgeschlossen',
        courseTitle: '',
        message: 'Du hast alle Lerneinheiten dieses Kurses erfolgreich durchgearbeitet. Starke Leistung!',
        takeaways: 'Zentrale Grundlagen sicher verstanden\nPraxisnahe Aufgaben selbstständig gelöst\nWissen erfolgreich gefestigt',
        enableCertificate: true,
        issuer: 'Campus Lernplattform'
      };
    },

    renderPlayer(block) {
      const stats = readProgressStats();
      const wrap = document.createElement('div');
      wrap.className = 'cc-card';
      wrap.style.cssText =
        'position:relative;overflow:hidden;padding:2rem 1.8rem;border-radius:18px;background:linear-gradient(145deg,#FFFFFF 0%,#EFF6FF 100%);border:1.5px solid #BFDBFE;box-shadow:0 10px 30px rgba(29,78,216,0.08);text-align:center;';

      const trophy = document.createElement('div');
      trophy.style.cssText =
        'width:60px;height:60px;margin:0 auto 0.9rem;border-radius:16px;background:#1D4ED8;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:1.75rem;box-shadow:0 8px 20px rgba(29,78,216,0.25);';
      trophy.textContent = '🏆';

      const pill = document.createElement('div');
      pill.style.cssText =
        'display:inline-block;padding:0.2rem 0.7rem;border-radius:999px;background:#DBEAFE;color:#1E40AF;font-size:0.72rem;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;margin-bottom:0.55rem;';
      pill.textContent = 'Kurs abgeschlossen';

      const h = document.createElement('h3');
      h.style.cssText = 'margin:0 0 0.55rem;font-size:1.35rem;font-weight:700;color:#0F172A;';
      h.textContent = block.title || 'Herzlichen Glückwunsch! Kurs abgeschlossen';

      const msg = document.createElement('p');
      msg.style.cssText = 'margin:0 auto 1.25rem;max-width:540px;font-size:0.95rem;line-height:1.6;color:#475569;';
      msg.textContent = block.message || '';

      wrap.append(trophy, pill, h, msg);

      // Stats strip
      const statRow = document.createElement('div');
      statRow.style.cssText = 'display:flex;justify-content:center;gap:0.75rem;flex-wrap:wrap;margin-bottom:1.25rem;';
      statRow.innerHTML = `
        <div style="min-width:130px;padding:0.6rem 0.9rem;background:#FFFFFF;border:1px solid #DCE3EC;border-radius:12px;">
          <strong style="display:block;font-size:1.15rem;color:#1D4ED8;">${stats.points}</strong>
          <span style="font-size:0.74rem;color:#64748B;font-weight:600;">Gesammelte Punkte</span>
        </div>
        <div style="min-width:130px;padding:0.6rem 0.9rem;background:#FFFFFF;border:1px solid #DCE3EC;border-radius:12px;">
          <strong style="display:block;font-size:1.15rem;color:#0F766E;">${Math.max(1, stats.completedCount)}</strong>
          <span style="font-size:0.74rem;color:#64748B;font-weight:600;">Abgeschlossene Kapitel</span>
        </div>
      `;
      wrap.appendChild(statRow);

      // Takeaways list
      const items = String(block.takeaways || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length) {
        const box = document.createElement('div');
        box.style.cssText =
          'max-width:520px;margin:0 auto 1.35rem;padding:1rem 1.2rem;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:13px;text-align:left;';
        box.innerHTML = `<div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#64748B;margin-bottom:0.55rem;">Das hast du erreicht</div>`;
        const ul = document.createElement('ul');
        ul.style.cssText = 'margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:0.4rem;';
        items.forEach((it) => {
          const li = document.createElement('li');
          li.style.cssText = 'display:flex;align-items:flex-start;gap:0.5rem;font-size:0.88rem;color:#1E293B;line-height:1.45;';
          li.innerHTML = `<span style="color:#16A34A;font-weight:700;">✓</span><span>${escapeHtml(it)}</span>`;
          ul.appendChild(li);
        });
        box.appendChild(ul);
        wrap.appendChild(box);
      }

      // Optional certificate box
      if (block.enableCertificate !== false) {
        const certWrap = document.createElement('div');
        certWrap.style.cssText =
          'max-width:520px;margin:0 auto 1.15rem;padding:0.85rem 1rem;background:#FFFFFF;border:1px solid #DCE3EC;border-radius:12px;display:flex;gap:0.55rem;flex-wrap:wrap;align-items:center;justify-content:center;';

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.placeholder = 'Dein Name für das Zertifikat …';
        nameInput.style.cssText =
          'flex:1 1 200px;padding:0.5rem 0.75rem;border:1px solid #CBD5E1;border-radius:9px;font-size:0.86rem;';

        const certBtn = document.createElement('button');
        certBtn.type = 'button';
        certBtn.className = 'btn-primary';
        certBtn.textContent = '📄 Zertifikat drucken / PDF';
        certBtn.addEventListener('click', () => {
          const courseName =
            (block.courseTitle || '').trim() ||
            (document.querySelector('.lesson-title')?.textContent || 'Kurs').trim();
          printCertificate({
            learnerName: nameInput.value.trim(),
            courseTitle: courseName,
            issuer: block.issuer || 'Campus Lernplattform',
            points: stats.points
          });
        });

        certWrap.append(nameInput, certBtn);
        wrap.appendChild(certWrap);
      }

      // Back to overview button
      const homeBtn = document.createElement('a');
      homeBtn.href = '#';
      homeBtn.className = 'btn-secondary';
      homeBtn.textContent = '← Zurück zur Kursübersicht';
      homeBtn.style.cssText = 'display:inline-flex;align-items:center;text-decoration:none;';
      wrap.appendChild(homeBtn);

      // Trigger subtle confetti once when card scrolls into view
      if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              obs.disconnect();
              launchConfetti();
            }
          },
          { threshold: 0.35 }
        );
        obs.observe(wrap);
      }

      return wrap;
    },

    renderEditor(card, block, helpers) {
      card.appendChild(
        helpers.createInputField('Glückwunsch-Überschrift', block.title || '', (v) => (block.title = v), 'Herzlichen Glückwunsch! Kurs abgeschlossen')
      );
      card.appendChild(
        helpers.createInputField('Kursname (für Zertifikat, optional)', block.courseTitle || '', (v) => (block.courseTitle = v), 'z. B. Schutzkonzepte in der OGS')
      );
      card.appendChild(
        helpers.createTextareaField('Abschlussnachricht', block.message || '', (v) => (block.message = v), 'Persönliche Nachricht am Ende des Kurses …', 3)
      );
      card.appendChild(
        helpers.createTextareaField('Das hast du erreicht (1 Punkt pro Zeile)', block.takeaways || '', (v) => (block.takeaways = v), 'Punkt 1\nPunkt 2\nPunkt 3', 3)
      );

      const certRow = document.createElement('label');
      certRow.style.cssText = 'display:flex;align-items:center;gap:0.5rem;font-size:0.84rem;font-weight:600;color:#334155;margin:0.5rem 0;';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = block.enableCertificate !== false;
      chk.addEventListener('change', () => {
        block.enableCertificate = chk.checked;
        helpers.scheduleAutoSave();
      });
      certRow.append(chk, document.createTextNode('Teilnahmezertifikat zum Drucken / PDF anbieten'));
      card.appendChild(certRow);

      card.appendChild(
        helpers.createInputField('Aussteller auf dem Zertifikat', block.issuer || 'Campus Lernplattform', (v) => (block.issuer = v), 'Campus Lernplattform')
      );
    }
  };
})();
