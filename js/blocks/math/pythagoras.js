(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PRESETS = [
    { label: 'Klassiker (3, 4 → c=5)', a: 3, b: 4, solveFor: 'c' },
    { label: 'Hypotenuse (6, 8 → c=10)', a: 6, b: 8, solveFor: 'c' },
    { label: 'Kathete a (b=12, c=13)', a: 5, b: 12, solveFor: 'a' }
  ];

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function fmt(v) {
    return String(Math.round(v * 100) / 100).replace('.', ',');
  }

  function buildPythagorasSvg(a, b, c, solveFor, showAnswer) {
    const svg = elSvg('svg', { viewBox: '0 0 420 220', class: 'geo-svg-canvas' });
    svg.style.maxWidth = '420px';
    svg.style.margin = '0 auto 0.85rem';
    svg.style.display = 'block';

    // Clean right triangle: C(110, 175), A(110, 65), B(290, 175)
    const xC = 120, yC = 172, xA = 120, yA = 62, xB = 290, yB = 172;

    // Subtle kathete squares hint
    svg.appendChild(elSvg('rect', { x: xC - 52, y: yA + 28, width: 52, height: 52, fill: '#EFF6FF', stroke: '#BFDBFE', 'stroke-width': 1, rx: 4 }));
    const sqA = elSvg('text', { x: xC - 26, y: yA + 58, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#1D4ED8' });
    sqA.textContent = 'a²';
    svg.appendChild(sqA);

    svg.appendChild(elSvg('rect', { x: xC + 55, y: yC + 6, width: 56, height: 34, fill: '#F0FDFA', stroke: '#99F6E4', 'stroke-width': 1, rx: 4 }));
    const sqB = elSvg('text', { x: xC + 83, y: yC + 27, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#0F766E' });
    sqB.textContent = 'b²';
    svg.appendChild(sqB);

    // Triangle fill
    svg.appendChild(elSvg('polygon', {
      points: `${xC},${yC} ${xA},${yA} ${xB},${yB}`,
      fill: '#EFF6FF',
      stroke: '#1D4ED8',
      'stroke-width': 2.4,
      'stroke-linejoin': 'round'
    }));

    // Right angle marker at C
    svg.appendChild(elSvg('path', {
      d: `M ${xC} ${yC - 18} A 18 18 0 0 1 ${xC + 18} ${yC}`,
      fill: 'none',
      stroke: '#1D4ED8',
      'stroke-width': 1.5
    }));
    svg.appendChild(elSvg('circle', { cx: xC + 6.5, cy: yC - 6.5, r: 2, fill: '#1D4ED8' }));

    const lblA = solveFor === 'a' && !showAnswer ? 'a = ?' : `a = ${fmt(a)} cm`;
    const lblB = solveFor === 'b' && !showAnswer ? 'b = ?' : `b = ${fmt(b)} cm`;
    const lblC = solveFor === 'c' && !showAnswer ? 'c = ?' : `c = ${fmt(c)} cm`;

    const tA = elSvg('text', { x: xC - 10, y: (yA + yC) / 2, 'text-anchor': 'end', 'font-size': 12.5, 'font-weight': 700, fill: solveFor === 'a' ? '#DC2626' : '#0F172A' });
    tA.textContent = lblA;
    const tB = elSvg('text', { x: (xC + xB) / 2, y: yC - 8, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: solveFor === 'b' ? '#DC2626' : '#0F172A' });
    tB.textContent = lblB;
    const tC = elSvg('text', { x: (xA + xB) / 2 + 12, y: (yA + yB) / 2 - 10, 'text-anchor': 'start', 'font-size': 13, 'font-weight': 700, fill: solveFor === 'c' ? '#DC2626' : '#1D4ED8' });
    tC.textContent = lblC;

    svg.append(tA, tB, tC);
    return svg;
  }

  registry.math_pythagoras = {
    label: 'Mathematik: Satz des Pythagoras',
    isExercise: true,
    defaultBlock: () => ({
      type: 'math_pythagoras',
      title: 'Satz des Pythagoras',
      displayMode: 'exercise',
      solveFor: 'c',
      a: 3,
      b: 4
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
          block.a = p.a;
          block.b = p.b;
          block.solveFor = p.solveFor;
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        });
        presetRow.appendChild(btn);
      });
      card.appendChild(presetRow);

      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const dWrap = document.createElement('div');
      dWrap.className = 'form-field';
      const dLbl = document.createElement('label');
      dLbl.textContent = 'Darstellung';
      const dSel = document.createElement('select');
      dSel.innerHTML =
        '<option value="exercise">Interaktive Aufgabe</option>' +
        '<option value="example">Beispiel im Text (inkl. Rechenweg)</option>';
      dSel.value = block.displayMode || 'exercise';
      dSel.addEventListener('change', () => { block.displayMode = dSel.value; helpers.scheduleAutoSave(); });
      dWrap.append(dLbl, dSel);
      card.appendChild(dWrap);

      const sWrap = document.createElement('div');
      sWrap.className = 'form-field';
      const sLbl = document.createElement('label');
      sLbl.textContent = 'Gesuchte Seite';
      const sSel = document.createElement('select');
      sSel.innerHTML =
        '<option value="c">Hypotenuse c berechnen</option>' +
        '<option value="a">Kathete a berechnen</option>' +
        '<option value="b">Kathete b berechnen</option>';
      sSel.value = block.solveFor || 'c';
      sSel.addEventListener('change', () => { block.solveFor = sSel.value; helpers.scheduleAutoSave(); });
      sWrap.append(sLbl, sSel);
      card.appendChild(sWrap);

      const row = document.createElement('div');
      row.className = 'pair-editor-row';
      row.style.gridTemplateColumns = '1fr 1fr';
      row.append(
        helpers.createInputField('Kathete a (cm)', String(block.a ?? 3), (v) => (block.a = Math.max(0.5, parseFloat(v) || 3))),
        helpers.createInputField('Kathete b (cm)', String(block.b ?? 4), (v) => (block.b = Math.max(0.5, parseFloat(v) || 4)))
      );
      card.appendChild(row);
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const isExample = (block.displayMode || 'exercise') === 'example';
      const a = Math.max(0.5, Number(block.a ?? 3));
      const b = Math.max(0.5, Number(block.b ?? 4));
      const c = Math.round(Math.hypot(a, b) * 100) / 100;
      const solveFor = block.solveFor || 'c';
      const expected = solveFor === 'a' ? a : (solveFor === 'b' ? b : c);

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Satz des Pythagoras';
      const badge = document.createElement('span');
      badge.className = 'interactive-tag';
      badge.textContent = isExample ? 'Rechenbeispiel' : 'Pythagoras';
      head.append(t, badge);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      if (!isExample) {
        const prompt = document.createElement('p');
        prompt.className = 'ix-prompt';
        prompt.textContent = `Berechne die fehlende Seite ${solveFor} im rechtwinkligen Dreieck (auf 2 Nachkommastellen gerundet).`;
        body.appendChild(prompt);
      }

      const svgWrap = document.createElement('div');
      const renderSvg = (showAns) => {
        svgWrap.innerHTML = '';
        svgWrap.appendChild(buildPythagorasSvg(a, b, c, solveFor, showAns));
      };
      renderSvg(isExample);
      body.appendChild(svgWrap);

      if (isExample) {
        const stepBox = document.createElement('div');
        stepBox.className = 'formula-block';
        stepBox.style.margin = '0.5rem 0 0';
        stepBox.innerHTML = `<strong>a² + b² = c²</strong> &nbsp;→&nbsp; ${fmt(a)}² + ${fmt(b)}² = ${fmt(a * a + b * b)} &nbsp;→&nbsp; <strong>c = √${fmt(a * a + b * b)} = ${fmt(c)} cm</strong>`;
        body.appendChild(stepBox);
      } else {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;gap:0.5rem;margin-bottom:0.85rem;';
        const lbl = document.createElement('span');
        lbl.style.fontWeight = '700';
        lbl.textContent = `${solveFor} =`;
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'ix-blank-input';
        inp.style.width = '130px';
        inp.placeholder = 'z. B. 5';
        const u = document.createElement('span');
        u.style.fontWeight = '600';
        u.textContent = 'cm';
        row.append(lbl, inp, u);
        body.appendChild(row);

        const actions = document.createElement('div');
        actions.className = 'ix-actions';
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-primary';
        checkBtn.textContent = 'Überprüfen';
        const fb = document.createElement('span');
        fb.className = 'ix-feedback';

        checkBtn.addEventListener('click', () => {
          const val = parseFloat((inp.value || '').replace(',', '.').trim());
          if (isNaN(val)) {
            fb.textContent = 'Bitte gib eine gültige Zahl ein.';
            fb.className = 'ix-feedback is-err';
            return;
          }
          const ok = Math.abs(val - expected) <= 0.12;
          inp.classList.toggle('is-correct', ok);
          inp.classList.toggle('is-wrong', !ok);
          if (ok) renderSvg(true);
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = ok
            ? `Richtig! ${solveFor} = ${fmt(expected)} cm.` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : 'Noch nicht ganz. Tipp: Nutze a² + b² = c² und ziehe am Ende die Wurzel!';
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
