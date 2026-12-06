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

  async function fetchOpenMeteoClimate(cityName) {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=de&format=json`
    );
    if (!geoRes.ok) throw new Error('Geocoding fehlgeschlagen');
    const geo = await geoRes.json();
    if (!geo.results || geo.results.length === 0) throw new Error(`Stadt "${cityName}" nicht gefunden`);

    const place = geo.results[0];
    const year = new Date().getFullYear() - 1;
    const archRes = await fetch(
      `https://archive-api.open-meteo.com/v1/archive?latitude=${place.latitude}&longitude=${place.longitude}&start_date=${year}-01-01&end_date=${year}-12-31&daily=temperature_2m_mean,precipitation_sum&timezone=auto`
    );
    if (!archRes.ok) throw new Error('Klimadaten konnten nicht geladen werden');
    const arch = await archRes.json();

    const tempSums = Array(12).fill(0);
    const tempCounts = Array(12).fill(0);
    const precipSums = Array(12).fill(0);

    (arch.daily.time || []).forEach((dateStr, i) => {
      const m = Number(dateStr.slice(5, 7)) - 1;
      if (m < 0 || m > 11) return;
      const t = arch.daily.temperature_2m_mean[i];
      const p = arch.daily.precipitation_sum[i];
      if (typeof t === 'number') {
        tempSums[m] += t;
        tempCounts[m] += 1;
      }
      if (typeof p === 'number') {
        precipSums[m] += p;
      }
    });

    const monthlyT = tempSums.map((s, i) => (tempCounts[i] ? Number((s / tempCounts[i]).toFixed(1)) : 0));
    const monthlyP = precipSums.map((s) => Math.round(s));

    // Simple automatic climate zone estimate
    const avgT = monthlyT.reduce((a, b) => a + b, 0) / 12;
    const arid = monthlyT.filter((t, i) => monthlyP[i] < t * 2).length;
    let zone = 'Gemäßigte Zone';
    if (avgT < 2) zone = 'Polare / Subpolare Zone';
    else if (avgT >= 22 && arid <= 3) zone = 'Tropen (Immerfeucht)';
    else if (arid >= 8) zone = 'Subtropen (Arid / Wüste)';
    else if (arid >= 3 && avgT >= 14) zone = 'Subtropen (Mittelmeer)';

    return {
      station: place.name,
      altitude: Math.round(place.elevation || 0),
      zone,
      temps: monthlyT.join(', '),
      precip: monthlyP.join(', ')
    };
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

      // Live Open-Meteo city import
      const fetchRow = document.createElement('div');
      fetchRow.className = 'pair-editor-row';
      fetchRow.style.gridTemplateColumns = '1fr auto';
      fetchRow.style.marginBottom = '0.75rem';
      const cityInp = document.createElement('input');
      cityInp.type = 'text';
      cityInp.placeholder = 'Beliebige Stadt weltweit laden (z. B. München, Reykjavik, Nairobi) …';
      const fetchBtn = document.createElement('button');
      fetchBtn.type = 'button';
      fetchBtn.className = 'btn-secondary';
      fetchBtn.textContent = 'Echte Daten laden';
      fetchBtn.addEventListener('click', async () => {
        const q = cityInp.value.trim();
        if (!q) return;
        fetchBtn.disabled = true;
        fetchBtn.textContent = 'Lädt …';
        try {
          const data = await fetchOpenMeteoClimate(q);
          Object.assign(block, data);
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        } catch (err) {
          fetchBtn.textContent = err.message;
          setTimeout(() => {
            fetchBtn.disabled = false;
            fetchBtn.textContent = 'Echte Daten laden';
          }, 2500);
        }
      });
      fetchRow.append(cityInp, fetchBtn);
      card.appendChild(fetchRow);

      const modeWrap = document.createElement('div');
      modeWrap.className = 'form-field';
      const mLbl = document.createElement('label');
      mLbl.textContent = 'Auswertungs-Modus';
      const mSel = document.createElement('select');
      mSel.innerHTML =
        '<option value="compact">Kompakt-Quiz (Klimazone & aride Monate)</option>' +
        '<option value="freetext">Freitext-Auswertung (Diercke-Methode)</option>' +
        '<option value="draw">Klimadiagramm selbst zeichnen (Aktiv-Modus)</option>';
      mSel.value = block.evalMode || 'compact';
      mSel.addEventListener('change', (e) => {
        block.evalMode = e.target.value;
        helpers.scheduleAutoSave();
      });
      modeWrap.append(mLbl, mSel);
      card.appendChild(modeWrap);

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

      // Optional 2nd station for side-by-side comparison
      const cmpToggle = document.createElement('label');
      cmpToggle.style.cssText = 'display:inline-flex;align-items:center;gap:0.45rem;margin-top:0.5rem;font-size:0.84rem;font-weight:600;cursor:pointer;';
      const cmpCb = document.createElement('input');
      cmpCb.type = 'checkbox';
      cmpCb.checked = !!block.compareEnabled;
      cmpCb.addEventListener('change', () => {
        block.compareEnabled = cmpCb.checked;
        if (cmpCb.checked && !block.station2) {
          block.station2 = PRESETS.kairo.station;
          block.altitude2 = PRESETS.kairo.altitude;
          block.temps2 = PRESETS.kairo.temps;
          block.precip2 = PRESETS.kairo.precip;
        }
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      cmpToggle.append(cmpCb, document.createTextNode('2. Station zum Vergleich nebeneinander anzeigen'));
      card.appendChild(cmpToggle);

      if (block.compareEnabled) {
        const cmpBox = document.createElement('div');
        cmpBox.style.cssText = 'margin-top:0.5rem;padding:0.65rem;background:#FAFAFA;border:1px solid #E5E5E5;border-radius:6px;';
        const p2Row = document.createElement('div');
        p2Row.className = 'wp-doc-meta';
        p2Row.style.marginBottom = '0.5rem';
        Object.keys(PRESETS).forEach((k) => {
          const b2 = document.createElement('button');
          b2.type = 'button';
          b2.className = 'inserter-btn';
          b2.textContent = `2. Station: ${PRESETS[k].station}`;
          b2.addEventListener('click', () => {
            block.station2 = PRESETS[k].station;
            block.altitude2 = PRESETS[k].altitude;
            block.temps2 = PRESETS[k].temps;
            block.precip2 = PRESETS[k].precip;
            helpers.renderBlocks();
            helpers.scheduleAutoSave();
          });
          p2Row.appendChild(b2);
        });
        cmpBox.appendChild(p2Row);
        cmpBox.appendChild(helpers.createInputField('2. Station Name', block.station2 || 'Kairo', (v) => (block.station2 = v)));
        cmpBox.appendChild(helpers.createInputField('2. Station Höhe (m ü. NN)', String(block.altitude2 ?? 74), (v) => (block.altitude2 = Number(v) || 0)));
        cmpBox.appendChild(helpers.createInputField('2. Station Temperaturen (°C)', block.temps2 || PRESETS.kairo.temps, (v) => (block.temps2 = v)));
        cmpBox.appendChild(helpers.createInputField('2. Station Niederschläge (mm)', block.precip2 || PRESETS.kairo.precip, (v) => (block.precip2 = v)));
        card.appendChild(cmpBox);
      }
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

      const monthNamesFull = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
      const evalMode = block.evalMode || 'compact';

      // Reusable Diercke / Walter-Lieth SVG builder (supports arid hatching, hover tooltip & interactive draw mode)
      const buildDierckeChartEl = (stName, stAlt, tArr, pArr, opts = {}) => {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'flex:1 1 320px;max-width:380px;margin:0 auto;';

        const svg = elSvg('svg', { viewBox: '0 0 360 310', class: 'plotter-svg' });
        svg.style.width = '100%';
        svg.style.display = 'block';
        svg.style.background = 'transparent';
        svg.style.border = 'none';
        if (opts.drawMode) svg.style.cursor = 'crosshair';

        const padL = 46, padR = 48, padT = 16, padB = 26;
        const plotW = 360 - padL - padR;
        const rows = 9;
        const rowH = (310 - padT - padB) / rows;
        const plotH = rowH * rows;
        const zeroY = padT + plotH - rowH;
        const step = plotW / 12;

        const yForTemp = (t) => zeroY - (Math.max(-15, Math.min(60, t)) / 10) * rowH;
        const tempForY = (y) => Math.round(((zeroY - y) / rowH) * 10);
        const yForPrecip = (mm) => {
          if (mm <= 0) return zeroY;
          if (mm <= 100) return zeroY - (mm / 20) * rowH;
          return zeroY - 5 * rowH - (Math.min(300, mm - 100) / 100) * rowH;
        };
        const precipForY = (y) => {
          const rowsAboveZero = (zeroY - y) / rowH;
          if (rowsAboveZero <= 0) return 0;
          if (rowsAboveZero <= 5) return Math.round(rowsAboveZero * 20);
          return Math.round(100 + (rowsAboveZero - 5) * 100);
        };

        const patId = `arid-dots-${Math.random().toString(36).slice(2, 8)}`;
        const defs = elSvg('defs');
        const pat = elSvg('pattern', { id: patId, width: 6, height: 6, patternUnits: 'userSpaceOnUse' });
        pat.appendChild(elSvg('rect', { width: 6, height: 6, fill: '#FEF08A', 'fill-opacity': 0.72 }));
        pat.appendChild(elSvg('circle', { cx: 2, cy: 2, r: 1, fill: '#D97706' }));
        pat.appendChild(elSvg('circle', { cx: 5, cy: 5, r: 1, fill: '#D97706' }));
        defs.appendChild(pat);
        svg.appendChild(defs);

        const dynamicG = elSvg('g');
        const hoverLbl = document.createElement('div');
        hoverLbl.style.cssText = 'text-align:center;font-size:0.78rem;color:#555555;min-height:1.25rem;margin-top:0.2rem;';
        hoverLbl.textContent = opts.drawMode
          ? 'Klicke in die Monatsspalten, um Werte zu setzen.'
          : 'Maus über einen Monat bewegen für exakte Werte';

        const redraw = (curT, curP, ghostT, ghostP) => {
          dynamicG.innerHTML = '';
          const cAvg = curT.length ? (curT.reduce((a, b) => a + b, 0) / curT.length).toFixed(1) : '0';
          const cSum = Math.round(curP.reduce((a, b) => a + b, 0));

          // Cream background
          dynamicG.appendChild(elSvg('rect', { x: padL, y: padT, width: plotW, height: plotH, fill: '#FDFBE0' }));

          // Vertical month grid lines
          for (let i = 1; i < 12; i++) {
            const gx = padL + i * step;
            dynamicG.appendChild(elSvg('line', { x1: gx, y1: padT, x2: gx, y2: padT + plotH, stroke: '#D4D0B8', 'stroke-width': 0.8 }));
          }

          // Horizontal grid lines + labels
          const leftLabels = { 0: '-10', 1: '0', 2: '10', 3: '20', 4: '30', 5: '40' };
          const rightLabels = { 1: '0', 2: '20', 3: '40', 4: '60', 5: '80', 6: '100', 7: '200' };
          for (let r = 0; r <= rows; r++) {
            const gy = padT + plotH - r * rowH;
            dynamicG.appendChild(elSvg('line', {
              x1: padL, y1: gy, x2: padL + plotW, y2: gy,
              stroke: r === 1 ? '#1E1E1E' : '#D4D0B8', 'stroke-width': r === 1 ? 1.2 : 0.8
            }));
            if (leftLabels[r] !== undefined) {
              const tLbl = elSvg('text', { x: padL - 6, y: gy + 4, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 600, fill: '#C2185B' });
              tLbl.textContent = leftLabels[r];
              dynamicG.appendChild(tLbl);
            }
            if (rightLabels[r] !== undefined) {
              const pLbl = elSvg('text', { x: padL + plotW + 6, y: gy + 4, 'text-anchor': 'start', 'font-size': 12, 'font-weight': 600, fill: '#4A89DC' });
              pLbl.textContent = rightLabels[r];
              dynamicG.appendChild(pLbl);
            }
          }

          const cUnit = elSvg('text', { x: padL - 6, y: padT + rowH * 0.9, 'text-anchor': 'end', 'font-size': 13, 'font-weight': 700, fill: '#C2185B' });
          cUnit.textContent = '°C';
          const mUnit = elSvg('text', { x: padL + plotW + 6, y: padT + rowH * 0.9, 'text-anchor': 'start', 'font-size': 13, 'font-weight': 700, fill: '#4A89DC' });
          mUnit.textContent = 'mm';
          dynamicG.append(cUnit, mUnit);

          // Precipitation stepped fill
          if (curP.length === 12) {
            let dFill = `M ${padL} ${zeroY}`;
            let dTop = '';
            curP.forEach((mm, i) => {
              const x1 = padL + i * step;
              const x2 = x1 + step;
              const py = yForPrecip(mm);
              dFill += ` L ${x1.toFixed(1)} ${py.toFixed(1)} L ${x2.toFixed(1)} ${py.toFixed(1)}`;
              dTop += (i === 0 ? `M ${x1.toFixed(1)} ${py.toFixed(1)}` : ` L ${x1.toFixed(1)} ${py.toFixed(1)}`) + ` L ${x2.toFixed(1)} ${py.toFixed(1)}`;
            });
            dFill += ` L ${padL + plotW} ${zeroY} Z`;
            dynamicG.appendChild(elSvg('path', { d: dFill, fill: '#BCD7F2', 'fill-opacity': 0.88 }));

            const y100 = yForPrecip(100);
            curP.forEach((mm, i) => {
              if (mm > 100) {
                const py = yForPrecip(mm);
                dynamicG.appendChild(elSvg('rect', {
                  x: (padL + i * step).toFixed(1), y: py.toFixed(1),
                  width: step.toFixed(1), height: Math.max(0, y100 - py).toFixed(1),
                  fill: '#3B82C4', 'fill-opacity': 0.85
                }));
              }
            });
            dynamicG.appendChild(elSvg('path', { d: dTop, fill: 'none', stroke: '#4A89DC', 'stroke-width': 2 }));
          }

          // Arid yellow-dotted areas where temp curve lies above precip (t * 2 > mm)
          if (curT.length === 12 && curP.length === 12) {
            curT.forEach((t, i) => {
              const mm = curP[i] || 0;
              if (t > 0 && mm < t * 2) {
                const x1 = padL + i * step;
                const yt = yForTemp(t);
                const yp = yForPrecip(mm);
                if (yp > yt) {
                  dynamicG.appendChild(elSvg('rect', {
                    x: x1.toFixed(1), y: yt.toFixed(1),
                    width: step.toFixed(1), height: (yp - yt).toFixed(1),
                    fill: `url(#${patId})`
                  }));
                }
              }
            });
          }

          // Optional ghost solution overlay after checking draw mode
          if (ghostP && ghostP.length === 12) {
            let gTop = '';
            ghostP.forEach((mm, i) => {
              const x1 = padL + i * step;
              const py = yForPrecip(mm);
              gTop += (i === 0 ? `M ${x1.toFixed(1)} ${py.toFixed(1)}` : ` L ${x1.toFixed(1)} ${py.toFixed(1)}`) + ` L ${(x1 + step).toFixed(1)} ${py.toFixed(1)}`;
            });
            dynamicG.appendChild(elSvg('path', { d: gTop, fill: 'none', stroke: '#15803D', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }));
          }
          if (ghostT && ghostT.length === 12) {
            const gPts = ghostT.map((t, i) => `${(padL + i * step + step / 2).toFixed(1)},${yForTemp(t).toFixed(1)}`).join(' ');
            dynamicG.appendChild(elSvg('polyline', { fill: 'none', stroke: '#15803D', 'stroke-width': 1.8, 'stroke-dasharray': '4 3', points: gPts }));
          }

          dynamicG.appendChild(elSvg('line', { x1: padL, y1: zeroY, x2: padL + plotW, y2: zeroY, stroke: '#1E1E1E', 'stroke-width': 1.2 }));

          // Temperature curve
          if (curT.length > 0) {
            const pts = curT.map((t, i) => `${(padL + i * step + step / 2).toFixed(1)},${yForTemp(t).toFixed(1)}`).join(' ');
            dynamicG.appendChild(elSvg('polyline', {
              fill: 'none', stroke: '#C2185B', 'stroke-width': 2.6,
              'stroke-linejoin': 'round', 'stroke-linecap': 'round', points: pts
            }));
          }

          // Station header & summary inside diagram
          const stTxt = elSvg('text', { x: padL + 6, y: padT + 18, 'font-size': 14, 'font-weight': 700, fill: '#1E1E1E' });
          stTxt.textContent = stName;
          const altTxt = elSvg('text', { x: padL + 6, y: padT + 35, 'font-size': 12.5, 'font-weight': 500, fill: '#1E1E1E' });
          altTxt.textContent = `${stAlt} m ü. NN`;
          dynamicG.append(stTxt, altTxt);

          if (!opts.drawMode) {
            const avgTxt = elSvg('text', { x: padL + 6, y: padT + plotH - 7, 'font-size': 13, 'font-weight': 700, fill: '#C2185B' });
            avgTxt.textContent = `${String(cAvg).replace('.', ',')} °C`;
            const sumTxt = elSvg('text', { x: padL + 78, y: padT + plotH - 7, 'font-size': 13, 'font-weight': 700, fill: '#4A89DC' });
            sumTxt.textContent = `${cSum} mm`;
            dynamicG.append(avgTxt, sumTxt);
          }

          // Outer frame
          dynamicG.appendChild(elSvg('rect', { x: padL, y: padT, width: plotW, height: plotH, fill: 'none', stroke: '#1E1E1E', 'stroke-width': 1.2 }));

          // Month labels + interactive hover columns
          MONTHS.forEach((m, i) => {
            const x1 = padL + i * step;
            const mLbl = elSvg('text', { x: x1 + step / 2, y: padT + plotH + 16, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 500, fill: '#1E1E1E' });
            mLbl.textContent = m;
            dynamicG.appendChild(mLbl);

            const hitRect = elSvg('rect', { x: x1, y: padT, width: step, height: plotH, fill: 'transparent' });
            hitRect.addEventListener('mouseenter', () => {
              hitRect.setAttribute('fill', 'rgba(45, 74, 62, 0.08)');
              const tv = curT[i] ?? 0;
              const pv = curP[i] ?? 0;
              const state = pv < tv * 2 && tv > 0 ? 'arid (trocken)' : 'humid (feucht)';
              hoverLbl.textContent = `${monthNamesFull[i]}: ${String(tv).replace('.', ',')} °C · ${pv} mm (${state})`;
            });
            hitRect.addEventListener('mouseleave', () => {
              hitRect.setAttribute('fill', 'transparent');
              hoverLbl.textContent = opts.drawMode
                ? 'Klicke in die Monatsspalten, um Werte zu setzen.'
                : 'Maus über einen Monat bewegen für exakte Werte';
            });
            if (opts.drawMode && opts.onPlotClick) {
              hitRect.addEventListener('click', (e) => {
                const rect = svg.getBoundingClientRect();
                const svgY = ((e.clientY - rect.top) / rect.height) * 310;
                opts.onPlotClick(i, tempForY(svgY), precipForY(svgY));
              });
            }
            dynamicG.appendChild(hitRect);
          });
        };

        svg.appendChild(dynamicG);
        redraw(tArr, pArr);
        wrap.append(svg, hoverLbl);
        return { wrap, redraw };
      };

      // Render chart(s): either interactive draw canvas or standard / side-by-side comparison
      if (evalMode === 'draw') {
        // Show 12-month data table for student to plot
        const tbl = document.createElement('table');
        tbl.style.cssText = 'width:100%;border-collapse:collapse;font-size:0.78rem;margin-bottom:0.75rem;text-align:center;';
        tbl.innerHTML =
          `<thead><tr style="background:#FAFAFA;"><th style="border:1px solid #E5E5E5;padding:3px;">Monat</th>${MONTHS.map((m) => `<th style="border:1px solid #E5E5E5;padding:3px;">${m}</th>`).join('')}</tr></thead>` +
          `<tbody>` +
          `<tr><td style="border:1px solid #E5E5E5;padding:3px;font-weight:600;color:#C2185B;">°C</td>${temps.map((t) => `<td style="border:1px solid #E5E5E5;padding:3px;">${String(t).replace('.', ',')}</td>`).join('')}</tr>` +
          `<tr><td style="border:1px solid #E5E5E5;padding:3px;font-weight:600;color:#4A89DC;">mm</td>${precip.map((p) => `<td style="border:1px solid #E5E5E5;padding:3px;">${p}</td>`).join('')}</tr>` +
          `</tbody>`;
        body.appendChild(tbl);

        let drawTool = 'temp';
        const userT = new Array(12).fill(0);
        const userP = new Array(12).fill(0);

        const toolBar = document.createElement('div');
        toolBar.style.cssText = 'display:flex;gap:0.5rem;justify-content:center;margin-bottom:0.6rem;flex-wrap:wrap;';
        const btnT = document.createElement('button');
        btnT.type = 'button';
        btnT.className = 'btn-secondary';
        btnT.textContent = '● Temperatur (°C) zeichnen';
        const btnP = document.createElement('button');
        btnP.type = 'button';
        btnP.className = 'inserter-btn';
        btnP.textContent = '■ Niederschlag (mm) zeichnen';

        const syncTools = () => {
          btnT.className = drawTool === 'temp' ? 'btn-secondary' : 'inserter-btn';
          btnP.className = drawTool === 'precip' ? 'btn-secondary' : 'inserter-btn';
        };
        btnT.addEventListener('click', () => { drawTool = 'temp'; syncTools(); });
        btnP.addEventListener('click', () => { drawTool = 'precip'; syncTools(); });
        toolBar.append(btnT, btnP);
        body.appendChild(toolBar);

        const chartObj = buildDierckeChartEl(block.station || 'Station', block.altitude ?? 0, userT, userP, {
          drawMode: true,
          onPlotClick: (monthIdx, tVal, pVal) => {
            if (drawTool === 'temp') userT[monthIdx] = tVal;
            else userP[monthIdx] = pVal;
            chartObj.redraw(userT, userP);
          }
        });
        body.appendChild(chartObj.wrap);

        const drawActions = document.createElement('div');
        drawActions.className = 'ix-actions';
        const checkDrawBtn = document.createElement('button');
        checkDrawBtn.type = 'button';
        checkDrawBtn.className = 'btn-secondary';
        checkDrawBtn.textContent = 'Zeichnung prüfen';
        const drawFb = document.createElement('span');
        drawFb.className = 'ix-feedback';

        checkDrawBtn.addEventListener('click', () => {
          let okT = 0, okP = 0;
          for (let i = 0; i < 12; i++) {
            if (Math.abs(userT[i] - temps[i]) <= 3) okT++;
            if (Math.abs(userP[i] - precip[i]) <= Math.max(12, precip[i] * 0.2)) okP++;
          }
          const score = okT + okP;
          const passed = score >= 18;
          chartObj.redraw(userT, userP, temps, precip);
          const res = passed && ctx ? ctx.recordBlockScore(blockKey, 3, 3) : { delta: 0 };
          drawFb.textContent = passed
            ? `Stark gezeichnet! (${okT}/12 Temp., ${okP}/12 Niederschlag richtig; grün = Musterlösung)` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `${okT}/12 Temperatur- und ${okP}/12 Niederschlagswerte passen. Grün gestrichelt siehst du die exakte Kurve.`;
          drawFb.className = `ix-feedback ${passed ? 'is-ok' : 'is-err'}`;
        });
        drawActions.append(checkDrawBtn, drawFb);
        body.appendChild(drawActions);
      } else {
        const chartsRow = document.createElement('div');
        chartsRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;align-items:flex-start;margin-bottom:0.75rem;';
        chartsRow.appendChild(buildDierckeChartEl(block.station || 'Station', block.altitude ?? 0, temps, precip).wrap);
        if (block.compareEnabled) {
          const t2 = parse12(block.temps2 || PRESETS.kairo.temps);
          const p2 = parse12(block.precip2 || PRESETS.kairo.precip);
          chartsRow.appendChild(buildDierckeChartEl(block.station2 || 'Kairo', block.altitude2 ?? 74, t2, p2).wrap);
        }
        body.appendChild(chartsRow);
      }

      if ((block.evalMode || 'compact') === 'freetext') {
        const monthNamesFull = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
        const maxT = temps.length ? Math.max(...temps) : 0;
        const minT = temps.length ? Math.min(...temps) : 0;
        const maxMonth = monthNamesFull[temps.indexOf(maxT)] || 'Juli';
        const minMonth = monthNamesFull[temps.indexOf(minT)] || 'Januar';
        const amp = (maxT - minT).toFixed(1).replace('.', ',');

        const ta = document.createElement('textarea');
        ta.className = 'lesson-notes-input';
        ta.style.minHeight = '115px';
        ta.style.marginBottom = '0.85rem';
        ta.placeholder =
          'Schreibe eine vollständige Auswertung nach Diercke-Methode (Station & Höhe, Jahreswerte, Temperatur- & Niederschlagsverlauf, humid/arid, Klimazone) …';
        body.appendChild(ta);

        const actions = document.createElement('div');
        actions.className = 'ix-actions';
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-secondary';
        checkBtn.textContent = 'Auswertung prüfen';
        const helpBtn = document.createElement('button');
        helpBtn.type = 'button';
        helpBtn.className = 'sidebar-toggle';
        helpBtn.textContent = '? Diercke-Leitfaden';
        const sampleBtn = document.createElement('button');
        sampleBtn.type = 'button';
        sampleBtn.className = 'sidebar-toggle';
        sampleBtn.textContent = 'Musterlösung';
        const fb = document.createElement('span');
        fb.className = 'ix-feedback';

        const helpBox = document.createElement('div');
        helpBox.className = 'callout-block';
        helpBox.style.marginTop = '0.85rem';
        helpBox.style.marginBottom = '0';
        helpBox.hidden = true;
        helpBox.innerHTML =
          '<strong>Diercke-Methode (Klimadiagramm auswerten):</strong><br>' +
          '1. <strong>Einleitung:</strong> Name der Station, Höhenlage (m ü. NN).<br>' +
          '2. <strong>Überblick:</strong> Jahresmitteltemperatur (°C) und Jahresniederschlag (mm).<br>' +
          '3. <strong>Temperaturverlauf:</strong> Wärmster &amp; kältester Monat, Jahresschwankung (Amplitude).<br>' +
          '4. <strong>Niederschlagsverlauf:</strong> Ganzjährig, Sommer-/Wintermaximum, Regen-/Trockenzeit.<br>' +
          '5. <strong>Humid / Arid &amp; Klimazone:</strong> Feuchte vs. trockene Monate und abschließende Zuordnung zur Klimazone.';
        helpBtn.addEventListener('click', () => (helpBox.hidden = !helpBox.hidden));

        const sampleBox = document.createElement('div');
        sampleBox.className = 'callout-block';
        sampleBox.style.marginTop = '0.85rem';
        sampleBox.style.marginBottom = '0';
        sampleBox.hidden = true;
        sampleBox.innerHTML =
          `<strong>Muster-Auswertung (${block.station || 'Station'}):</strong><br>` +
          `Das Klimadiagramm zeigt die Station <strong>${block.station || 'Station'}</strong> in einer Höhe von <strong>${block.altitude ?? 0} m ü. NN</strong>. ` +
          `Die Jahresmitteltemperatur beträgt <strong>${String(avgTemp).replace('.', ',')} °C</strong> und der Jahresniederschlag liegt bei <strong>${sumPrecip} mm</strong>. ` +
          `Die höchste Temperatur wird im <strong>${maxMonth}</strong> (${String(maxT).replace('.', ',')} °C), die niedrigste im <strong>${minMonth}</strong> (${String(minT).replace('.', ',')} °C) erreicht — die Temperaturamplitude beträgt somit <strong>${amp} K</strong>. ` +
          (aridMonths === 0
            ? 'Da die Niederschlagskurve ganzjährig über der Temperaturkurve liegt, herrschen <strong>ganzjährig humide (feuchte)</strong> Verhältnisse. '
            : `Es gibt rund <strong>${aridMonths} aride (trockene) Monate</strong>, in denen der Niederschlag unter der Temperaturkurve liegt. `) +
          `Insgesamt lässt sich die Station der <strong>${block.zone || 'Gemäßigte Zone'}</strong> zuordnen.`;
        sampleBtn.addEventListener('click', () => (sampleBox.hidden = !sampleBox.hidden));

        const highlightBox = document.createElement('div');
        highlightBox.className = 'st-diff-box';
        highlightBox.hidden = true;

        const checklist = document.createElement('div');
        checklist.style.cssText = 'margin-top:0.85rem;display:flex;flex-direction:column;gap:0.35rem;font-size:0.9rem;';
        checklist.hidden = true;

        checkBtn.addEventListener('click', () => {
          const rawText = ta.value;
          const txt = rawText.toLowerCase();
          const stationName = (block.station || 'Berlin').trim();
          const altStr = String(block.altitude ?? 0);
          const avgDot = String(avgTemp);
          const avgComma = avgDot.replace('.', ',');
          const avgInt = String(Math.round(Number(avgTemp)));
          const zoneKey = (block.zone || 'Gemäßigte Zone').toLowerCase().split(/[\s(/]+/)[0].slice(0, 5);

          const criteria = [
            {
              label: `Station (${stationName}) & Höhe (${altStr} m) genannt`,
              regex: new RegExp(`(${stationName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|${altStr}\\s*m)`, 'gi'),
              ok: txt.includes(stationName.toLowerCase()) && txt.includes(altStr)
            },
            {
              label: `Jahresmitteltemperatur (${avgComma} °C) genannt`,
              regex: new RegExp(`(${avgComma.replace('.', '\\.')}|${avgDot.replace('.', '\\.')}|${avgInt}\\s*°c?)`, 'gi'),
              ok: txt.includes(avgComma) || txt.includes(avgDot) || txt.includes(`${avgInt}°`) || txt.includes(`${avgInt} °`)
            },
            {
              label: `Jahresniederschlag (${sumPrecip} mm) genannt`,
              regex: new RegExp(`(${sumPrecip}\\s*mm?)`, 'gi'),
              ok: txt.includes(String(sumPrecip))
            },
            {
              label: 'Temperaturverlauf (Maximum, Minimum, Schwankung) beschrieben',
              regex: /(sommer|winter|wärmst\w*|kältest\w*|maximum|minimum|schwank\w*|amplitude|juli|januar|august|gleichmäßig\w*)/gi,
              ok: /(sommer|winter|wärmst|kältest|maximum|minimum|schwank|amplitude|juli|januar|august|gleichmäßig)/.test(txt)
            },
            {
              label: 'Niederschlagsverteilung beschrieben',
              regex: /(ganzjährig\w*|regenzeit|niederschlagsmaximum|winterregen|sommerregen|verteil\w*|regnet)/gi,
              ok: /(ganzjährig|regenzeit|niederschlagsmaximum|winterregen|sommerregen|verteil|regnet|regen)/.test(txt)
            },
            {
              label: 'Feuchte / Trockenheit (humid / arid) eingeordnet',
              regex: /(humid\w*|arid\w*|feucht\w*|trocken\w*|dürre)/gi,
              ok:
                aridMonths === 0
                  ? /(humid|ganzjährig|feucht|kein.*trocken)/.test(txt)
                  : /(arid|trocken|dürre|wenig regen|trockenzeit)/.test(txt)
            },
            {
              label: `Klimazone (${block.zone || 'Gemäßigte Zone'}) benannt`,
              regex: new RegExp(`(${zoneKey}\\w*|mittelmeer\\w*|wüste\\w*|tropen\\w*|gemäßigt\\w*|polar\\w*)`, 'gi'),
              ok: txt.includes(zoneKey) || (zoneKey === 'subtr' && /(mittelmeer|wüste|arid)/.test(txt))
            }
          ];

          const score = criteria.filter((c) => c.ok).length;
          const res = ctx ? ctx.recordBlockScore(blockKey, score, criteria.length) : { delta: 0 };
          const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';

          // Highlight matched criteria directly in user's text
          let escaped = rawText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          criteria.forEach((c) => {
            if (c.ok && c.regex) {
              escaped = escaped.replace(c.regex, '<mark style="background:var(--accent-subtle);color:var(--accent);padding:0 3px;border-radius:3px;font-weight:500;">$1</mark>');
            }
          });
          highlightBox.hidden = !rawText.trim();
          highlightBox.innerHTML = `<div style="font-size:0.75rem;font-weight:600;color:var(--text-muted);margin-bottom:0.35rem;font-family:var(--font-ui);">ERKANNTE PUNKTE IN DEINEM TEXT</div>${escaped.replace(/\n/g, '<br>')}`;

          checklist.hidden = false;
          checklist.innerHTML = '';
          criteria.forEach((c) => {
            const row = document.createElement('div');
            row.style.color = c.ok ? 'var(--accent)' : 'var(--text-muted)';
            row.textContent = `${c.ok ? '✓ Erfüllt:' : '○ Fehlt noch:'} ${c.label}`;
            checklist.appendChild(row);
          });

          fb.className = `ix-feedback ${score >= 6 ? 'is-ok' : 'is-err'}`;
          fb.textContent = `${score} von ${criteria.length} Kriterien erfüllt.${note}`;
        });

        actions.append(checkBtn, helpBtn, sampleBtn, fb);
        body.append(actions, highlightBox, checklist, helpBox, sampleBox);
      } else if (evalMode === 'compact') {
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
      }
      box.appendChild(body);
      return box;
    }
  };
})();
