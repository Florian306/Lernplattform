(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  registry.math_prob_sim = {
    label: 'Mathematik: Zufalls-Simulator (Urne, Würfel, Münze)',
    isExercise: false,
    defaultBlock: () => ({
      type: 'math_prob_sim',
      title: 'Zufallsexperiment: Gesetz der großen Zahlen',
      experiment: 'dice',
      urnBlue: 3,
      urnRed: 2
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const eWrap = document.createElement('div');
      eWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Zufallsexperiment';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="dice">Fairer Würfel (1 bis 6)</option>' +
        '<option value="coin">Münzwurf (Kopf / Zahl)</option>' +
        '<option value="urn">Urne mit blauen & roten Kugeln (mit Zurücklegen)</option>';
      sel.value = block.experiment || 'dice';
      sel.addEventListener('change', () => {
        block.experiment = sel.value;
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      eWrap.append(lbl, sel);
      card.appendChild(eWrap);

      if (block.experiment === 'urn') {
        const row = document.createElement('div');
        row.className = 'pair-editor-row';
        row.style.gridTemplateColumns = '1fr 1fr';
        row.append(
          helpers.createInputField('Blaue Kugeln', String(block.urnBlue ?? 3), (v) => (block.urnBlue = Math.max(1, parseInt(v, 10) || 1))),
          helpers.createInputField('Rote Kugeln', String(block.urnRed ?? 2), (v) => (block.urnRed = Math.max(1, parseInt(v, 10) || 1)))
        );
        card.appendChild(row);
      }
    },
    renderPlayer(block) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const exp = block.experiment || 'dice';
      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Zufalls-Simulator';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = exp === 'dice' ? 'Würfel' : (exp === 'coin' ? 'Münze' : 'Urne');
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      let outcomes = [];
      if (exp === 'dice') {
        outcomes = [1, 2, 3, 4, 5, 6].map((n) => ({ label: String(n), prob: 1 / 6, color: '#1D4ED8' }));
      } else if (exp === 'coin') {
        outcomes = [
          { label: 'Kopf', prob: 0.5, color: '#1D4ED8' },
          { label: 'Zahl', prob: 0.5, color: '#0D9488' }
        ];
      } else {
        const blue = Math.max(1, Number(block.urnBlue ?? 3));
        const red = Math.max(1, Number(block.urnRed ?? 2));
        const sum = blue + red;
        outcomes = [
          { label: `Blau (${blue})`, prob: blue / sum, color: '#1D4ED8' },
          { label: `Rot (${red})`, prob: red / sum, color: '#DC2626' }
        ];
      }

      const counts = outcomes.map(() => 0);
      let total = 0;

      const infoRow = document.createElement('div');
      infoRow.style.cssText = 'display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem;font-size:0.86rem;color:#475569;';
      const totalSpan = document.createElement('strong');
      totalSpan.textContent = 'Versuche: 0';
      const lastSpan = document.createElement('span');
      lastSpan.textContent = 'Gestrichelte Linie = theoretische Wahrscheinlichkeit';
      infoRow.append(totalSpan, lastSpan);
      body.appendChild(infoRow);

      const svg = elSvg('svg', { viewBox: '0 0 520 190', class: 'geo-svg-canvas' });
      svg.style.width = '100%';
      svg.style.maxHeight = '200px';
      svg.style.marginBottom = '0.85rem';
      body.appendChild(svg);

      const draw = () => {
        svg.innerHTML = '';
        const padL = 42, padR = 20, padT = 18, padB = 34;
        const plotW = 520 - padL - padR;
        const plotH = 190 - padT - padB;
        const maxPct = exp === 'dice' ? 0.4 : 1.0;

        // Horizontal grid
        const ticks = exp === 'dice' ? [0, 0.1, 0.2, 0.3, 0.4] : [0, 0.25, 0.5, 0.75, 1.0];
        ticks.forEach((p) => {
          const y = padT + plotH - (p / maxPct) * plotH;
          svg.appendChild(elSvg('line', { x1: padL, y1: y, x2: 520 - padR, y2: y, stroke: '#E2E8F0', 'stroke-width': 1 }));
          const lbl = elSvg('text', { x: padL - 6, y: y + 4, 'text-anchor': 'end', 'font-size': 10, fill: '#64748B' });
          lbl.textContent = `${Math.round(p * 100)}%`;
          svg.appendChild(lbl);
        });

        const colW = plotW / outcomes.length;
        outcomes.forEach((o, i) => {
          const rel = total > 0 ? counts[i] / total : 0;
          const barH = Math.min(plotH, (rel / maxPct) * plotH);
          const bx = padL + i * colW + colW * 0.2;
          const bw = colW * 0.6;
          const by = padT + plotH - barH;

          svg.appendChild(elSvg('rect', {
            x: bx,
            y: by,
            width: bw,
            height: Math.max(0, barH),
            rx: 5,
            fill: o.color,
            'fill-opacity': 0.85
          }));

          // Theoretical probability dashed line
          const ty = padT + plotH - (o.prob / maxPct) * plotH;
          svg.appendChild(elSvg('line', {
            x1: bx - 4,
            y1: ty,
            x2: bx + bw + 4,
            y2: ty,
            stroke: '#0F172A',
            'stroke-width': 1.6,
            'stroke-dasharray': '4 3'
          }));

          const vTxt = elSvg('text', { x: bx + bw / 2, y: Math.max(padT + 10, by - 5), 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#0F172A' });
          vTxt.textContent = total > 0 ? `${(rel * 100).toFixed(1)}%` : '0%';
          svg.appendChild(vTxt);

          const xTxt = elSvg('text', { x: bx + bw / 2, y: padT + plotH + 18, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: '#334155' });
          xTxt.textContent = o.label;
          svg.appendChild(xTxt);
        });

        totalSpan.textContent = `Versuche: ${total.toLocaleString('de-DE')}`;
      };

      const runTrials = (n) => {
        let lastIdx = 0;
        for (let t = 0; t < n; t++) {
          const r = Math.random();
          let acc = 0;
          for (let i = 0; i < outcomes.length; i++) {
            acc += outcomes[i].prob;
            if (r <= acc || i === outcomes.length - 1) {
              counts[i]++;
              lastIdx = i;
              break;
            }
          }
        }
        total += n;
        lastSpan.textContent = n === 1 ? `Ergebnis: ${outcomes[lastIdx].label}` : `${n}× simuliert`;
        draw();
      };

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      [1, 10, 100].forEach((n) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = n === 1 ? 'btn-primary' : 'btn-secondary';
        btn.textContent = `${n}× durchführen`;
        btn.addEventListener('click', () => runTrials(n));
        actions.appendChild(btn);
      });

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'inserter-btn';
      resetBtn.textContent = '↺ Zurücksetzen';
      resetBtn.addEventListener('click', () => {
        for (let i = 0; i < counts.length; i++) counts[i] = 0;
        total = 0;
        lastSpan.textContent = 'Gestrichelte Linie = theoretische Wahrscheinlichkeit';
        draw();
      });
      actions.appendChild(resetBtn);

      body.appendChild(actions);
      draw();
      box.appendChild(body);
      return box;
    }
  };
})();
