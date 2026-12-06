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
        '<option value="freetext">Freitext-Auswertung (5-Kriterien-Erwartungshorizont)</option>';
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
      } else {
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
