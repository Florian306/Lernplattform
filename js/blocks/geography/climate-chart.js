(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

  const PRESETS = {
    berlin: {
      station: 'Berlin',
      altitude: 50,
      zone: 'Gemäßigte Zone',
      temps: '0.5, 1.5, 5.0, 9.5, 14.5, 17.5, 19.5, 19.0, 15.0, 10.0, 4.5, 1.5',
      precip: '42, 33, 41, 37, 54, 69, 56, 58, 45, 37, 44, 55'
    },
    kairo: {
      station: 'Kairo',
      altitude: 74,
      zone: 'Subtropen (Arid / Wüste)',
      temps: '13.5, 15.0, 17.5, 21.5, 25.0, 27.5, 28.0, 28.0, 26.5, 23.5, 19.0, 15.0',
      precip: '5, 4, 4, 1, 1, 0, 0, 0, 0, 1, 4, 6'
    },
    manaus: {
      station: 'Manaus',
      altitude: 72,
      zone: 'Tropen (Immerfeucht)',
      temps: '26.5, 26.5, 26.5, 26.5, 26.5, 26.5, 26.8, 27.5, 28.0, 28.0, 27.5, 27.0',
      precip: '260, 288, 313, 300, 256, 114, 87, 58, 83, 126, 183, 217'
    },
    athen: {
      station: 'Athen',
      altitude: 107,
      zone: 'Subtropen (Mittelmeer)',
      temps: '10.0, 10.5, 12.5, 16.0, 21.0, 25.5, 28.5, 28.0, 24.5, 19.5, 15.0, 11.5',
      precip: '55, 45, 42, 26, 18, 8, 5, 6, 15, 45, 58, 65'
    }
  };

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function parse12(str) {
    return String(str || '')
      .split(',')
      .map((s) => Number(s.replace(',', '.').trim()))
      .filter((n) => !Number.isNaN(n))
      .slice(0, 12);
  }

  registry.geo_climate_chart = {
    label: 'Geographie: Klimadiagramm (Walter & Lieth)',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_climate_chart',
      title: 'Klimadiagramm auswerten',
      ...PRESETS.berlin
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const presetRow = document.createElement('div');
      presetRow.className = 'wp-doc-meta';
      presetRow.style.marginBottom = '0.65rem';
      Object.entries(PRESETS).forEach(([key, p]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'inserter-btn';
        btn.textContent = `Vorlage: ${p.station}`;
        btn.addEventListener('click', () => {
          Object.assign(block, p);
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        });
        presetRow.appendChild(btn);
      });
      card.appendChild(presetRow);

      const metaRow = document.createElement('div');
      metaRow.className = 'pair-editor-row';
      metaRow.style.gridTemplateColumns = '1fr 1fr 1fr';
      metaRow.append(
        helpers.createInputField('Station', block.station || 'Berlin', (v) => (block.station = v)),
        helpers.createInputField('Höhe (m ü. NN)', String(block.altitude ?? 50), (v) => (block.altitude = Number(v) || 0)),
        helpers.createInputField('Klimazone (Lösung)', block.zone || 'Gemäßigte Zone', (v) => (block.zone = v))
      );
      card.appendChild(metaRow);

      card.appendChild(helpers.createInputField('12 Monats-Temperaturen in °C (J–D, Komma)', block.temps || PRESETS.berlin.temps, (v) => (block.temps = v)));
      card.appendChild(helpers.createInputField('12 Monats-Niederschläge in mm (J–D, Komma)', block.precip || PRESETS.berlin.precip, (v) => (block.precip = v)));
    },
    renderPlayer(block, blockKey, ctx) {
      const temps = parse12(block.temps || PRESETS.berlin.temps);
      const precip = parse12(block.precip || PRESETS.berlin.precip);
      const avgTemp = temps.length ? (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1) : '0';
      const sumPrecip = Math.round(precip.reduce((a, b) => a + b, 0));
      const aridMonths = temps.filter((t, i) => (precip[i] || 0) < t * 2).length;

      const box = document.createElement('div');
      box.className = 'inline-h5p-block';

      const header = document.createElement('div');
      header.className = 'inline-h5p-header';
      const title = document.createElement('h3');
      title.className = 'inline-h5p-title';
      title.textContent = `${block.station || 'Station'} (${block.altitude ?? 0} m ü. NN)`;
      const badge = document.createElement('span');
      badge.className = 'inline-h5p-badge';
      badge.textContent = 'Klimadiagramm';
      header.append(title, badge);
      box.appendChild(header);

      const body = document.createElement('div');
      body.className = 'inline-h5p-body';

      const statsLine = document.createElement('div');
      statsLine.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.85rem;font-size:0.85rem;color:var(--text-secondary);';
      statsLine.innerHTML =
        `<span><strong>Ø ${avgTemp} °C</strong> · <strong>${sumPrecip} mm</strong> / Jahr</span>` +
        `<span style="display:inline-flex;gap:1rem;">` +
        `<span style="color:#A83232;font-weight:500;">— Temperatur (°C)</span>` +
        `<span style="color:#2A5C82;font-weight:500;">■ Niederschlag (mm)</span>` +
        `</span>`;
      body.appendChild(statsLine);

      // Walter-Lieth SVG (1 °C = 2 mm scale)
      const svg = elSvg('svg', { viewBox: '0 0 460 230', class: 'plotter-svg' });
      const padL = 42, padR = 44, padT = 22, padB = 28;
      const plotW = 460 - padL - padR;
      const plotH = 230 - padT - padB;
      const maxTemp = 40; // 40°C = 80mm on base scale (above 100mm compressed)
      const yForTemp = (t) => padT + plotH - (Math.max(-5, Math.min(maxTemp, t)) / maxTemp) * plotH;
      const yForPrecip = (mm) => {
        const eff = mm <= 100 ? mm / 2 : 50 + (mm - 100) / 10;
        return padT + plotH - (Math.min(maxTemp, eff) / maxTemp) * plotH;
      };

      // Grid & axes
      [0, 10, 20, 30, 40].forEach((t) => {
        const y = yForTemp(t);
        svg.appendChild(elSvg('line', { x1: padL, y1: y, x2: 460 - padR, y2: y, stroke: '#ECECEC', 'stroke-width': 1 }));
        const tLbl = elSvg('text', { x: padL - 6, y: y + 3, 'text-anchor': 'end', 'font-size': 9, fill: '#A83232' });
        tLbl.textContent = `${t}°C`;
        const pLbl = elSvg('text', { x: 460 - padR + 6, y: y + 3, 'text-anchor': 'start', 'font-size': 9, fill: '#2A5C82' });
        pLbl.textContent = `${t * 2}mm`;
        svg.append(tLbl, pLbl);
      });

      const step = plotW / 12;
      // Precipitation bars
      precip.forEach((mm, i) => {
        const bx = padL + i * step + 5;
        const by = yForPrecip(mm);
        svg.appendChild(
          elSvg('rect', {
            x: bx,
            y: by,
            width: step - 10,
            height: Math.max(0, padT + plotH - by),
            rx: 2,
            fill: 'rgba(42, 92, 130, 0.25)',
            stroke: '#2A5C82',
            'stroke-width': 1
          })
        );
        const mLbl = elSvg('text', { x: padL + i * step + step / 2, y: 230 - 10, 'text-anchor': 'middle', 'font-size': 10, fill: '#555' });
        mLbl.textContent = MONTHS[i];
        svg.appendChild(mLbl);
      });

      // Temperature curve + data dots
      if (temps.length > 0) {
        const pts = temps.map((t, i) => `${(padL + i * step + step / 2).toFixed(1)},${yForTemp(t).toFixed(1)}`).join(' ');
        svg.appendChild(elSvg('polyline', { fill: 'none', stroke: '#A83232', 'stroke-width': 2.5, points: pts }));
        temps.forEach((t, i) => {
          svg.appendChild(
            elSvg('circle', {
              cx: (padL + i * step + step / 2).toFixed(1),
              cy: yForTemp(t).toFixed(1),
              r: 3,
              fill: '#A83232',
              stroke: '#FFFFFF',
              'stroke-width': 1
            })
          );
        });
      }
      body.appendChild(svg);

      // Clean 2-column quiz row with labels
      const quizRow = document.createElement('div');
      quizRow.style.cssText =
        'display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:1rem;margin-bottom:1.1rem;padding:0.9rem 1rem;background:var(--bg-page);border:1px solid var(--border-color);border-radius:var(--radius-md);';

      const zoneWrap = document.createElement('label');
      zoneWrap.style.cssText = 'display:flex;flex-direction:column;gap:0.35rem;font-size:0.8rem;font-weight:500;color:var(--text-secondary);';
      zoneWrap.textContent = 'Klimazone bestimmen';
      const zoneSel = document.createElement('select');
      zoneSel.className = 'subject-select';
      zoneSel.style.padding = '0.5rem 0.65rem';
      const zones = ['Gemäßigte Zone', 'Subtropen (Mittelmeer)', 'Subtropen (Arid / Wüste)', 'Tropen (Immerfeucht)', 'Polare / Subpolare Zone'];
      if (block.zone && !zones.includes(block.zone)) zones.unshift(block.zone);
      zoneSel.innerHTML = '<option value="">Bitte wählen …</option>' + zones.map((z) => `<option value="${z}">${z}</option>`).join('');
      zoneWrap.appendChild(zoneSel);

      const aridWrap = document.createElement('label');
      aridWrap.style.cssText = 'display:flex;flex-direction:column;gap:0.35rem;font-size:0.8rem;font-weight:500;color:var(--text-secondary);';
      aridWrap.textContent = 'Anzahl arider Monate (0–12)';
      const aridInp = document.createElement('input');
      aridInp.type = 'number';
      aridInp.min = '0';
      aridInp.max = '12';
      aridInp.className = 'ix-blank-input';
      aridInp.style.cssText =
        'width:100%;margin:0;padding:0.45rem 0.65rem;border:1px solid var(--border-color);border-radius:var(--radius-sm);background:var(--bg-surface);';
      aridInp.placeholder = 'z. B. 0';
      aridWrap.appendChild(aridInp);

      quizRow.append(zoneWrap, aridWrap);
      body.appendChild(quizRow);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'btn-secondary';
      checkBtn.textContent = 'Auswertung prüfen';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      checkBtn.addEventListener('click', () => {
        const okZone = zoneSel.value === (block.zone || 'Gemäßigte Zone');
        const okArid = aridInp.value.trim() !== '' && Math.abs(Number(aridInp.value) - aridMonths) <= 1;
        aridInp.classList.toggle('is-correct', okArid);
        aridInp.classList.toggle('is-wrong', !okArid);
        const right = (okZone ? 1 : 0) + (okArid ? 1 : 0);
        const res = ctx ? ctx.recordBlockScore(blockKey, right, 2) : { delta: 0 };
        const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
        fb.className = `ix-feedback ${right === 2 ? 'is-ok' : 'is-err'}`;
        fb.textContent =
          right === 2
            ? `Perfekt ausgewertet! (${aridMonths} aride Monate).${note}`
            : `${right} von 2 richtig (aride Monate: Niederschlag unter Temperaturkurve).${note}`;
      });

      actions.append(checkBtn, fb);
      body.appendChild(actions);
      box.appendChild(body);
      return box;
    }
  };
})();
