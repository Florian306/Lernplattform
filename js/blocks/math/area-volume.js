(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const SHAPES = {
    triangle: {
      name: 'Dreieck (Fläche A)',
      unit: 'cm²',
      formula: 'A = ½ · g · h',
      calc: (a, b) => +(0.5 * a * b).toFixed(2),
      labels: ['Grundseite g (cm)', 'Höhe h (cm)']
    },
    circle: {
      name: 'Kreis (Fläche A)',
      unit: 'cm²',
      formula: 'A = π · r²',
      calc: (a) => +(Math.PI * a * a).toFixed(2),
      labels: ['Radius r (cm)', '(nicht benötigt)']
    },
    cuboid: {
      name: 'Quader (Volumen V)',
      unit: 'cm³',
      formula: 'V = a · b · c',
      calc: (a, b, c) => +(a * b * c).toFixed(2),
      labels: ['Länge a (cm)', 'Breite b (cm)', 'Höhe c (cm)']
    },
    cylinder: {
      name: 'Zylinder (Volumen V)',
      unit: 'cm³',
      formula: 'V = π · r² · h',
      calc: (a, b) => +(Math.PI * a * a * b).toFixed(2),
      labels: ['Radius r (cm)', 'Höhe h (cm)']
    }
  };

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function fmt(v) {
    return String(Math.round(v * 100) / 100).replace('.', ',');
  }

  function buildShapeSvg(shape, a, b, c) {
    const svg = elSvg('svg', { viewBox: '0 0 360 170', class: 'geo-svg-canvas' });
    svg.style.maxWidth = '360px';
    svg.style.margin = '0 auto 0.85rem';
    svg.style.display = 'block';

    if (shape === 'triangle') {
      svg.appendChild(elSvg('polygon', { points: '65,140 295,140 165,30', fill: '#EFF6FF', stroke: '#1D4ED8', 'stroke-width': 2.2 }));
      svg.appendChild(elSvg('line', { x1: 165, y1: 30, x2: 165, y2: 140, stroke: '#0D9488', 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }));
      const tg = elSvg('text', { x: 180, y: 158, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#0F172A' });
      tg.textContent = `g = ${fmt(a)} cm`;
      const th = elSvg('text', { x: 173, y: 92, 'font-size': 12, 'font-weight': 700, fill: '#0F766E' });
      th.textContent = `h = ${fmt(b)} cm`;
      svg.append(tg, th);
    } else if (shape === 'circle') {
      svg.appendChild(elSvg('circle', { cx: 180, cy: 85, r: 58, fill: '#EFF6FF', stroke: '#1D4ED8', 'stroke-width': 2.2 }));
      svg.appendChild(elSvg('line', { x1: 180, y1: 85, x2: 238, y2: 85, stroke: '#0D9488', 'stroke-width': 2 }));
      svg.appendChild(elSvg('circle', { cx: 180, cy: 85, r: 3, fill: '#1D4ED8' }));
      const tr = elSvg('text', { x: 209, y: 78, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#0F766E' });
      tr.textContent = `r = ${fmt(a)} cm`;
      svg.appendChild(tr);
    } else if (shape === 'cuboid') {
      // Front face + 3D top/side
      svg.appendChild(elSvg('polygon', { points: '90,62 225,62 260,34 125,34', fill: '#DBEAFE', stroke: '#1D4ED8', 'stroke-width': 1.8 }));
      svg.appendChild(elSvg('polygon', { points: '225,62 260,34 260,112 225,140', fill: '#BFDBFE', stroke: '#1D4ED8', 'stroke-width': 1.8 }));
      svg.appendChild(elSvg('rect', { x: 90, y: 62, width: 135, height: 78, fill: '#EFF6FF', stroke: '#1D4ED8', 'stroke-width': 2 }));
      const ta = elSvg('text', { x: 158, y: 158, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#0F172A' });
      ta.textContent = `a = ${fmt(a)} cm`;
      const tb = elSvg('text', { x: 256, y: 138, 'font-size': 12, 'font-weight': 700, fill: '#0F766E' });
      tb.textContent = `b = ${fmt(b)} cm`;
      const tc = elSvg('text', { x: 82, y: 105, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: '#1D4ED8' });
      tc.textContent = `c = ${fmt(c)} cm`;
      svg.append(ta, tb, tc);
    } else {
      // Cylinder
      svg.appendChild(elSvg('path', { d: 'M 125 44 L 125 126 A 55 16 0 0 0 235 126 L 235 44 Z', fill: '#EFF6FF', stroke: '#1D4ED8', 'stroke-width': 2 }));
      svg.appendChild(elSvg('ellipse', { cx: 180, cy: 44, rx: 55, ry: 16, fill: '#DBEAFE', stroke: '#1D4ED8', 'stroke-width': 2 }));
      svg.appendChild(elSvg('line', { x1: 180, y1: 44, x2: 235, y2: 44, stroke: '#0D9488', 'stroke-width': 1.8 }));
      const tr = elSvg('text', { x: 207, y: 38, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#0F766E' });
      tr.textContent = `r = ${fmt(a)} cm`;
      const th = elSvg('text', { x: 245, y: 90, 'font-size': 12, 'font-weight': 700, fill: '#1D4ED8' });
      th.textContent = `h = ${fmt(b)} cm`;
      svg.append(tr, th);
    }

    return svg;
  }

  registry.math_area_volume = {
    label: 'Mathematik: Flächen & Körper (A / V)',
    isExercise: true,
    defaultBlock: () => ({
      type: 'math_area_volume',
      title: 'Flächeninhalt & Volumen berechnen',
      displayMode: 'exercise',
      shape: 'triangle',
      a: 8,
      b: 5,
      c: 4
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const dWrap = document.createElement('div');
      dWrap.className = 'form-field';
      const dLbl = document.createElement('label');
      dLbl.textContent = 'Darstellung';
      const dSel = document.createElement('select');
      dSel.innerHTML =
        '<option value="exercise">Interaktive Aufgabe</option>' +
        '<option value="example">Beispiel im Text (mit Formel & Lösung)</option>';
      dSel.value = block.displayMode || 'exercise';
      dSel.addEventListener('change', () => { block.displayMode = dSel.value; helpers.scheduleAutoSave(); });
      dWrap.append(dLbl, dSel);
      card.appendChild(dWrap);

      const sWrap = document.createElement('div');
      sWrap.className = 'form-field';
      const sLbl = document.createElement('label');
      sLbl.textContent = 'Figur / Körper';
      const sSel = document.createElement('select');
      Object.keys(SHAPES).forEach((k) => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = SHAPES[k].name;
        sSel.appendChild(opt);
      });
      sSel.value = block.shape || 'triangle';
      sSel.addEventListener('change', () => {
        block.shape = sSel.value;
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      sWrap.append(sLbl, sSel);
      card.appendChild(sWrap);

      const meta = SHAPES[block.shape || 'triangle'] || SHAPES.triangle;
      const row = document.createElement('div');
      row.className = 'pair-editor-row';
      row.style.gridTemplateColumns = block.shape === 'cuboid' ? '1fr 1fr 1fr' : '1fr 1fr';
      row.appendChild(helpers.createInputField(meta.labels[0], String(block.a ?? 8), (v) => (block.a = Math.max(0.5, parseFloat(v) || 1))));
      if (block.shape !== 'circle') {
        row.appendChild(helpers.createInputField(meta.labels[1], String(block.b ?? 5), (v) => (block.b = Math.max(0.5, parseFloat(v) || 1))));
      }
      if (block.shape === 'cuboid') {
        row.appendChild(helpers.createInputField(meta.labels[2], String(block.c ?? 4), (v) => (block.c = Math.max(0.5, parseFloat(v) || 1))));
      }
      card.appendChild(row);
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const isExample = (block.displayMode || 'exercise') === 'example';
      const shape = block.shape || 'triangle';
      const meta = SHAPES[shape] || SHAPES.triangle;
      const a = Math.max(0.5, Number(block.a ?? 8));
      const b = Math.max(0.5, Number(block.b ?? 5));
      const c = Math.max(0.5, Number(block.c ?? 4));
      const expected = meta.calc(a, b, c);

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || meta.name;
      const badge = document.createElement('span');
      badge.className = 'interactive-tag';
      badge.textContent = isExample ? 'Rechenbeispiel' : 'Geometrie';
      head.append(t, badge);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      if (!isExample) {
        const prompt = document.createElement('p');
        prompt.className = 'ix-prompt';
        prompt.textContent = `Berechne für die abgebildete Figur (${meta.name}) das Ergebnis in ${meta.unit} (auf 2 Nachkommastellen gerundet).`;
        body.appendChild(prompt);
      }

      body.appendChild(buildShapeSvg(shape, a, b, c));

      if (isExample) {
        const sol = document.createElement('div');
        sol.className = 'formula-block';
        sol.style.margin = '0.4rem 0 0';
        sol.innerHTML = `<strong>${meta.formula}</strong> &nbsp;→&nbsp; <strong>Ergebnis: ${fmt(expected)} ${meta.unit}</strong>`;
        body.appendChild(sol);
      } else {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;gap:0.5rem;margin-bottom:0.85rem;';
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'ix-blank-input';
        inp.style.width = '140px';
        inp.placeholder = `Ergebnis (${meta.unit})`;
        const u = document.createElement('span');
        u.style.fontWeight = '600';
        u.textContent = meta.unit;
        row.append(inp, u);
        body.appendChild(row);

        const actions = document.createElement('div');
        actions.className = 'ix-actions';
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-primary';
        checkBtn.textContent = 'Überprüfen';
        const hintBtn = document.createElement('button');
        hintBtn.type = 'button';
        hintBtn.className = 'inserter-btn';
        hintBtn.textContent = '? Formel';
        const fb = document.createElement('span');
        fb.className = 'ix-feedback';

        hintBtn.addEventListener('click', () => {
          fb.textContent = `Formel: ${meta.formula}`;
          fb.className = 'ix-feedback';
        });

        checkBtn.addEventListener('click', () => {
          const val = parseFloat((inp.value || '').replace(',', '.').trim());
          if (isNaN(val)) {
            fb.textContent = 'Bitte gib eine Zahl ein.';
            fb.className = 'ix-feedback is-err';
            return;
          }
          const tol = Math.max(0.2, expected * 0.015);
          const ok = Math.abs(val - expected) <= tol;
          inp.classList.toggle('is-correct', ok);
          inp.classList.toggle('is-wrong', !ok);
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = ok
            ? `Perfekt! (${fmt(expected)} ${meta.unit})` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `Noch nicht ganz. Tipp: ${meta.formula}`;
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        });

        actions.append(checkBtn, hintBtn, fb);
        body.appendChild(actions);
      }

      box.appendChild(body);
      return box;
    }
  };
})();
