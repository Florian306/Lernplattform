(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});

  registry.next_lesson = {
    label: 'Navigation: Nächste Lerneinheit',
    isExercise: false,
    defaultBlock: () => ({
      type: 'next_lesson',
      title: 'Geschafft! Weiter zur nächsten Lerneinheit',
      description: 'Schalte jetzt das nächste Kapitel frei und vertiefe dein Wissen.',
      buttonText: 'Nächste Lerneinheit öffnen →',
      targetLessonId: ''
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Überschrift', block.title || '', (v) => (block.title = v), 'z. B. Bereit für den nächsten Schritt?'));
      card.appendChild(helpers.createInputField('Kurzer Hinweistext (optional)', block.description || '', (v) => (block.description = v)));
      card.appendChild(helpers.createInputField('Button-Beschriftung', block.buttonText || '', (v) => (block.buttonText = v), 'Nächste Lerneinheit öffnen →'));

      // Grouped dropdown by subject for clean selection even with many lessons
      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Ziel-Lerneinheit (wird beim Klick freigeschaltet & geöffnet)';
      const sel = document.createElement('select');

      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = '— Automatisch nächstes Kapitel im Fach —';
      sel.appendChild(emptyOpt);

      // Read subjects from localStorage CMS state for clean optgroups
      try {
        const raw = localStorage.getItem('kompendium_cms_v1');
        const cms = raw ? JSON.parse(raw) : null;
        if (cms && Array.isArray(cms.subjects)) {
          cms.subjects.forEach((subj) => {
            if (!Array.isArray(subj.chapters) || subj.chapters.length === 0) return;
            const grp = document.createElement('optgroup');
            grp.label = subj.title;
            subj.chapters.forEach((ch) => {
              const opt = document.createElement('option');
              opt.value = ch.id;
              const numStr = (ch.number || '').trim();
              const cleanTitle = numStr
                ? String(ch.title || '').trim().replace(new RegExp(`^${numStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:[.:\\-–—]?\\s+)`, 'i'), '').trim()
                : (ch.title || '');
              opt.textContent = `${numStr ? numStr + ' ' : ''}${cleanTitle}${ch.status === 'draft' ? ' (Entwurf)' : ''}`;
              grp.appendChild(opt);
            });
            sel.appendChild(grp);
          });
        }
      } catch (_) { /* ignore */ }

      sel.value = block.targetLessonId || '';
      sel.addEventListener('change', () => {
        block.targetLessonId = sel.value;
        helpers.scheduleAutoSave();
      });
      wrap.append(lbl, sel);
      card.appendChild(wrap);
    },
    renderPlayer(block, blockKey, ctx) {
      const card = document.createElement('div');
      card.className = 'interactive-box';
      card.style.cssText = 'background:linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 100%);border:1px solid #BFDBFE;';

      const body = document.createElement('div');
      body.className = 'interactive-box-body';
      body.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;';

      const info = document.createElement('div');
      info.style.flex = '1 1 240px';
      const kicker = document.createElement('span');
      kicker.style.cssText = 'display:inline-block;font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#1D4ED8;margin-bottom:0.25rem;';
      kicker.textContent = 'Nächster Schritt';
      const title = document.createElement('h3');
      title.style.cssText = 'margin:0 0 0.25rem;font-size:1.05rem;color:#0F172A;';
      title.textContent = block.title || 'Weiter zur nächsten Lerneinheit';
      info.append(kicker, title);

      if (block.description) {
        const desc = document.createElement('p');
        desc.style.cssText = 'margin:0;font-size:0.88rem;color:#475569;';
        desc.textContent = block.description;
        info.appendChild(desc);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-primary';
      btn.style.whiteSpace = 'nowrap';
      btn.textContent = block.buttonText || 'Nächste Lerneinheit öffnen →';
      btn.addEventListener('click', () => {
        if (ctx && typeof ctx.openTargetLesson === 'function') {
          ctx.openTargetLesson(block.targetLessonId || '');
        }
      });

      body.append(info, btn);
      card.appendChild(body);
      return card;
    }
  };
})();
