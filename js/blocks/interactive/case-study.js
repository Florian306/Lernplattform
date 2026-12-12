(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});

  function createDefaultCase() {
    return {
      type: 'case_study',
      title: 'Fallbeispiel: Vertrauensgespräch im Schulalltag',
      startSceneId: 's1',
      scenes: [
        {
          id: 's1',
          title: 'Ausgangssituation',
          outcome: 'step',
          text: 'Nach dem Unterricht bleibt eine Schülerin (14) im Raum zurück. Sie wirkt verunsichert und deutet an, dass es zu Hause regelmäßig zu Grenzverletzungen kommt. Sie bittet dich: „Bitte erzählen Sie das niemandem weiter!“ Wie reagierst du zuerst?',
          reflection: '',
          choices: [
            { label: 'Ruhig zuhören, ernst nehmen und transparent erklären, dass du dir fachliche Unterstützung holst.', nextId: 's2a' },
            { label: 'Sofort versprechen, dass es unter euch bleibt, um ihr Vertrauen nicht zu gefährden.', nextId: 's2b' },
            { label: 'Direkt die Eltern anrufen, um die Situation noch heute zu klären.', nextId: 's2c' }
          ]
        },
        {
          id: 's2a',
          title: 'Transparenz schafft Sicherheit',
          outcome: 'step',
          text: 'Die Schülerin merkt, dass du ruhig bleibst und nichts über ihren Kopf hinweg tust. Sie atmet auf und fragt, was jetzt als Nächstes passiert. Welchen Schritt gehst du?',
          reflection: '',
          choices: [
            { label: 'Gespräch sachlich dokumentieren und zeitnah die Schutzkonzept-Ansprechperson / Fachkraft einbeziehen.', nextId: 'end_ok' },
            { label: 'Erst einmal zwei Wochen abwarten, ob sich die Lage von selbst beruhigt.', nextId: 'end_warn' }
          ]
        },
        {
          id: 's2b',
          title: 'In der Schweigepflicht-Falle',
          outcome: 'step',
          text: 'Zunächst wirkt die Schülerin erleichtert. Doch am Abend merkst du, dass du das Problem allein nicht lösen kannst und rechtlich gar nicht schweigen darfst. Wenn du nun doch Hilfe holst, fühlt sie sich hintergangen. Wie gehst du weiter vor?',
          reflection: '',
          choices: [
            { label: 'Offen ein zweites Gespräch suchen, das Versprechen korrigieren und gemeinsam eine Fachkraft hinzuziehen.', nextId: 'end_warn' },
            { label: 'Weiterhin schweigen, weil du dein Wort gegeben hast.', nextId: 'end_crit' }
          ]
        },
        {
          id: 's2c',
          title: 'Vertrauensbruch & Eskalation',
          outcome: 'step',
          text: 'Nach deinem Anruf reagieren die Eltern defensiv. Am nächsten Tag erscheint die Schülerin nicht im Unterricht und verweigert jedes weitere Gespräch mit dir. Was erkennst du in dieser Situation?',
          reflection: '',
          choices: [
            { label: 'Die sofortige Konfrontation ohne Gefährdungseinschätzung hat die Schülerin zusätzlich gefährdet.', nextId: 'end_crit' }
          ]
        },
        {
          id: 'end_ok',
          title: 'Professionell & schützend gehandelt',
          outcome: 'success',
          text: 'Du hast genau nach dem Schutzkonzept gehandelt: ruhig zuhören, keine unhaltbaren Geheimhaltungsversprechen geben, sachlich dokumentieren und gemeinsam mit der zuständigen Fachstelle die nächsten Schritte planen.',
          reflection: 'Merke: Transparenz, Ruhe und das Einbeziehen geschulter Fachkräfte schützen Betroffene am zuverlässigsten.',
          choices: []
        },
        {
          id: 'end_warn',
          title: 'Riskanter Umweg — aber korrigierbar',
          outcome: 'warning',
          text: 'Dein Weg enthielt ein Risiko (Abwarten oder ein voreiliges Geheimhaltungsversprechen). Durch ehrliche Nachsteuerung lässt sich Vertrauen teilweise retten, aber wertvolle Zeit geht verloren.',
          reflection: 'Merke: Versprich niemals absolute Geheimhaltung und schiebe dokumentierte Verdachtsmomente nicht auf.',
          choices: []
        },
        {
          id: 'end_crit',
          title: 'Kritischer Fehler im Schutzprozess',
          outcome: 'danger',
          text: 'Durch vorschnelles Handeln (unabgesprochener Elternkontakt) oder dauerhaftes Schweigen wurde die Schutzfunktion verfehlt und die Schülerin in eine schwierigere Lage gebracht.',
          reflection: 'Merke: Bei Verdacht auf Gefährdung niemals im Alleingang handeln — immer zuerst strukturiert dokumentieren und Fachberatung hinzuziehen.',
          choices: []
        }
      ]
    };
  }

  function makeId() {
    return 's' + Math.random().toString(36).slice(2, 7);
  }

  registry.case_study = {
    label: 'Interaktiv: Fallbeispiel (Verzweigt)',
    isExercise: true,
    defaultBlock: createDefaultCase,
    renderEditor(card, block, helpers) {
      if (!Array.isArray(block.scenes) || block.scenes.length === 0) {
        const def = createDefaultCase();
        block.scenes = def.scenes;
        block.startSceneId = def.startSceneId;
      }

      const topActions = document.createElement('div');
      topActions.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.65rem;';
      const emptyBtn = document.createElement('button');
      emptyBtn.type = 'button';
      emptyBtn.className = 'inserter-btn';
      emptyBtn.textContent = '✨ Leerer Fall (ohne Vorlage starten)';
      emptyBtn.addEventListener('click', () => {
        const s1Id = makeId();
        block.startSceneId = s1Id;
        block.scenes = [{ id: s1Id, title: 'Szene 1', outcome: 'step', text: '', reflection: '', choices: [{ label: '', nextId: '' }] }];
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      topActions.appendChild(emptyBtn);
      card.appendChild(topActions);

      card.appendChild(helpers.createInputField('Titel des Fallbeispiels', block.title || '', (v) => (block.title = v)));

      // Start scene selector
      const startWrap = document.createElement('div');
      startWrap.className = 'form-field';
      const sLbl = document.createElement('label');
      sLbl.textContent = 'Start-Szene';
      const sSel = document.createElement('select');
      block.scenes.forEach((sc, i) => {
        const opt = document.createElement('option');
        opt.value = sc.id;
        opt.textContent = `${i + 1}. ${sc.title || sc.id}`;
        sSel.appendChild(opt);
      });
      sSel.value = block.startSceneId || block.scenes[0].id;
      sSel.addEventListener('change', () => { block.startSceneId = sSel.value; helpers.scheduleAutoSave(); });
      startWrap.append(sLbl, sSel);
      card.appendChild(startWrap);

      // Render each scene card
      block.scenes.forEach((scene, sIdx) => {
        const scBox = document.createElement('div');
        scBox.style.cssText = 'margin:0.75rem 0;padding:0.85rem 1rem;background:#F8FAFC;border:1px solid #DCE3EC;border-radius:10px;';

        const scHead = document.createElement('div');
        scHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.55rem;';
        const scTitleLbl = document.createElement('strong');
        scTitleLbl.style.cssText = 'font-size:0.84rem;color:#1D4ED8;';
        scTitleLbl.textContent = `Szene ${sIdx + 1}${scene.id === block.startSceneId ? ' (Start)' : ''}`;

        const delSceneBtn = document.createElement('button');
        delSceneBtn.type = 'button';
        delSceneBtn.className = 'inserter-btn';
        delSceneBtn.style.cssText = 'padding:0.15rem 0.5rem;font-size:0.74rem;color:#B91C1C;';
        delSceneBtn.textContent = 'Szene löschen';
        delSceneBtn.disabled = block.scenes.length <= 1;
        delSceneBtn.addEventListener('click', () => {
          block.scenes.splice(sIdx, 1);
          if (block.startSceneId === scene.id && block.scenes[0]) {
            block.startSceneId = block.scenes[0].id;
          }
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        });
        scHead.append(scTitleLbl, delSceneBtn);
        scBox.appendChild(scHead);

        const topRow = document.createElement('div');
        topRow.style.cssText = 'display:flex;flex-direction:column;gap:0.5rem;margin-bottom:0.55rem;';
        topRow.appendChild(helpers.createInputField('Szenen-Titel', scene.title || '', (v) => (scene.title = v)));

        // Modern clickable pill selector for scene type (no boring dropdown!)
        const typeRow = document.createElement('div');
        typeRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;';
        const typeLbl = document.createElement('span');
        typeLbl.style.cssText = 'font-size:0.76rem;font-weight:600;color:#64748B;margin-right:0.25rem;';
        typeLbl.textContent = 'Typ:';
        typeRow.appendChild(typeLbl);

        [
          { id: 'step', label: '→ Weiterführen', bg: '#EFF6FF', border: '#93C5FD', color: '#1E40AF' },
          { id: 'success', label: '🟢 Ende: Optimal', bg: '#ECFDF5', border: '#6EE7B7', color: '#15803D' },
          { id: 'warning', label: '🟡 Ende: Riskant', bg: '#FFFBEB', border: '#FCD34D', color: '#B45309' },
          { id: 'danger', label: '🔴 Ende: Kritisch', bg: '#FEF2F2', border: '#FCA5A5', color: '#B91C1C' }
        ].forEach((opt) => {
          const pill = document.createElement('button');
          pill.type = 'button';
          const isAct = (scene.outcome || 'step') === opt.id;
          pill.style.cssText =
            `padding:0.26rem 0.65rem;border-radius:999px;font-size:0.76rem;font-weight:600;cursor:pointer;transition:all 0.12s;` +
            (isAct
              ? `background:${opt.bg};border:1.5px solid ${opt.border};color:${opt.color};`
              : 'background:#FFFFFF;border:1px solid #DCE3EC;color:#475569;');
          pill.textContent = opt.label;
          pill.addEventListener('click', () => {
            scene.outcome = opt.id;
            helpers.renderBlocks();
            helpers.scheduleAutoSave();
          });
          typeRow.appendChild(pill);
        });
        topRow.appendChild(typeRow);
        scBox.appendChild(topRow);

        scBox.appendChild(helpers.createTextareaField('Situationsbeschreibung', scene.text || '', (v) => (scene.text = v)));

        if (scene.outcome && scene.outcome !== 'step') {
          scBox.appendChild(helpers.createInputField('Fachliches Fazit / Merksatz (optional)', scene.reflection || '', (v) => (scene.reflection = v)));
        } else {
          // Choices list
          if (!Array.isArray(scene.choices)) scene.choices = [];
          const chWrap = document.createElement('div');
          chWrap.style.marginTop = '0.5rem';
          const chLbl = document.createElement('label');
          chLbl.style.cssText = 'display:block;font-size:0.78rem;font-weight:600;color:#475569;margin-bottom:0.35rem;';
          chLbl.textContent = 'Handlungsoptionen & Verzweigungen';
          chWrap.appendChild(chLbl);

          scene.choices.forEach((ch, cIdx) => {
            const chRow = document.createElement('div');
            chRow.style.cssText = 'display:grid;grid-template-columns:1fr 200px auto auto;gap:0.45rem;align-items:center;margin-bottom:0.5rem;';

            const chInp = document.createElement('input');
            chInp.type = 'text';
            chInp.value = ch.label || '';
            chInp.placeholder = 'Handlungsoption eingeben …';
            chInp.style.cssText = 'width:100%;padding:0.48rem 0.72rem;background:#FFFFFF;border:1px solid #DCE3EC;border-radius:8px;font-family:var(--font-ui);font-size:0.85rem;color:#0F172A;';
            chInp.addEventListener('input', () => { ch.label = chInp.value; helpers.scheduleAutoSave(); });

            const nextSel = document.createElement('select');
            nextSel.style.cssText = 'width:100%;padding:0.48rem 0.65rem;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;font-family:var(--font-ui);font-size:0.82rem;font-weight:600;color:#1E40AF;cursor:pointer;';
            block.scenes.forEach((targetSc, tIdx) => {
              const opt = document.createElement('option');
              opt.value = targetSc.id;
              opt.textContent = `→ ${tIdx + 1}. ${targetSc.title || targetSc.id}`;
              nextSel.appendChild(opt);
            });
            nextSel.value = ch.nextId || block.scenes[0].id;
            nextSel.addEventListener('change', () => { ch.nextId = nextSel.value; helpers.scheduleAutoSave(); });

            const newTargetBtn = document.createElement('button');
            newTargetBtn.type = 'button';
            newTargetBtn.className = 'inserter-btn';
            newTargetBtn.style.cssText = 'padding:0.38rem 0.55rem;font-size:0.74rem;white-space:nowrap;';
            newTargetBtn.title = 'Neue Folge-Szene anlegen und direkt mit dieser Option verknüpfen';
            newTargetBtn.textContent = '+ Folge-Szene';
            newTargetBtn.addEventListener('click', () => {
              const newId = makeId();
              block.scenes.push({
                id: newId,
                title: ch.label ? ch.label.slice(0, 28) : `Szene ${block.scenes.length + 1}`,
                outcome: 'step',
                text: '',
                reflection: '',
                choices: []
              });
              ch.nextId = newId;
              helpers.renderBlocks();
              helpers.scheduleAutoSave();
            });

            const delChBtn = document.createElement('button');
            delChBtn.type = 'button';
            delChBtn.className = 'block-ctrl-btn';
            delChBtn.style.cssText = 'width:32px;height:32px;border-radius:8px;color:#B91C1C;';
            delChBtn.textContent = '×';
            delChBtn.title = 'Option entfernen';
            delChBtn.addEventListener('click', () => {
              scene.choices.splice(cIdx, 1);
              helpers.renderBlocks();
              helpers.scheduleAutoSave();
            });

            chRow.append(chInp, nextSel, newTargetBtn, delChBtn);
            chWrap.appendChild(chRow);
          });

          const addChBtn = document.createElement('button');
          addChBtn.type = 'button';
          addChBtn.className = 'inserter-btn';
          addChBtn.style.fontSize = '0.76rem';
          addChBtn.textContent = '+ Option hinzufügen';
          addChBtn.addEventListener('click', () => {
            scene.choices.push({ label: '', nextId: block.scenes[0].id });
            helpers.renderBlocks();
            helpers.scheduleAutoSave();
          });
          chWrap.appendChild(addChBtn);
          scBox.appendChild(chWrap);
        }

        card.appendChild(scBox);
      });

      const addSceneBtn = document.createElement('button');
      addSceneBtn.type = 'button';
      addSceneBtn.className = 'btn-secondary';
      addSceneBtn.textContent = '+ Neue Szene hinzufügen';
      addSceneBtn.addEventListener('click', () => {
        block.scenes.push({
          id: makeId(),
          title: `Szene ${block.scenes.length + 1}`,
          outcome: 'step',
          text: '',
          reflection: '',
          choices: []
        });
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      card.appendChild(addSceneBtn);
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Interaktives Fallbeispiel';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = 'Fallbeispiel';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const scenes = Array.isArray(block.scenes) && block.scenes.length ? block.scenes : createDefaultCase().scenes;
      const findScene = (id) => scenes.find((s) => s.id === id) || scenes[0];

      let currentId = block.startSceneId || scenes[0].id;
      const history = []; // { sceneTitle, choiceLabel }

      const renderScene = () => {
        body.innerHTML = '';
        const scene = findScene(currentId);
        const isEnd = scene.outcome && scene.outcome !== 'step';

        // Breadcrumb / step indicator
        const stepBar = document.createElement('div');
        stepBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.85rem;font-size:0.78rem;color:#64748B;';
        const stepTxt = document.createElement('span');
        stepTxt.innerHTML = `<strong>Schritt ${history.length + 1}</strong> · ${scene.title || ''}`;
        stepBar.appendChild(stepTxt);

        if (history.length > 0) {
          const backBtn = document.createElement('button');
          backBtn.type = 'button';
          backBtn.className = 'inserter-btn';
          backBtn.style.cssText = 'padding:0.18rem 0.55rem;font-size:0.75rem;';
          backBtn.textContent = '← Einen Schritt zurück';
          backBtn.addEventListener('click', () => {
            const prev = history.pop();
            if (prev) currentId = prev.fromId;
            renderScene();
          });
          stepBar.appendChild(backBtn);
        }
        body.appendChild(stepBar);

        // Outcome banner on end scenes
        if (isEnd) {
          const styles = {
            success: { bg: '#ECFDF5', border: '#A7F3D0', color: '#15803D', label: '🟢 Optimal gelöst' },
            warning: { bg: '#FFFBEB', border: '#FDE68A', color: '#B45309', label: '🟡 Riskanter Verlauf' },
            danger: { bg: '#FEF2F2', border: '#FECACA', color: '#B91C1C', label: '🔴 Kritischer Fehler' }
          };
          const st = styles[scene.outcome] || styles.warning;
          const banner = document.createElement('div');
          banner.style.cssText = `padding:0.65rem 0.95rem;margin-bottom:0.9rem;background:${st.bg};border:1px solid ${st.border};border-radius:10px;color:${st.color};font-weight:700;font-size:0.88rem;`;
          banner.textContent = `${st.label}: ${scene.title || ''}`;
          body.appendChild(banner);

          if (scene.outcome === 'success' && ctx && ctx.recordBlockScore) {
            ctx.recordBlockScore(blockKey, 3, 3);
          }
        }

        // Story narrative
        const story = document.createElement('div');
        story.style.cssText = 'padding:1rem 1.15rem;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:1rem;line-height:1.65;color:#0F172A;font-size:0.95rem;';
        story.innerHTML = scene.text || '';
        body.appendChild(story);

        if (isEnd) {
          if (scene.reflection) {
            const ref = document.createElement('div');
            ref.className = 'callout-block';
            ref.style.margin = '0 0 1rem';
            ref.innerHTML = scene.reflection;
            body.appendChild(ref);
          }

          // Decision log ("Dein Weg durch den Fall")
          if (history.length > 0) {
            const logWrap = document.createElement('div');
            logWrap.style.cssText = 'margin-bottom:1rem;padding:0.85rem 1rem;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;';
            const logTitle = document.createElement('div');
            logTitle.style.cssText = 'font-size:0.74rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#64748B;margin-bottom:0.45rem;';
            logTitle.textContent = 'Dein Entscheidungsweg';
            logWrap.appendChild(logTitle);
            history.forEach((h, idx) => {
              const row = document.createElement('div');
              row.style.cssText = 'font-size:0.84rem;color:#334155;padding:0.25rem 0;border-top:' + (idx ? '1px solid #F1F5F9;' : 'none;');
              row.innerHTML = `<strong>${idx + 1}. ${h.sceneTitle}:</strong> ${h.choiceLabel}`;
              logWrap.appendChild(row);
            });
            body.appendChild(logWrap);
          }

          const actions = document.createElement('div');
          actions.className = 'ix-actions';
          const restartBtn = document.createElement('button');
          restartBtn.type = 'button';
          restartBtn.className = 'btn-primary';
          restartBtn.textContent = '↺ Fall neu durchspielen';
          restartBtn.addEventListener('click', () => {
            history.length = 0;
            currentId = block.startSceneId || scenes[0].id;
            renderScene();
          });
          actions.appendChild(restartBtn);
          body.appendChild(actions);
        } else {
          // Choice cards
          const chList = document.createElement('div');
          chList.style.cssText = 'display:flex;flex-direction:column;gap:0.55rem;';
          (scene.choices || []).forEach((ch) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ix-option';
            btn.style.cssText = 'text-align:left;width:100%;display:flex;align-items:center;justify-content:space-between;gap:0.75rem;font-size:0.9rem;color:#0F172A;font-weight:500;';
            btn.innerHTML = `<span>${ch.label || 'Weiter'}</span><span style="color:#1D4ED8;font-weight:700;flex-shrink:0;">→</span>`;
            btn.addEventListener('click', () => {
              history.push({ fromId: scene.id, sceneTitle: scene.title || 'Szene', choiceLabel: ch.label || '' });
              currentId = ch.nextId;
              renderScene();
            });
            chList.appendChild(btn);
          });
          body.appendChild(chList);
        }
      };

      renderScene();
      box.appendChild(body);
      return box;
    }
  };
})();
