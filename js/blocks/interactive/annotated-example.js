(() => {
  'use strict';

  window.KompendiumBlocks = window.KompendiumBlocks || {};

  const COLORS = {
    blue: { stroke: '#1D4ED8', bg: '#EFF6FF', border: '#93C5FD', text: '#1E3A8A' },
    teal: { stroke: '#0D9488', bg: '#F0FDFA', border: '#5EEAD4', text: '#115E59' },
    amber: { stroke: '#D97706', bg: '#FFFBEB', border: '#FCD34D', text: '#92400E' },
    red: { stroke: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', text: '#991B1B' }
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderRich(raw) {
    return escapeHtml(raw || '')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }

  function buildStage(block, options) {
    const { editable, onChange, stepMode } = options;
    const notes = Array.isArray(block.notes) ? block.notes : [];
    const revealed = new Set();

    const stage = document.createElement('div');
    stage.className = 'ae-stage';
    stage.style.cssText =
      'position:relative;min-height:290px;padding:3.2rem 1.5rem;background:#F8FAFC;border:1.5px solid #DCE3EC;border-radius:14px;overflow:hidden;user-select:none;';

    // Center content (either text/formula box or image)
    const contentBox = document.createElement('div');
    contentBox.className = 'ae-content';
    if (block.mode === 'image' && block.imageSrc) {
      contentBox.style.cssText = 'position:relative;z-index:1;max-width:72%;margin:0 auto;text-align:center;';
      const img = document.createElement('img');
      img.src = block.imageSrc;
      img.alt = block.title || 'Beispiel';
      img.draggable = false;
      img.style.cssText = 'max-width:100%;max-height:280px;border-radius:10px;box-shadow:0 4px 16px rgba(15,23,42,0.08);';
      contentBox.appendChild(img);
    } else {
      contentBox.style.cssText =
        'position:relative;z-index:1;max-width:64%;margin:1.5rem auto;padding:1.2rem 1.4rem;background:#FFFFFF;border:1.5px solid #CBD5E1;border-radius:12px;font-size:1.02rem;line-height:1.65;color:#0F172A;box-shadow:0 4px 14px rgba(15,23,42,0.05);';
      contentBox.innerHTML = renderRich(block.contentText || 'Beispieltext hier eingeben …');
    }
    stage.appendChild(contentBox);

    // SVG overlay for curved arrows
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;';
    stage.appendChild(svg);

    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:absolute;inset:0;z-index:3;pointer-events:none;';
    stage.appendChild(overlay);

    const drawArrowsAndPins = () => {
      svg.innerHTML = '';
      overlay.innerHTML = '';

      const defs = document.createElementNS(svgNS, 'defs');
      Object.entries(COLORS).forEach(([key, col]) => {
        const marker = document.createElementNS(svgNS, 'marker');
        marker.setAttribute('id', `ae-arr-${key}`);
        marker.setAttribute('viewBox', '0 0 10 10');
        marker.setAttribute('refX', '8');
        marker.setAttribute('refY', '5');
        marker.setAttribute('markerWidth', '6');
        marker.setAttribute('markerHeight', '6');
        marker.setAttribute('orient', 'auto-start-reverse');
        const p = document.createElementNS(svgNS, 'path');
        p.setAttribute('d', 'M 0 1.5 L 10 5 L 0 8.5 z');
        p.setAttribute('fill', col.stroke);
        marker.appendChild(p);
        defs.appendChild(marker);
      });
      svg.appendChild(defs);

      notes.forEach((n, idx) => {
        const colKey = COLORS[n.color] ? n.color : 'blue';
        const col = COLORS[colKey];
        const tx = Math.max(3, Math.min(97, Number(n.tx ?? 50)));
        const ty = Math.max(5, Math.min(95, Number(n.ty ?? 50)));
        const lx = Math.max(5, Math.min(95, Number(n.lx ?? 20)));
        const ly = Math.max(6, Math.min(94, Number(n.ly ?? 16)));
        const isVisible = editable || !stepMode || revealed.has(idx);

        if (isVisible) {
          // Curved quadratic Bezier arrow from label box to target point
          const mx = (lx + tx) / 2;
          const my = (ly + ty) / 2 - (Math.abs(lx - tx) > 15 ? 8 : 0);
          const path = document.createElementNS(svgNS, 'path');
          path.setAttribute('d', `M ${lx} ${ly} Q ${mx} ${my} ${tx} ${ty}`);
          path.setAttribute('fill', 'none');
          path.setAttribute('stroke', col.stroke);
          path.setAttribute('stroke-width', '0.55');
          path.setAttribute('stroke-linecap', 'round');
          path.setAttribute('marker-end', `url(#ae-arr-${colKey})`);
          svg.appendChild(path);
        }

        // Target dot (clickable in stepMode, draggable in editable mode)
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.textContent = String(idx + 1);
        dot.title = editable ? 'Zielpunkt ziehen' : `Hinweis ${idx + 1} anzeigen`;
        dot.style.cssText = `
          position:absolute;left:${tx}%;top:${ty}%;transform:translate(-50%,-50%);
          width:22px;height:22px;border-radius:999px;border:2px solid #FFFFFF;
          background:${col.stroke};color:#FFFFFF;font-size:0.72rem;font-weight:700;
          display:flex;align-items:center;justify-content:center;
          box-shadow:0 2px 6px rgba(15,23,42,0.22);pointer-events:auto;
          cursor:${editable ? 'grab' : 'pointer'};padding:0;
        `;

        if (!editable && stepMode) {
          dot.addEventListener('click', () => {
            if (revealed.has(idx)) revealed.delete(idx);
            else revealed.add(idx);
            drawArrowsAndPins();
          });
        }

        if (editable) {
          attachDrag(dot, stage, (px, py) => {
            n.tx = px;
            n.ty = py;
            drawArrowsAndPins();
            if (onChange) onChange();
          });
        }
        overlay.appendChild(dot);

        // Annotation callout box
        if (isVisible) {
          const box = document.createElement('div');
          box.style.cssText = `
            position:absolute;left:${lx}%;top:${ly}%;transform:translate(-50%,-50%);
            max-width:195px;padding:0.42rem 0.65rem;border-radius:9px;
            background:${col.bg};border:1.5px solid ${col.border};color:${col.text};
            font-size:0.78rem;font-weight:600;line-height:1.35;
            box-shadow:0 4px 12px rgba(15,23,42,0.08);pointer-events:auto;
            cursor:${editable ? 'grab' : 'default'};
          `;
          box.innerHTML = `<span style="opacity:0.7;margin-right:4px;">${idx + 1}.</span>${escapeHtml(n.text || 'Hinweis …')}`;
          if (editable) {
            box.title = 'Erklär-Kästchen frei verschieben';
            attachDrag(box, stage, (px, py) => {
              n.lx = px;
              n.ly = py;
              drawArrowsAndPins();
              if (onChange) onChange();
            });
          }
          overlay.appendChild(box);
        }
      });
    };

    drawArrowsAndPins();
    return { stage, redraw: drawArrowsAndPins };
  }

  function attachDrag(el, container, onMovePct) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.style.cursor = 'grabbing';
      const move = (ev) => {
        const r = container.getBoundingClientRect();
        const px = Math.round(Math.max(3, Math.min(97, ((ev.clientX - r.left) / r.width) * 100)));
        const py = Math.round(Math.max(5, Math.min(95, ((ev.clientY - r.top) / r.height) * 100)));
        onMovePct(px, py);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        el.style.cursor = 'grab';
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  }

  window.KompendiumBlocks.annotated_example = {
    label: 'Pfeil-Beispiel',
    defaultBlock() {
      return {
        type: 'annotated_example',
        title: 'Annotiertes Beispiel',
        mode: 'text', // 'text' | 'image'
        contentText: '**§ 42 Abs. 6 SchulG NRW:** Die Schulkonferenz beschließt über das schulische Schutzkonzept und stimmt die Schnittstellen mit der OGS ab.',
        imageSrc: '',
        stepMode: false,
        notes: [
          { text: 'Rechtsgrundlage für die Zustimmung', color: 'blue', tx: 30, ty: 44, lx: 18, ly: 14 },
          { text: 'Wichtig: Schnittstellen gemeinsam festlegen', color: 'teal', tx: 66, ty: 56, lx: 80, ly: 84 }
        ]
      };
    },

    renderPlayer(block) {
      const wrap = document.createElement('div');
      wrap.className = 'ae-wrap';
      wrap.style.cssText = 'background:#FFFFFF;border:1px solid #DCE3EC;border-radius:16px;padding:1.2rem 1.35rem;box-shadow:0 4px 16px rgba(15,23,42,0.04);';

      let stepMode = Boolean(block.stepMode);

      const head = document.createElement('div');
      head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;margin-bottom:0.85rem;';
      const h = document.createElement('h4');
      h.style.cssText = 'margin:0;font-size:0.98rem;font-weight:700;color:#0F172A;';
      h.textContent = block.title || 'Annotiertes Beispiel';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn-secondary';
      toggleBtn.style.cssText = 'padding:0.28rem 0.7rem;font-size:0.78rem;';

      const mount = document.createElement('div');

      const render = () => {
        toggleBtn.textContent = stepMode ? 'Alle Pfeile einblenden' : 'Schrittweise aufdecken';
        mount.innerHTML = '';
        const { stage } = buildStage(block, { editable: false, stepMode });
        mount.appendChild(stage);
      };

      toggleBtn.addEventListener('click', () => {
        stepMode = !stepMode;
        render();
      });

      head.append(h, toggleBtn);
      wrap.append(head, mount);
      render();
      return wrap;
    },

    renderEditor(card, block, helpers) {
      if (!Array.isArray(block.notes)) block.notes = [];

      card.appendChild(
        helpers.createInputField('Titel des Beispiels', block.title || '', (v) => (block.title = v), 'z. B. Beispiel 1.2: Aufbau eines Merksatzes')
      );

      // Mode switch (Text vs Image)
      const modeRow = document.createElement('div');
      modeRow.style.cssText = 'display:flex;gap:1rem;align-items:center;flex-wrap:wrap;margin:0.4rem 0 0.65rem;';

      const modeSel = document.createElement('select');
      modeSel.innerHTML = '<option value="text">Basis: Text / Formel-Kasten</option><option value="image">Basis: Bild-URL</option>';
      modeSel.value = block.mode === 'image' ? 'image' : 'text';
      modeSel.style.cssText = 'padding:0.35rem 0.6rem;border:1px solid #CBD5E1;border-radius:8px;font-size:0.82rem;';

      const stepLbl = document.createElement('label');
      stepLbl.style.cssText = 'display:inline-flex;align-items:center;gap:0.4rem;font-size:0.82rem;font-weight:600;color:#334155;';
      const stepChk = document.createElement('input');
      stepChk.type = 'checkbox';
      stepChk.checked = Boolean(block.stepMode);
      stepChk.addEventListener('change', () => {
        block.stepMode = stepChk.checked;
        helpers.scheduleAutoSave();
      });
      stepLbl.append(stepChk, document.createTextNode('Standardmäßig schrittweise aufdecken'));
      modeRow.append(modeSel, stepLbl);
      card.appendChild(modeRow);

      const contentFieldWrap = document.createElement('div');
      const stageHost = document.createElement('div');
      stageHost.style.margin = '0.65rem 0';
      const notesListWrap = document.createElement('div');
      notesListWrap.style.cssText = 'display:flex;flex-direction:column;gap:0.45rem;';

      const rebuild = () => {
        contentFieldWrap.innerHTML = '';
        if (block.mode === 'image') {
          contentFieldWrap.appendChild(
            helpers.createInputField('Bild-URL', block.imageSrc || '', (v) => {
              block.imageSrc = v;
              refreshStage();
            }, 'https://… oder assets/…')
          );
        } else {
          contentFieldWrap.appendChild(
            helpers.createTextareaField('Beispiel-Text (**fett**, *kursiv*)', block.contentText || '', (v) => {
              block.contentText = v;
              refreshStage();
            }, 'Text oder Formel für das Beispiel …', 3)
          );
        }
        refreshStage();
        renderNotesList();
      };

      const refreshStage = () => {
        stageHost.innerHTML = '<p style="margin:0 0 0.35rem;font-size:0.76rem;color:#64748B;">Ziehe die nummerierten Punkte (Pfeilspitzen) und die Erklär-Kästchen frei mit der Maus:</p>';
        const { stage } = buildStage(block, {
          editable: true,
          stepMode: false,
          onChange: () => helpers.scheduleAutoSave()
        });
        stageHost.appendChild(stage);
      };

      const renderNotesList = () => {
        notesListWrap.innerHTML = '';
        block.notes.forEach((n, i) => {
          const row = document.createElement('div');
          row.style.cssText = 'display:grid;grid-template-columns:28px 1fr 96px 30px;gap:0.45rem;align-items:center;';

          const num = document.createElement('span');
          num.style.cssText = 'font-weight:700;font-size:0.82rem;color:#1D4ED8;text-align:center;';
          num.textContent = `${i + 1}.`;

          const inp = document.createElement('input');
          inp.type = 'text';
          inp.value = n.text || '';
          inp.placeholder = 'Erklär-Hinweis für diesen Pfeil …';
          inp.style.cssText = 'padding:0.4rem 0.6rem;border:1px solid #CBD5E1;border-radius:8px;font-size:0.84rem;';
          inp.addEventListener('input', () => {
            n.text = inp.value;
            refreshStage();
            helpers.scheduleAutoSave();
          });

          const colSel = document.createElement('select');
          colSel.style.cssText = 'padding:0.38rem 0.4rem;border:1px solid #CBD5E1;border-radius:8px;font-size:0.8rem;';
          colSel.innerHTML = '<option value="blue">Blau</option><option value="teal">Türkis</option><option value="amber">Gelb</option><option value="red">Rot</option>';
          colSel.value = n.color || 'blue';
          colSel.addEventListener('change', () => {
            n.color = colSel.value;
            refreshStage();
            helpers.scheduleAutoSave();
          });

          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'sidebar-toggle';
          del.textContent = '×';
          del.addEventListener('click', () => {
            block.notes.splice(i, 1);
            refreshStage();
            renderNotesList();
            helpers.scheduleAutoSave();
          });

          row.append(num, inp, colSel, del);
          notesListWrap.appendChild(row);
        });
      };

      modeSel.addEventListener('change', () => {
        block.mode = modeSel.value;
        rebuild();
        helpers.scheduleAutoSave();
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'sidebar-toggle';
      addBtn.style.marginTop = '0.5rem';
      addBtn.textContent = '+ Pfeil-Hinweis hinzufügen';
      addBtn.addEventListener('click', () => {
        block.notes.push({
          text: 'Neuer Hinweis',
          color: 'blue',
          tx: 50,
          ty: 50,
          lx: 20 + ((block.notes.length * 18) % 60),
          ly: 15
        });
        refreshStage();
        renderNotesList();
        helpers.scheduleAutoSave();
      });

      card.append(contentFieldWrap, stageHost, notesListWrap, addBtn);
      rebuild();
    }
  };
})();
