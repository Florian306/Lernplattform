(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PRESETS = [
    { label: '0 bis 100', min: 0, max: 100, step: 10, target: 65, mode: 'mark' },
    { label: 'Negative (-10 bis 10)', min: -10, max: 10, step: 2, target: -3, mode: 'mark' },
    { label: 'Dezimal (0 bis 2)', min: 0, max: 2, step: 0.2, target: 1.3, mode: 'read' }
  ];

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function fmtNum(v) {
    const rounded = Math.round(v * 100) / 100;
    return String(rounded).replace('.', ',');
  }

  registry.math_number_line = {
    label: 'Mathematik: Zahlenstrahl',
    isExercise: true,
    defaultBlock: () => ({
      type: 'math_number_line',
      title: 'Zahlenstrahl-Übung',
      mode: 'mark',
      min: -10,
      max: 10,
      step: 2,
      target: -3
    }),
    renderEditor(card, block, helpers) {
      const presetRow = document.createElement('div');
      presetRow.className = 'wp-doc-meta';
      presetRow.style.marginBottom = '0.65rem';
      PRESETS.forEach((p) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'inserter-btn';
        btn.textContent = p.label;
        btn.addEventListener('click', () => {
          block.min = p.min;
          block.max = p.max;
          block.step = p.step;
          block.target = p.target;
          block.mode = p.mode;
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        });
        presetRow.appendChild(btn);
      });
      card.appendChild(presetRow);

      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const mWrap = document.createElement('div');
      mWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Aufgaben-Modus';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="mark">Aufgabe: Zahl auf dem Zahlenstrahl markieren</option>' +
        '<option value="read">Aufgabe: Markierte Zahl ablesen</option>' +
        '<option value="example">Beispiel im Text (fertig markiert, ohne Aufgabe)</option>';
      sel.value = block.mode || 'mark';
      sel.addEventListener('change', () => { block.mode = sel.value; helpers.scheduleAutoSave(); });
      mWrap.append(lbl, sel);
      card.appendChild(mWrap);

      const row = document.createElement('div');
      row.className = 'pair-editor-row';
      row.style.gridTemplateColumns = 'repeat(4, 1fr)';
      row.append(
        helpers.createInputField('Start (Min)', String(block.min ?? -10), (v) => (block.min = parseFloat(v) || 0)),
        helpers.createInputField('Ende (Max)', String(block.max ?? 10), (v) => (block.max = parseFloat(v) || 10)),
        helpers.createInputField('Schrittweite', String(block.step ?? 2), (v) => (block.step = Math.max(0.05, parseFloat(v) || 1))),
        helpers.createInputField('Gesuchte Zahl', String(block.target ?? -3), (v) => (block.target = parseFloat(v) || 0))
      );
      card.appendChild(row);
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Zahlenstrahl-Übung';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = (block.mode || 'mark') === 'example' ? 'Beispiel' : 'Zahlenstrahl';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const mode = block.mode || 'mark';
      const min = Number(block.min ?? -10);
      const max = Number(block.max ?? 10);
      const range = Math.max(0.1, max - min);
      const step = Math.max(0.05, Number(block.step ?? 2));
      const target = Number(block.target ?? 0);

      if (mode !== 'example') {
        const prompt = document.createElement('p');
        prompt.className = 'ix-prompt';
        prompt.textContent = mode === 'mark'
          ? `Markiere die Zahl ${fmtNum(target)} durch Klicken auf dem Zahlenstrahl.`
          : 'Lies die markierte Zahl vom Zahlenstrahl ab und gib sie unten ein.';
        body.appendChild(prompt);
      }

      const padL = 36, padR = 36, w = 560, h = 110, lineY = 62;
      const plotW = w - padL - padR;
      const xForVal = (v) => padL + ((v - min) / range) * plotW;

      const svg = elSvg('svg', { viewBox: `0 0 ${w} ${h}`, class: 'geo-svg-canvas' });
      svg.style.width = '100%';
      svg.style.maxHeight = '120px';
      svg.style.marginBottom = '0.85rem';
      if (mode === 'mark') svg.style.cursor = 'pointer';

      let userVal = null;
      let revealed = mode === 'example';

      const draw = () => {
        svg.innerHTML = '';

        // Main axis line + arrow
        svg.appendChild(elSvg('line', { x1: padL - 10, y1: lineY, x2: w - padR + 14, y2: lineY, stroke: '#1E293B', 'stroke-width': 2 }));
        svg.appendChild(elSvg('polygon', { points: `${w - padR + 18},${lineY} ${w - padR + 9},${lineY - 5} ${w - padR + 9},${lineY + 5}`, fill: '#1E293B' }));

        // Ticks & labels
        const halfStep = step / 2;
        const count = Math.round(range / halfStep);
        for (let i = 0; i <= count; i++) {
          const v = min + i * halfStep;
          if (v > max + 1e-6) break;
          const x = xForVal(v);
          const isMajor = i % 2 === 0;
          const isZero = Math.abs(v) < 1e-6;
          svg.appendChild(elSvg('line', {
            x1: x,
            y1: lineY - (isMajor ? 9 : 5),
            x2: x,
            y2: lineY + (isMajor ? 9 : 5),
            stroke: isZero ? '#1D4ED8' : '#334155',
            'stroke-width': isZero ? 2.4 : (isMajor ? 1.6 : 1)
          }));
          if (isMajor) {
            const lbl = elSvg('text', {
              x,
              y: lineY + 26,
              'text-anchor': 'middle',
              'font-size': 11.5,
              'font-weight': isZero ? 700 : 500,
              fill: isZero ? '#1D4ED8' : '#475569'
            });
            lbl.textContent = fmtNum(v);
            svg.appendChild(lbl);
          }
        }

        // Target pin (in read mode or after reveal)
        if (mode === 'read' || revealed) {
          const tx = xForVal(target);
          svg.appendChild(elSvg('line', { x1: tx, y1: 20, x2: tx, y2: lineY - 2, stroke: revealed ? '#16A34A' : '#1D4ED8', 'stroke-width': 2.2 }));
          svg.appendChild(elSvg('circle', { cx: tx, cy: lineY, r: 6, fill: revealed ? '#16A34A' : '#1D4ED8', stroke: '#FFFFFF', 'stroke-width': 2 }));
          const qTxt = elSvg('text', { x: tx, y: 15, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: revealed ? '#15803D' : '#1D4ED8' });
          qTxt.textContent = revealed ? fmtNum(target) : '?';
          svg.appendChild(qTxt);
        }

        // User pin (in mark mode)
        if (mode === 'mark' && userVal !== null) {
          const ux = xForVal(userVal);
          svg.appendChild(elSvg('circle', { cx: ux, cy: lineY, r: 6.5, fill: '#1D4ED8', stroke: '#FFFFFF', 'stroke-width': 2 }));
          const uTxt = elSvg('text', { x: ux, y: lineY - 14, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#1D4ED8' });
          uTxt.textContent = fmtNum(userVal);
          svg.appendChild(uTxt);
        }
      };

      if (mode === 'mark') {
        svg.addEventListener('click', (e) => {
          const rect = svg.getBoundingClientRect();
          const sx = ((e.clientX - rect.left) / rect.width) * w;
          const raw = min + ((sx - padL) / plotW) * range;
          const clamped = Math.max(min, Math.min(max, raw));
          const snap = step / 2;
          userVal = Math.round((clamped - min) / snap) * snap + min;
          userVal = Math.round(userVal * 100) / 100;
          draw();
        });
      }

      body.appendChild(svg);
      draw();

      let readInp = null;
      if (mode === 'read') {
        const inpRow = document.createElement('div');
        inpRow.style.cssText = 'display:flex;align-items:center;gap:0.5rem;margin-bottom:0.75rem;';
        const l = document.createElement('span');
        l.style.fontWeight = '600';
        l.textContent = 'Abgelesene Zahl:';
        readInp = document.createElement('input');
        readInp.type = 'text';
        readInp.className = 'ix-blank-input';
        readInp.style.width = '130px';
        readInp.placeholder = 'z. B. -3';
        inpRow.append(l, readInp);
        body.appendChild(inpRow);
      }

      if (mode !== 'example') {
        const actions = document.createElement('div');
        actions.className = 'ix-actions';
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-primary';
        checkBtn.textContent = 'Überprüfen';
        const fb = document.createElement('span');
        fb.className = 'ix-feedback';

        checkBtn.addEventListener('click', () => {
          const tol = step * 0.15;
          let ok = false;
          if (mode === 'mark') {
            if (userVal === null) {
              fb.textContent = 'Klicke zuerst auf den Zahlenstrahl, um deine Markierung zu setzen.';
              fb.className = 'ix-feedback is-err';
              return;
            }
            ok = Math.abs(userVal - target) <= tol;
          } else {
            const val = parseFloat((readInp.value || '').replace(',', '.').trim());
            if (isNaN(val)) {
              fb.textContent = 'Bitte gib eine Zahl ein.';
              fb.className = 'ix-feedback is-err';
              return;
            }
            ok = Math.abs(val - target) <= tol;
            readInp.classList.toggle('is-correct', ok);
            readInp.classList.toggle('is-wrong', !ok);
          }
          revealed = true;
          draw();
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = ok
            ? `Perfekt! Die Zahl ist ${fmtNum(target)}.` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `Noch nicht ganz – die gesuchte Stelle (${fmtNum(target)}) ist jetzt grün markiert.`;
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        });

        actions.append(checkBtn, fb);
        body.appendChild(actions);
      }
      box.appendChild(body);
      return box;
    }
  };
})();
