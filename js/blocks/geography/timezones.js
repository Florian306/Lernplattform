(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PRESETS = [
    { label: 'Berlin → New York', fromCity: 'Berlin', fromUtc: 1, fromHour: 14, toCity: 'New York', toUtc: -5 },
    { label: 'Berlin → Tokio', fromCity: 'Berlin', fromUtc: 1, fromHour: 18, toCity: 'Tokio', toUtc: 9 },
    { label: 'London → Sydney', fromCity: 'London', fromUtc: 0, fromHour: 20, toCity: 'Sydney', toUtc: 10 },
    { label: 'Los Angeles → Berlin', fromCity: 'Los Angeles', fromUtc: -8, fromHour: 19, toCity: 'Berlin', toUtc: 1 }
  ];

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function fmtUtc(u) {
    return u === 0 ? 'UTC±0' : (u > 0 ? `UTC+${u}` : `UTC${u}`);
  }

  function buildTimezoneBandSvg(fromUtc, toUtc, fromCity, toCity) {
    const svg = elSvg('svg', { viewBox: '0 0 600 112', class: 'geo-svg-canvas' });
    svg.style.background = '#FFFFFF';
    svg.style.maxHeight = '126px';

    const minU = -11;
    const maxU = 12;
    const count = maxU - minU + 1;
    const padX = 16;
    const colW = (600 - padX * 2) / count;
    const barY = 38;
    const barH = 38;

    for (let i = 0; i < count; i++) {
      const u = minU + i;
      const x = padX + i * colW;
      const isFrom = u === fromUtc;
      const isTo = u === toUtc;
      const isZero = u === 0;

      svg.appendChild(elSvg('rect', {
        x,
        y: barY,
        width: colW,
        height: barH,
        fill: isFrom ? '#2D4A3E' : (isTo ? '#DCE7E1' : (isZero ? '#F3F4F6' : '#FAFAFA')),
        stroke: '#D5D5D5',
        'stroke-width': 0.8
      }));

      if (u % 2 === 0 || isFrom || isTo) {
        const lbl = elSvg('text', {
          x: x + colW / 2,
          y: barY + 23,
          'text-anchor': 'middle',
          'font-size': 9.5,
          'font-weight': isFrom || isTo ? 700 : 400,
          fill: isFrom ? '#FFFFFF' : '#2D4A3E'
        });
        lbl.textContent = u > 0 ? `+${u}` : String(u);
        svg.appendChild(lbl);
      }
    }

    const xFrom = padX + (fromUtc - minU + 0.5) * colW;
    const xTo = padX + (toUtc - minU + 0.5) * colW;

    // Labels above/below
    const tFrom = elSvg('text', { x: xFrom, y: 24, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#2D4A3E' });
    tFrom.textContent = `${fromCity} (${fmtUtc(fromUtc)})`;
    svg.appendChild(tFrom);

    const tTo = elSvg('text', { x: xTo, y: 98, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#1E1E1E' });
    tTo.textContent = `${toCity} (${fmtUtc(toUtc)})`;
    svg.appendChild(tTo);

    // Direction arrow
    svg.appendChild(elSvg('line', {
      x1: xFrom,
      y1: 31,
      x2: xTo,
      y2: 31,
      stroke: '#2D4A3E',
      'stroke-width': 1.8,
      'stroke-dasharray': '4 3'
    }));

    return svg;
  }

  registry.geo_timezones = {
    label: 'Geographie: Zeitzonen-Trainer',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_timezones',
      title: 'Zeitzonen berechnen',
      fromCity: 'Berlin',
      fromUtc: 1,
      fromHour: 14,
      toCity: 'New York',
      toUtc: -5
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
          Object.assign(block, p);
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        });
        presetRow.appendChild(btn);
      });
      card.appendChild(presetRow);

      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));
      card.appendChild(helpers.createInputField('Start-Stadt', block.fromCity || 'Berlin', (v) => (block.fromCity = v)));
      card.appendChild(helpers.createInputField('Start-UTC (-11 bis +12)', String(block.fromUtc != null ? block.fromUtc : 1), (v) => (block.fromUtc = Math.max(-11, Math.min(12, parseInt(v, 10) || 0)))));
      card.appendChild(helpers.createInputField('Start-Uhrzeit (0 bis 23 Uhr)', String(block.fromHour != null ? block.fromHour : 14), (v) => (block.fromHour = Math.max(0, Math.min(23, parseInt(v, 10) || 0)))));
      card.appendChild(helpers.createInputField('Ziel-Stadt', block.toCity || 'New York', (v) => (block.toCity = v)));
      card.appendChild(helpers.createInputField('Ziel-UTC (-11 bis +12)', String(block.toUtc != null ? block.toUtc : -5), (v) => (block.toUtc = Math.max(-11, Math.min(12, parseInt(v, 10) || 0)))));
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Zeitzonen berechnen';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = 'Zeitzonen';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const fromCity = block.fromCity || 'Berlin';
      const toCity = block.toCity || 'New York';
      const fromUtc = Number(block.fromUtc) || 0;
      const toUtc = Number(block.toUtc) || 0;
      const fromHour = Number(block.fromHour) || 12;

      const diff = toUtc - fromUtc;
      const rawHour = fromHour + diff;
      const expectedHour = ((rawHour % 24) + 24) % 24;
      const expectedDay = rawHour < 0 ? 'prev' : (rawHour >= 24 ? 'next' : 'same');

      const prompt = document.createElement('p');
      prompt.className = 'ix-prompt';
      prompt.textContent = `In ${fromCity} (${fmtUtc(fromUtc)}) ist es genau ${String(fromHour).padStart(2, '0')}:00 Uhr. Wie spät ist es gleichzeitig in ${toCity} (${fmtUtc(toUtc)})?`;
      body.appendChild(prompt);

      const svgWrap = document.createElement('div');
      svgWrap.style.marginBottom = '0.85rem';
      svgWrap.appendChild(buildTimezoneBandSvg(fromUtc, toUtc, fromCity, toCity));
      body.appendChild(svgWrap);

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:0.6rem;margin-bottom:0.85rem;flex-wrap:wrap;';

      const hourInp = document.createElement('input');
      hourInp.type = 'number';
      hourInp.min = '0';
      hourInp.max = '23';
      hourInp.className = 'ix-blank-input';
      hourInp.style.width = '110px';
      hourInp.placeholder = '0–23';

      const uhrLbl = document.createElement('span');
      uhrLbl.style.fontWeight = '600';
      uhrLbl.textContent = ':00 Uhr';

      const daySel = document.createElement('select');
      daySel.className = 'subject-select';
      daySel.innerHTML =
        '<option value="same">gleicher Tag</option>' +
        '<option value="prev">Vortag (-1 Tag)</option>' +
        '<option value="next">nächster Tag (+1 Tag)</option>';

      row.append(hourInp, uhrLbl, daySel);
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
        if (hourInp.value === '') {
          fb.textContent = 'Bitte gib zuerst eine Stunde (0–23) ein.';
          fb.className = 'ix-feedback is-err';
          return;
        }
        const h = parseInt(hourInp.value, 10);
        const ok = h === expectedHour && daySel.value === expectedDay;
        const dayText = expectedDay === 'prev' ? 'Vortag' : (expectedDay === 'next' ? 'nächster Tag' : 'gleicher Tag');
        const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
        fb.textContent = ok
          ? `Perfekt! Zeitdifferenz: ${diff >= 0 ? '+' : ''}${diff} Std. → ${String(expectedHour).padStart(2, '0')}:00 Uhr (${dayText})` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
          : `Noch nicht ganz. Tipp: Nach Osten (+) wird es später, nach Westen (-) früher (Differenz: ${diff >= 0 ? '+' : ''}${diff} Std.).`;
        fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
      });

      actions.append(checkBtn, fb);
      body.appendChild(actions);
      box.appendChild(body);
      return box;
    }
  };
})();
