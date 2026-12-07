(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function buildFoehnSvg(startTemp, baseH, condH, peakH) {
    const svg = elSvg('svg', { viewBox: '0 0 560 220', class: 'geo-svg-canvas' });
    svg.style.background = '#FFFFFF';
    svg.style.maxHeight = '240px';

    // Mountain silhouette
    svg.appendChild(elSvg('polygon', {
      points: '40,190 270,42 520,190',
      fill: '#EAECE8',
      stroke: '#1D4ED8',
      'stroke-width': 2
    }));

    // Cloud & rain on Luv side
    svg.appendChild(elSvg('ellipse', { cx: 155, cy: 76, rx: 46, ry: 18, fill: '#CBD5E1', stroke: '#64748B', 'stroke-width': 1 }));
    svg.appendChild(elSvg('ellipse', { cx: 185, cy: 68, rx: 32, ry: 15, fill: '#CBD5E1', stroke: '#64748B', 'stroke-width': 1 }));
    for (let i = 0; i < 5; i++) {
      svg.appendChild(elSvg('line', {
        x1: 128 + i * 16,
        y1: 96,
        x2: 122 + i * 16,
        y2: 112,
        stroke: '#3B82F6',
        'stroke-width': 1.5,
        'stroke-dasharray': '3 2'
      }));
    }

    // Luv arrow (up) & Lee arrow (down)
    svg.appendChild(elSvg('line', { x1: 68, y1: 170, x2: 245, y2: 56, stroke: '#2563EB', 'stroke-width': 2, 'stroke-dasharray': '5 3' }));
    svg.appendChild(elSvg('line', { x1: 295, y1: 56, x2: 472, y2: 170, stroke: '#DC2626', 'stroke-width': 2, 'stroke-dasharray': '5 3' }));

    // Condensation level dashed line
    svg.appendChild(elSvg('line', { x1: 40, y1: 128, x2: 270, y2: 128, stroke: '#64748B', 'stroke-width': 1, 'stroke-dasharray': '3 3' }));

    const labels = [
      { x: 92, y: 184, text: `Luv-Tal (${baseH} m): ${startTemp} °C`, color: '#1E1E1E', anchor: 'start', bold: true },
      { x: 46, y: 123, text: `Kondensation (${condH} m)`, color: '#475569', anchor: 'start', bold: false },
      { x: 270, y: 30, text: `Gipfel (${peakH} m): ? °C`, color: '#1D4ED8', anchor: 'middle', bold: true },
      { x: 468, y: 184, text: `Lee-Tal (${baseH} m): ? °C`, color: '#DC2626', anchor: 'end', bold: true },
      { x: 140, y: 152, text: '-1 °C / 100 m', color: '#2563EB', anchor: 'middle', bold: false },
      { x: 205, y: 102, text: '-0,6 °C / 100 m', color: '#2563EB', anchor: 'middle', bold: false },
      { x: 405, y: 112, text: '+1 °C / 100 m (Föhn)', color: '#DC2626', anchor: 'middle', bold: false }
    ];

    labels.forEach((l) => {
      const t = elSvg('text', {
        x: l.x,
        y: l.y,
        'text-anchor': l.anchor,
        'font-size': 11,
        'font-weight': l.bold ? 700 : 500,
        fill: l.color
      });
      t.textContent = l.text;
      svg.appendChild(t);
    });

    return svg;
  }

  function buildZonesSvg() {
    const svg = elSvg('svg', { viewBox: '0 0 560 220', class: 'geo-svg-canvas' });
    svg.style.background = '#FFFFFF';
    svg.style.maxHeight = '240px';

    // Layered elevation bands clipped to mountain
    const defs = elSvg('defs');
    const clip = elSvg('clipPath', { id: 'mtn-clip-zones' });
    clip.appendChild(elSvg('polygon', { points: '50,200 280,25 510,200' }));
    defs.appendChild(clip);
    svg.appendChild(defs);

    const bands = [
      { y: 25, h: 35, fill: '#F1F5F9', label: '1. > 3.000 m (Schnee & Eis)' },
      { y: 60, h: 35, fill: '#D1D5DB', label: '2. 2.200–3.000 m (Bergmatten)' },
      { y: 95, h: 35, fill: '#A7F3D0', label: '3. 1.600–2.200 m (Nadelwald / Krummholz)' },
      { y: 130, h: 35, fill: '#6EE7B7', label: '4. 800–1.600 m (Misch- & Bergwald)' },
      { y: 165, h: 35, fill: '#34D399', label: '5. < 800 m (Laubwald & Ackerbau)' }
    ];

    const g = elSvg('g', { 'clip-path': 'url(#mtn-clip-zones)' });
    bands.forEach((b) => {
      g.appendChild(elSvg('rect', { x: 40, y: b.y, width: 480, height: b.h, fill: b.fill }));
    });
    svg.appendChild(g);

    svg.appendChild(elSvg('polygon', { points: '50,200 280,25 510,200', fill: 'none', stroke: '#1D4ED8', 'stroke-width': 2 }));

    bands.forEach((b) => {
      svg.appendChild(elSvg('line', { x1: 280, y1: b.y + b.h / 2, x2: 390, y2: b.y + b.h / 2, stroke: '#555555', 'stroke-width': 0.8, 'stroke-dasharray': '2 2' }));
      const t = elSvg('text', { x: 396, y: b.y + b.h / 2 + 4, 'font-size': 10.5, fill: '#1E1E1E', 'font-weight': 600 });
      t.textContent = b.label;
      svg.appendChild(t);
    });

    return svg;
  }

  registry.geo_mountain = {
    label: 'Geographie: Gebirgsprofil (Föhn & Höhenstufen)',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_mountain',
      title: 'Steigungsregen & Föhn-Effekt',
      mode: 'foehn',
      startTemp: 16,
      baseHeight: 500,
      condHeight: 1500,
      peakHeight: 2500
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const mWrap = document.createElement('div');
      mWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Thema / Modus';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="foehn">Steigungsregen & Föhn-Temperatur berechnen</option>' +
        '<option value="zones">Höhenstufen am Gebirge zuordnen</option>';
      sel.value = block.mode || 'foehn';
      sel.addEventListener('change', () => {
        block.mode = sel.value;
        block.title = sel.value === 'zones' ? 'Höhenstufen am Gebirge' : 'Steigungsregen & Föhn-Effekt';
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      mWrap.append(lbl, sel);
      card.appendChild(mWrap);

      if ((block.mode || 'foehn') === 'foehn') {
        card.appendChild(helpers.createInputField('Start-Temperatur im Luv-Tal (°C)', String(block.startTemp != null ? block.startTemp : 16), (v) => (block.startTemp = parseFloat(v) || 16)));
        card.appendChild(helpers.createInputField('Talhöhe (m)', String(block.baseHeight != null ? block.baseHeight : 500), (v) => (block.baseHeight = parseInt(v, 10) || 500)));
        card.appendChild(helpers.createInputField('Kondensationsniveau (m)', String(block.condHeight != null ? block.condHeight : 1500), (v) => (block.condHeight = parseInt(v, 10) || 1500)));
        card.appendChild(helpers.createInputField('Gipfelhöhe (m)', String(block.peakHeight != null ? block.peakHeight : 2500), (v) => (block.peakHeight = parseInt(v, 10) || 2500)));
      }
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Gebirgsprofil';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = (block.mode || 'foehn') === 'zones' ? 'Höhenstufen' : 'Föhn-Effekt';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const mode = block.mode || 'foehn';

      if (mode === 'foehn') {
        const startTemp = Number(block.startTemp) || 16;
        const baseH = Number(block.baseHeight) || 500;
        const condH = Number(block.condHeight) || 1500;
        const peakH = Number(block.peakHeight) || 2500;

        // Dry adiabatic (-1 °C / 100 m) to condH, moist (-0.6 °C / 100 m) to peakH, dry (+1 °C / 100 m) down to baseH
        const tempAtCond = startTemp - ((condH - baseH) / 100) * 1.0;
        const expectedPeak = +(tempAtCond - ((peakH - condH) / 100) * 0.6).toFixed(1);
        const expectedLee = +(expectedPeak + ((peakH - baseH) / 100) * 1.0).toFixed(1);

        const prompt = document.createElement('p');
        prompt.className = 'ix-prompt';
        prompt.textContent = `Feuchte Luft steigt am Gebirge auf (${baseH} m → ${peakH} m). Berechne die Temperatur am Gipfel und im Lee-Tal.`;
        body.appendChild(prompt);

        const svgWrap = document.createElement('div');
        svgWrap.style.marginBottom = '0.85rem';
        svgWrap.appendChild(buildFoehnSvg(startTemp, baseH, condH, peakH));
        body.appendChild(svgWrap);

        const row = document.createElement('div');
        row.className = 'pair-editor-row';
        row.style.gridTemplateColumns = '1fr 1fr';
        row.style.marginBottom = '0.85rem';

        const peakInp = document.createElement('input');
        peakInp.type = 'text';
        peakInp.className = 'ix-blank-input';
        peakInp.style.width = '100%';
        peakInp.placeholder = 'Gipfel-Temperatur (°C)';

        const leeInp = document.createElement('input');
        leeInp.type = 'text';
        leeInp.className = 'ix-blank-input';
        leeInp.style.width = '100%';
        leeInp.placeholder = 'Lee-Tal-Temperatur (°C)';

        row.append(peakInp, leeInp);
        body.appendChild(row);

        const actions = document.createElement('div');
        actions.className = 'ix-actions';
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-secondary';
        checkBtn.textContent = 'Überprüfen';
        const fb = document.createElement('span');
        fb.className = 'ix-feedback';

        checkBtn.addEventListener('click', () => {
          const pVal = parseFloat((peakInp.value || '').replace(',', '.'));
          const lVal = parseFloat((leeInp.value || '').replace(',', '.'));
          if (isNaN(pVal) || isNaN(lVal)) {
            fb.textContent = 'Bitte gib beide Temperaturen als Zahl ein.';
            fb.className = 'ix-feedback is-err';
            return;
          }
          const ok = Math.abs(pVal - expectedPeak) <= 0.3 && Math.abs(lVal - expectedLee) <= 0.3;
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = ok
            ? `Perfekt! Gipfel: ${expectedPeak} °C, Lee-Tal (Föhn): ${expectedLee} °C (+${(expectedLee - startTemp).toFixed(1)} °C wärmer als im Luv!)` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `Noch nicht ganz. Tipp: Bis ${condH} m um -1 °C/100 m abkühlen, danach um -0,6 °C/100 m, im Lee um +1 °C/100 m erwärmen.`;
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        });

        actions.append(checkBtn, fb);
        body.appendChild(actions);
      } else {
        const prompt = document.createElement('p');
        prompt.className = 'ix-prompt';
        prompt.textContent = 'Ordne die fünf klassischen Höhenstufen der Alpen (1 = oben bis 5 = unten) richtig zu.';
        body.appendChild(prompt);

        const svgWrap = document.createElement('div');
        svgWrap.style.marginBottom = '0.85rem';
        svgWrap.appendChild(buildZonesSvg());
        body.appendChild(svgWrap);

        const expected = ['Nival', 'Alpin', 'Subalpin', 'Montan', 'Kollin'];
        const options = ['— auswählen —', 'Kollin', 'Montan', 'Subalpin', 'Alpin', 'Nival'];
        const selects = [];

        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:0.5rem;margin-bottom:0.85rem;';
        expected.forEach((exp, idx) => {
          const wrap = document.createElement('div');
          wrap.className = 'form-field';
          wrap.style.margin = '0';
          const l = document.createElement('label');
          l.textContent = `Stufe ${idx + 1}`;
          const s = document.createElement('select');
          s.className = 'subject-select';
          s.style.width = '100%';
          options.forEach((o) => {
            const opt = document.createElement('option');
            opt.value = o === '— auswählen —' ? '' : o;
            opt.textContent = o;
            s.appendChild(opt);
          });
          selects.push(s);
          wrap.append(l, s);
          grid.appendChild(wrap);
        });
        body.appendChild(grid);

        const actions = document.createElement('div');
        actions.className = 'ix-actions';
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-secondary';
        checkBtn.textContent = 'Überprüfen';
        const fb = document.createElement('span');
        fb.className = 'ix-feedback';

        checkBtn.addEventListener('click', () => {
          let hits = 0;
          selects.forEach((s, i) => {
            const ok = s.value === expected[i];
            if (ok) hits++;
            s.style.borderColor = ok ? '#15803D' : '#B91C1C';
          });
          const allOk = hits === expected.length;
          const res = allOk && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = allOk
            ? 'Alle 5 Höhenstufen perfekt zugeordnet!' + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `${hits} von 5 richtig zugeordnet – prüfe die rot markierten Stufen.`;
          fb.className = `ix-feedback ${allOk ? 'is-ok' : 'is-err'}`;
        });

        actions.append(checkBtn, fb);
        body.appendChild(actions);
      }

      box.appendChild(body);
      return box;
    }
  };
})();
