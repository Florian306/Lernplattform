(() => {
  'use strict';

  window.KompendiumBlocks = window.KompendiumBlocks || {};

  function sendEval(payload) {
    if (window.location.search.includes('preview=1')) return;
    try {
      fetch('/api/analytics', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(() => {});
    } catch { /* ignore */ }
  }

  window.KompendiumBlocks.evaluation = {
    label: 'Feedback / Evaluation',
    defaultBlock() {
      return {
        type: 'evaluation',
        kicker: 'Anonyme Evaluation',
        title: 'Wie hilfreich war diese Lerneinheit?',
        placeholder: 'Optional: Was war besonders hilfreich – oder was sollte noch verbessert werden?'
      };
    },

    renderPlayer(block, ctx) {
      const lessonId = (ctx && ctx.lesson && ctx.lesson.id) || window.location.hash.split('/')[1] || 'general';
      const storageKey = 'kompendium_eval_done_v1';
      let doneMap = {};
      try { doneMap = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { doneMap = {}; }

      const card = document.createElement('section');
      card.className = 'eval-card';
      card.style.marginTop = '0';

      if (doneMap[lessonId]) {
        card.innerHTML = `
          <div class="eval-done">
            <span class="eval-done-icon">✓</span>
            <div>
              <strong>Vielen Dank für deine Evaluation!</strong>
              <p>Dein anonymes Feedback hilft dabei, diese Lerneinheit weiter zu verbessern.</p>
            </div>
          </div>
        `;
        return card;
      }

      const dims = [
        { key: 'clarity', label: 'Verständlichkeit & Struktur', desc: 'Die Inhalte waren klar strukturiert und gut verständlich.' },
        { key: 'relevance', label: 'Praxisrelevanz (Transfer)', desc: 'Das Gelernte lässt sich gut in meinen Alltag übertragen.' },
        { key: 'pacing', label: 'Anspruch & Tempo', desc: 'Das Tempo und der Schwierigkeitsgrad waren für mich genau richtig.' },
        { key: 'gain', label: 'Lernzuwachs', desc: 'Ich fühle mich nach dieser Einheit sicherer im Thema.' }
      ];
      const scores = { clarity: 0, relevance: 0, pacing: 0, gain: 0 };

      const head = document.createElement('div');
      head.className = 'eval-head';
      const headLeft = document.createElement('div');
      const kicker = document.createElement('span');
      kicker.className = 'eval-kicker';
      kicker.textContent = block.kicker || 'Anonyme Evaluation';
      const titleEl = document.createElement('h3');
      titleEl.className = 'eval-title';
      titleEl.textContent = block.title || 'Wie hilfreich war diese Lerneinheit?';
      headLeft.append(kicker, titleEl);

      const scaleHint = document.createElement('span');
      scaleHint.className = 'eval-scale-hint';
      scaleHint.textContent = '1 = stimme gar nicht zu · 5 = stimme voll zu';
      head.append(headLeft, scaleHint);
      card.appendChild(head);

      const dimsWrap = document.createElement('div');
      dimsWrap.className = 'eval-dims';

      const submitBtn = document.createElement('button');
      submitBtn.type = 'button';
      submitBtn.className = 'btn-primary';
      submitBtn.textContent = 'Feedback absenden';
      submitBtn.disabled = true;

      const updateSubmitState = () => {
        submitBtn.disabled = !(scores.clarity && scores.relevance && scores.pacing && scores.gain);
      };

      dims.forEach((d) => {
        const row = document.createElement('div');
        row.className = 'eval-dim-row';

        const info = document.createElement('div');
        info.className = 'eval-dim-info';
        info.innerHTML = `<strong>${d.label}</strong><span>${d.desc}</span>`;

        const scale = document.createElement('div');
        scale.className = 'eval-likert';
        const btns = [];
        for (let v = 1; v <= 5; v += 1) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'eval-likert-btn';
          b.textContent = String(v);
          b.addEventListener('click', () => {
            scores[d.key] = v;
            btns.forEach((btnEl, idx) => btnEl.classList.toggle('is-selected', idx + 1 === v));
            updateSubmitState();
          });
          btns.push(b);
          scale.appendChild(b);
        }

        row.append(info, scale);
        dimsWrap.appendChild(row);
      });

      const commentInput = document.createElement('textarea');
      commentInput.className = 'eval-comment';
      commentInput.rows = 2;
      commentInput.maxLength = 400;
      commentInput.placeholder =
        block.placeholder || 'Optional: Was war besonders hilfreich – oder was sollte noch verbessert werden?';

      const footer = document.createElement('div');
      footer.className = 'eval-footer';

      const note = document.createElement('span');
      note.className = 'eval-privacy-note';
      note.textContent = '100 % anonym · keine Speicherung persönlicher Daten';

      submitBtn.addEventListener('click', () => {
        sendEval({
          type: 'eval',
          lessonId,
          ...scores,
          comment: commentInput.value.trim()
        });
        doneMap[lessonId] = true;
        try { localStorage.setItem(storageKey, JSON.stringify(doneMap)); } catch { /* ignore */ }
        if (ctx && typeof ctx.onComplete === 'function') ctx.onComplete();
        card.innerHTML = `
          <div class="eval-done">
            <span class="eval-done-icon">✓</span>
            <div>
              <strong>Vielen Dank für deine Evaluation!</strong>
              <p>Dein anonymes Feedback wurde gespeichert und hilft bei der Weiterentwicklung.</p>
            </div>
          </div>
        `;
      });

      footer.append(note, submitBtn);
      card.append(dimsWrap, commentInput, footer);
      return card;
    },

    renderEditor(card, block, helpers) {
      card.appendChild(
        helpers.createInputField('Kopfzeile (Kicker)', block.kicker || 'Anonyme Evaluation', (v) => (block.kicker = v), 'Anonyme Evaluation')
      );
      card.appendChild(
        helpers.createInputField('Überschrift', block.title || 'Wie hilfreich war diese Lerneinheit?', (v) => (block.title = v), 'Wie hilfreich war diese Lerneinheit?')
      );
      card.appendChild(
        helpers.createInputField('Hinweis im Kommentarfeld', block.placeholder || '', (v) => (block.placeholder = v), 'Optional: Was war besonders hilfreich …')
      );
    }
  };
})();
