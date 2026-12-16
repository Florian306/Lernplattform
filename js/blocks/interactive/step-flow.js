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

  function renderRichText(raw) {
    let s = escapeHtml(raw || '');
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__(.+?)__/g, '<u>$1</u>');
    s = s.replace(/~~(.+?)~~/g, '<s>$1</s>');
    s = s.replace(/\*(.+?)\*/g, '<em>$1</em>');
    s = s.replace(/\n/g, '<br>');
    return s;
  }

  function shuffleDeranged(length) {
    const indices = Array.from({ length }, (_, i) => i);
    if (length < 2) return indices;
    // Try random shuffles until no element stays at its original index (derangement)
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const a = [...indices];
      for (let i = a.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      if (a.every((v, i) => v !== i)) return a;
    }
    // Deterministic cyclic shift fallback guarantees zero fixed points
    return indices.map((_, i) => (i + 1) % length);
  }

  window.KompendiumBlocks.step_flow = {
    label: 'Ablauf / Schritte',
    defaultBlock() {
      return {
        type: 'step_flow',
        title: 'Schrittweiser Ablauf',
        defaultView: 'stepper', // 'stepper' | 'vertical'
        enableQuiz: true,
        steps: [
          {
            icon: '🔍',
            title: '1. Situation erfassen',
            text: 'Verschaffe dir zuerst einen ruhigen Überblick über alle wichtigen Fakten und Beteiligten.',
            tip: 'Notiere dir zentrale Beobachtungen sofort sachlich und ohne Wertung.'
          },
          {
            icon: '🤝',
            title: '2. Abstimmung im Team',
            text: 'Binde die zuständigen Ansprechpersonen ein und kläre gemeinsam die nächsten Schritte.',
            tip: 'Vier-Augen-Prinzip nutzen, um vorschnelle Entscheidungen zu vermeiden.'
          },
          {
            icon: '📝',
            title: '3. Umsetzung & Dokumentation',
            text: 'Setze die vereinbarten Maßnahmen konsequent um und halte das Ergebnis nachvollziehbar fest.',
            tip: 'Datum, Beteiligte und nächste Prüftermine festhalten.'
          }
        ]
      };
    },

    renderPlayer(block, ctx) {
      const steps = Array.isArray(block.steps) && block.steps.length ? block.steps : [];
      const wrap = document.createElement('div');
      wrap.className = 'sf-wrap';

      if (!steps.length) {
        wrap.innerHTML = '<p style="color:#64748B;margin:0;">Noch keine Schritte hinterlegt.</p>';
        return wrap;
      }

      let view = block.defaultView === 'vertical' ? 'vertical' : 'stepper'; // 'stepper' | 'vertical' | 'quiz'
      let activeIdx = 0;
      const visited = new Set([0]);
      const checked = new Set();
      let quizOrder = [];
      let quizLocked = new Set();
      let quizChecked = false;
      let quizFeedback = '';
      let quizSolved = false;

      const markCompleted = () => {
        if (ctx && typeof ctx.onComplete === 'function') ctx.onComplete();
      };

      // Header bar with title & view switches
      const head = document.createElement('div');
      head.className = 'sf-head';

      const titleEl = document.createElement('h3');
      titleEl.className = 'sf-title';
      titleEl.textContent = block.title || 'Schrittweiser Ablauf';

      const modeGroup = document.createElement('div');
      modeGroup.className = 'sf-mode-group';

      const btnStepper = document.createElement('button');
      btnStepper.type = 'button';
      btnStepper.className = 'sf-mode-btn';
      btnStepper.textContent = 'Schritt für Schritt';

      const btnVertical = document.createElement('button');
      btnVertical.type = 'button';
      btnVertical.className = 'sf-mode-btn';
      btnVertical.textContent = 'Übersicht';

      modeGroup.append(btnStepper, btnVertical);

      let btnQuiz = null;
      if (block.enableQuiz !== false && steps.length >= 2) {
        btnQuiz = document.createElement('button');
        btnQuiz.type = 'button';
        btnQuiz.className = 'sf-mode-btn';
        btnQuiz.textContent = '🔀 Ablauf testen';
        modeGroup.appendChild(btnQuiz);
      }

      head.append(titleEl, modeGroup);

      const body = document.createElement('div');
      body.className = 'sf-body';

      const render = () => {
        btnStepper.classList.toggle('is-active', view === 'stepper');
        btnVertical.classList.toggle('is-active', view === 'vertical');
        if (btnQuiz) btnQuiz.classList.toggle('is-active', view === 'quiz');
        body.innerHTML = '';

        if (view === 'stepper') {
          // Horizontal progress stepper bar
          const track = document.createElement('div');
          track.className = 'sf-track';

          steps.forEach((st, i) => {
            const nodeBtn = document.createElement('button');
            nodeBtn.type = 'button';
            nodeBtn.className = `sf-node${i === activeIdx ? ' is-active' : ''}${visited.has(i) && i !== activeIdx ? ' is-done' : ''}`;
            nodeBtn.title = st.title || `Schritt ${i + 1}`;
            nodeBtn.innerHTML = `<span class="sf-node-circle">${visited.has(i) && i < activeIdx ? '✓' : i + 1}</span><span class="sf-node-label">${escapeHtml((st.title || `Schritt ${i + 1}`).replace(/^\d+\.\s*/, '').slice(0, 22))}</span>`;
            nodeBtn.addEventListener('click', () => {
              activeIdx = i;
              visited.add(i);
              if (visited.size >= steps.length) markCompleted();
              render();
            });
            track.appendChild(nodeBtn);
          });

          const cur = steps[activeIdx];
          const card = document.createElement('div');
          card.className = 'sf-step-card';
          card.innerHTML = `
            <div class="sf-step-top">
              <span class="sf-step-icon">${escapeHtml(cur.icon || String(activeIdx + 1))}</span>
              <div>
                <div class="sf-step-kicker">Schritt ${activeIdx + 1} von ${steps.length}</div>
                <h4 class="sf-step-heading">${escapeHtml(cur.title || `Schritt ${activeIdx + 1}`)}</h4>
              </div>
            </div>
            <div class="sf-step-text">${renderRichText(cur.text || '')}</div>
            ${cur.tip ? `<div class="sf-step-tip"><span class="sf-tip-badge">Tipp</span><span>${renderRichText(cur.tip)}</span></div>` : ''}
          `;

          const footer = document.createElement('div');
          footer.className = 'sf-footer';

          const prevBtn = document.createElement('button');
          prevBtn.type = 'button';
          prevBtn.className = 'btn-secondary';
          prevBtn.textContent = '← Vorheriger Schritt';
          prevBtn.disabled = activeIdx === 0;
          prevBtn.addEventListener('click', () => {
            if (activeIdx > 0) {
              activeIdx -= 1;
              render();
            }
          });

          const nextBtn = document.createElement('button');
          nextBtn.type = 'button';
          nextBtn.className = 'btn-primary';
          const isLast = activeIdx === steps.length - 1;
          nextBtn.textContent = isLast ? '✓ Ablauf abgeschlossen' : 'Nächster Schritt →';
          nextBtn.addEventListener('click', () => {
            if (!isLast) {
              activeIdx += 1;
              visited.add(activeIdx);
              if (visited.size >= steps.length) markCompleted();
              render();
            } else {
              steps.forEach((_, i) => visited.add(i));
              markCompleted();
              nextBtn.textContent = '✓ Erledigt!';
              nextBtn.disabled = true;
            }
          });

          footer.append(prevBtn, nextBtn);
          body.append(track, card, footer);
          return;
        }

        if (view === 'vertical') {
          const list = document.createElement('div');
          list.className = 'sf-vertical';

          steps.forEach((st, i) => {
            const isChecked = checked.has(i);
            const item = document.createElement('div');
            item.className = `sf-v-item${isChecked ? ' is-checked' : ''}`;

            const rail = document.createElement('div');
            rail.className = 'sf-v-rail';
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'sf-v-dot';
            dot.title = isChecked ? 'Als offen markieren' : 'Schritt abhaken';
            dot.textContent = isChecked ? '✓' : String(i + 1);
            dot.addEventListener('click', () => {
              if (checked.has(i)) checked.delete(i);
              else checked.add(i);
              if (checked.size >= steps.length) markCompleted();
              render();
            });
            rail.appendChild(dot);

            const content = document.createElement('div');
            content.className = 'sf-v-content';
            content.innerHTML = `
              <div class="sf-v-head">
                <span class="sf-v-icon">${escapeHtml(st.icon || '•')}</span>
                <strong class="sf-v-title">${escapeHtml(st.title || `Schritt ${i + 1}`)}</strong>
              </div>
              <div class="sf-v-text">${renderRichText(st.text || '')}</div>
              ${st.tip ? `<div class="sf-step-tip"><span class="sf-tip-badge">Tipp</span><span>${renderRichText(st.tip)}</span></div>` : ''}
            `;

            item.append(rail, content);
            list.appendChild(item);
          });

          body.appendChild(list);
          return;
        }

        // Quiz mode: bring shuffled steps into the right order
        if (view === 'quiz') {
          const hint = document.createElement('p');
          hint.className = 'sf-quiz-hint';
          hint.textContent = 'Bringe die Schritte mit den Pfeilen in die richtige Reihenfolge und prüfe dein Ergebnis:';

          const qList = document.createElement('div');
          qList.className = 'sf-quiz-list';

          const findUnlockedNeighbor = (fromPos, dir) => {
            let p = fromPos + dir;
            while (p >= 0 && p < quizOrder.length) {
              if (!quizLocked.has(p)) return p;
              p += dir;
            }
            return -1;
          };

          quizOrder.forEach((origIdx, pos) => {
            const st = steps[origIdx];
            const isLocked = quizSolved || quizLocked.has(pos);
            const row = document.createElement('div');
            row.className = `sf-quiz-row${isLocked ? ' is-correct' : ''}`;

            const num = document.createElement('span');
            num.className = 'sf-quiz-pos';
            num.textContent = isLocked ? '✓' : String(pos + 1);

            const txt = document.createElement('div');
            txt.className = 'sf-quiz-txt';
            txt.innerHTML = `<strong>${escapeHtml((st.title || '').replace(/^\d+\.\s*/, ''))}</strong><span>${escapeHtml((st.text || '').slice(0, 95))}${(st.text || '').length > 95 ? ' …' : ''}</span>`;

            const btns = document.createElement('div');
            btns.className = 'sf-quiz-btns';

            const prevTarget = findUnlockedNeighbor(pos, -1);
            const nextTarget = findUnlockedNeighbor(pos, 1);

            const up = document.createElement('button');
            up.type = 'button';
            up.className = 'btn-secondary';
            up.textContent = '↑';
            up.disabled = isLocked || prevTarget === -1;
            up.addEventListener('click', () => {
              [quizOrder[prevTarget], quizOrder[pos]] = [quizOrder[pos], quizOrder[prevTarget]];
              quizFeedback = '';
              render();
            });

            const down = document.createElement('button');
            down.type = 'button';
            down.className = 'btn-secondary';
            down.textContent = '↓';
            down.disabled = isLocked || nextTarget === -1;
            down.addEventListener('click', () => {
              [quizOrder[nextTarget], quizOrder[pos]] = [quizOrder[pos], quizOrder[nextTarget]];
              quizFeedback = '';
              render();
            });

            btns.append(up, down);
            row.append(num, txt, btns);
            qList.appendChild(row);
          });

          const actions = document.createElement('div');
          actions.className = 'sf-footer';

          const btnGroup = document.createElement('div');
          btnGroup.style.cssText = 'display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;';

          const checkBtn = document.createElement('button');
          checkBtn.type = 'button';
          checkBtn.className = 'btn-primary';
          checkBtn.textContent = 'Reihenfolge prüfen';
          checkBtn.disabled = quizSolved;
          checkBtn.addEventListener('click', () => {
            quizChecked = true;
            quizOrder.forEach((origIdx, pos) => {
              if (origIdx === pos) quizLocked.add(pos);
            });
            const ok = quizLocked.size === steps.length;
            quizSolved = ok;
            quizFeedback = ok
              ? '✓ Perfekt! Alle Schritte sind in der richtigen Reihenfolge.'
              : `${quizLocked.size} von ${steps.length} Schritten stehen richtig (grün fixiert) — ordne die übrigen noch ein.`;
            if (ok) markCompleted();
            render();
          });

          btnGroup.appendChild(checkBtn);

          if (quizChecked) {
            const resetBtn = document.createElement('button');
            resetBtn.type = 'button';
            resetBtn.className = 'btn-secondary';
            resetBtn.textContent = 'Zurücksetzen';
            resetBtn.addEventListener('click', () => {
              quizLocked = new Set();
              quizChecked = false;
              quizSolved = false;
              quizFeedback = '';
              quizOrder = shuffleDeranged(steps.length);
              render();
            });
            btnGroup.appendChild(resetBtn);
          }

          const fb = document.createElement('span');
          fb.className = `ix-feedback ${quizSolved ? 'is-ok' : quizFeedback ? 'is-err' : ''}`;
          fb.textContent = quizFeedback;

          actions.append(btnGroup, fb);
          body.append(hint, qList, actions);
        }
      };

      btnStepper.addEventListener('click', () => {
        view = 'stepper';
        render();
      });
      btnVertical.addEventListener('click', () => {
        view = 'vertical';
        render();
      });
      if (btnQuiz) {
        btnQuiz.addEventListener('click', () => {
          view = 'quiz';
          quizLocked = new Set();
          quizChecked = false;
          quizSolved = false;
          quizFeedback = '';
          quizOrder = shuffleDeranged(steps.length);
          render();
        });
      }

      wrap.append(head, body);
      render();
      return wrap;
    },

    renderEditor(card, block, helpers) {
      if (!Array.isArray(block.steps)) block.steps = [];

      card.appendChild(
        helpers.createInputField('Titel des Ablaufs', block.title || '', (v) => (block.title = v), 'z. B. Vorgehen im Verdachtsfall')
      );

      // View mode & quiz toggle row
      const optRow = document.createElement('div');
      optRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:1rem;align-items:center;margin:0.4rem 0 0.75rem;';

      const viewLbl = document.createElement('label');
      viewLbl.style.cssText = 'display:inline-flex;align-items:center;gap:0.45rem;font-size:0.83rem;font-weight:600;color:#334155;';
      viewLbl.textContent = 'Standard-Ansicht:';
      const viewSel = document.createElement('select');
      viewSel.innerHTML = '<option value="stepper">Schritt-für-Schritt Stepper</option><option value="vertical">Vertikaler Prozess-Pfad</option>';
      viewSel.value = block.defaultView === 'vertical' ? 'vertical' : 'stepper';
      viewSel.style.cssText = 'padding:0.3rem 0.55rem;border:1px solid #CBD5E1;border-radius:7px;font-size:0.82rem;';
      viewSel.addEventListener('change', () => {
        block.defaultView = viewSel.value;
        helpers.scheduleAutoSave();
      });
      viewLbl.appendChild(viewSel);

      const quizLbl = document.createElement('label');
      quizLbl.style.cssText = 'display:inline-flex;align-items:center;gap:0.45rem;font-size:0.83rem;font-weight:600;color:#334155;';
      const quizChk = document.createElement('input');
      quizChk.type = 'checkbox';
      quizChk.checked = block.enableQuiz !== false;
      quizChk.addEventListener('change', () => {
        block.enableQuiz = quizChk.checked;
        helpers.scheduleAutoSave();
      });
      quizLbl.append(quizChk, document.createTextNode('„Ablauf testen“ (Reihenfolge-Übung) aktivieren'));

      optRow.append(viewLbl, quizLbl);
      card.appendChild(optRow);

      // Steps editor container
      const listWrap = document.createElement('div');
      listWrap.style.cssText = 'display:flex;flex-direction:column;gap:0.65rem;';

      const rerenderSteps = () => {
        listWrap.innerHTML = '';
        block.steps.forEach((st, i) => {
          const box = document.createElement('div');
          box.style.cssText = 'padding:0.75rem 0.85rem;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;';

          const top = document.createElement('div');
          top.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.5rem;';

          const badge = document.createElement('strong');
          badge.style.cssText = 'font-size:0.8rem;color:#1D4ED8;';
          badge.textContent = `Schritt ${i + 1}`;

          const ctrls = document.createElement('div');
          ctrls.style.cssText = 'display:flex;gap:0.3rem;';

          const up = document.createElement('button');
          up.type = 'button';
          up.className = 'sidebar-toggle';
          up.textContent = '↑';
          up.disabled = i === 0;
          up.addEventListener('click', () => {
            [block.steps[i - 1], block.steps[i]] = [block.steps[i], block.steps[i - 1]];
            rerenderSteps();
            helpers.scheduleAutoSave();
          });

          const down = document.createElement('button');
          down.type = 'button';
          down.className = 'sidebar-toggle';
          down.textContent = '↓';
          down.disabled = i === block.steps.length - 1;
          down.addEventListener('click', () => {
            [block.steps[i + 1], block.steps[i]] = [block.steps[i], block.steps[i + 1]];
            rerenderSteps();
            helpers.scheduleAutoSave();
          });

          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'sidebar-toggle';
          del.textContent = '×';
          del.title = 'Schritt entfernen';
          del.addEventListener('click', () => {
            block.steps.splice(i, 1);
            rerenderSteps();
            helpers.scheduleAutoSave();
          });

          ctrls.append(up, down, del);
          top.append(badge, ctrls);

          const row1 = document.createElement('div');
          row1.style.cssText = 'display:grid;grid-template-columns:72px 1fr;gap:0.5rem;margin-bottom:0.45rem;';

          const iconInp = document.createElement('input');
          iconInp.type = 'text';
          iconInp.value = st.icon || '';
          iconInp.placeholder = 'Icon';
          iconInp.style.cssText = 'padding:0.42rem 0.5rem;border:1px solid #CBD5E1;border-radius:8px;text-align:center;font-size:0.95rem;';
          iconInp.addEventListener('input', () => {
            st.icon = iconInp.value;
            helpers.scheduleAutoSave();
          });

          const titleInp = document.createElement('input');
          titleInp.type = 'text';
          titleInp.value = st.title || '';
          titleInp.placeholder = 'Schritt-Titel';
          titleInp.style.cssText = 'padding:0.42rem 0.65rem;border:1px solid #CBD5E1;border-radius:8px;font-size:0.88rem;font-weight:600;';
          titleInp.addEventListener('input', () => {
            st.title = titleInp.value;
            helpers.scheduleAutoSave();
          });

          row1.append(iconInp, titleInp);

          const textArea = document.createElement('textarea');
          textArea.rows = 2;
          textArea.value = st.text || '';
          textArea.placeholder = 'Beschreibung dieses Schritts …';
          textArea.style.cssText = 'width:100%;box-sizing:border-box;padding:0.45rem 0.65rem;border:1px solid #CBD5E1;border-radius:8px;font-size:0.86rem;margin-bottom:0.45rem;';
          textArea.addEventListener('input', () => {
            st.text = textArea.value;
            helpers.scheduleAutoSave();
          });

          const tipInp = document.createElement('input');
          tipInp.type = 'text';
          tipInp.value = st.tip || '';
          tipInp.placeholder = 'Optionaler Praxis-Tipp / Hinweis …';
          tipInp.style.cssText = 'width:100%;box-sizing:border-box;padding:0.4rem 0.65rem;border:1px solid #CBD5E1;border-radius:8px;font-size:0.82rem;background:#FFFFFF;';
          tipInp.addEventListener('input', () => {
            st.tip = tipInp.value;
            helpers.scheduleAutoSave();
          });

          box.append(top, row1, textArea, tipInp);
          listWrap.appendChild(box);
        });
      };

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'sidebar-toggle';
      addBtn.style.marginTop = '0.6rem';
      addBtn.textContent = '+ Schritt hinzufügen';
      addBtn.addEventListener('click', () => {
        block.steps.push({
          icon: '✨',
          title: `${block.steps.length + 1}. Neuer Schritt`,
          text: '',
          tip: ''
        });
        rerenderSteps();
        helpers.scheduleAutoSave();
      });

      rerenderSteps();
      card.append(listWrap, addBtn);
    }
  };
})();
