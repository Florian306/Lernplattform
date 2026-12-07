(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const CITIES = [
    { name: 'Berlin', lat: 52, lon: 13 },
    { name: 'Tokio', lat: 36, lon: 140 },
    { name: 'New York', lat: 41, lon: -74 },
    { name: 'Kapstadt', lat: -34, lon: 18 },
    { name: 'Rio de Janeiro', lat: -23, lon: -43 },
    { name: 'Sydney', lat: -34, lon: 151 }
  ];

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function fmtCoord(lat, lon) {
    const ns = lat >= 0 ? 'N' : 'S';
    const ew = lon >= 0 ? 'O' : 'W';
    return `${Math.abs(lat)}° ${ns}, ${Math.abs(lon)}° ${ew}`;
  }

  registry.geo_coord_net = {
    label: 'Geographie: Gradnetz & Koordinaten',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_coord_net',
      title: 'Gradnetz-Trainer',
      mode: 'find',
      city: 'Berlin',
      lat: 52,
      lon: 13,
      tolerance: 12
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const presetRow = document.createElement('div');
      presetRow.className = 'wp-doc-meta';
      presetRow.style.marginBottom = '0.65rem';
      CITIES.forEach((c) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'inserter-btn';
        btn.textContent = c.name;
        btn.addEventListener('click', () => {
          block.city = c.name;
          block.lat = c.lat;
          block.lon = c.lon;
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        });
        presetRow.appendChild(btn);
      });
      card.appendChild(presetRow);

      const mWrap = document.createElement('div');
      mWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Aufgaben-Modus';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="find">Ort im Gradnetz anklicken (Koordinate gegeben)</option>' +
        '<option value="read">Koordinaten vom Pin ablesen</option>';
      sel.value = block.mode || 'find';
      sel.addEventListener('change', (e) => {
        block.mode = e.target.value;
        helpers.scheduleAutoSave();
      });
      mWrap.append(lbl, sel);
      card.appendChild(mWrap);

      const row = document.createElement('div');
      row.className = 'pair-editor-row';
      row.style.gridTemplateColumns = '1fr 1fr 1fr';
      row.append(
        helpers.createInputField('Ortsname', block.city || 'Berlin', (v) => (block.city = v)),
        helpers.createInputField('Breitengrad (-90 bis 90)', String(block.lat ?? 52), (v) => (block.lat = Number(v) || 0)),
        helpers.createInputField('Längengrad (-180 bis 180)', String(block.lon ?? 13), (v) => (block.lon = Number(v) || 0))
      );
      card.appendChild(row);
    },
    renderPlayer(block, blockKey, ctx) {
      const mode = block.mode || 'find';
      const targetLat = Number(block.lat ?? 52);
      const targetLon = Number(block.lon ?? 13);
      const tol = Number(block.tolerance ?? 12);

      const box = document.createElement('div');
      box.className = 'inline-h5p-block';

      const header = document.createElement('div');
      header.className = 'inline-h5p-header';
      const title = document.createElement('h3');
      title.className = 'inline-h5p-title';
      title.textContent = block.title || 'Gradnetz-Trainer';
      const badge = document.createElement('span');
      badge.className = 'inline-h5p-badge';
      badge.textContent = 'Gradnetz';
      header.append(title, badge);
      box.appendChild(header);

      const body = document.createElement('div');
      body.className = 'inline-h5p-body';

      const prompt = document.createElement('p');
      prompt.className = 'ix-question';
      prompt.textContent =
        mode === 'find'
          ? `Klicke im Gradnetz auf die Position von ${block.city || 'Ziel'} (${fmtCoord(targetLat, targetLon)}):`
          : `Lies Breiten- und Längengrad des markierten Ortes (${block.city || 'Punkt'}) ab:`;
      body.appendChild(prompt);

      const W = 540, H = 270;
      const toX = (lon) => ((lon + 180) / 360) * W;
      const toY = (lat) => ((90 - lat) / 180) * H;

      const svg = elSvg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plotter-svg' });
      svg.style.cursor = mode === 'find' ? 'crosshair' : 'default';
      svg.style.userSelect = 'none';
      body.appendChild(svg);

      let userPin = null;
      let revealed = false;

      const drawMap = () => {
        svg.innerHTML = '';
        svg.appendChild(elSvg('rect', { x: 0, y: 0, width: W, height: H, fill: '#F7FAF9' }));

        // Simplified continent silhouettes for visual orientation
        const landPolys = [
          '60,40 165,35 155,115 105,125 75,85', // North America
          '135,135 190,145 170,235 145,235 130,175', // South America
          '245,45 315,40 310,95 250,95', // Europe
          '245,102 325,105 310,205 275,210 242,145', // Africa
          '318,38 465,42 450,125 360,130 320,95', // Asia
          '425,165 495,168 490,218 430,212' // Australia
        ];
        landPolys.forEach((pts) => {
          svg.appendChild(elSvg('polygon', { points: pts, fill: '#E4ECE7', stroke: '#B8C9BF', 'stroke-width': 1 }));
        });

        // Meridians & Parallels
        for (let lon = -150; lon <= 150; lon += 30) {
          const x = toX(lon);
          svg.appendChild(elSvg('line', { x1: x, y1: 0, x2: x, y2: H, stroke: lon === 0 ? '#1D4ED8' : '#DCE2DE', 'stroke-width': lon === 0 ? 1.5 : 0.8 }));
          const t = elSvg('text', { x: x + 2, y: H - 5, 'font-size': 8, fill: '#666' });
          t.textContent = lon === 0 ? '0°' : `${Math.abs(lon)}°${lon > 0 ? 'O' : 'W'}`;
          svg.appendChild(t);
        }
        for (let lat = -60; lat <= 60; lat += 30) {
          const y = toY(lat);
          svg.appendChild(elSvg('line', { x1: 0, y1: y, x2: W, y2: y, stroke: lat === 0 ? '#1D4ED8' : '#DCE2DE', 'stroke-width': lat === 0 ? 1.5 : 0.8 }));
          const t = elSvg('text', { x: 4, y: y - 3, 'font-size': 8, fill: '#666' });
          t.textContent = lat === 0 ? 'Äquator 0°' : `${Math.abs(lat)}°${lat > 0 ? 'N' : 'S'}`;
          svg.appendChild(t);
        }

        // Tropics (23.5° N/S)
        [23.5, -23.5].forEach((lat) => {
          svg.appendChild(elSvg('line', { x1: 0, y1: toY(lat), x2: W, y2: toY(lat), stroke: '#C8A87A', 'stroke-width': 0.9, 'stroke-dasharray': '4,3' }));
        });

        if (mode === 'read' || revealed) {
          svg.appendChild(elSvg('circle', { cx: toX(targetLon), cy: toY(targetLat), r: 6, fill: '#1D4ED8', stroke: '#FFF', 'stroke-width': 2 }));
        }
        if (userPin) {
          svg.appendChild(elSvg('circle', { cx: toX(userPin.lon), cy: toY(userPin.lat), r: 6, fill: '#8C2D2D', stroke: '#FFF', 'stroke-width': 2 }));
        }
      };

      let latInp = null;
      let lonInp = null;

      if (mode === 'find') {
        svg.addEventListener('click', (e) => {
          const rect = svg.getBoundingClientRect();
          const lon = Math.round(((e.clientX - rect.left) / rect.width) * 360 - 180);
          const lat = Math.round(90 - ((e.clientY - rect.top) / rect.height) * 180);
          userPin = { lat, lon };
          drawMap();
        });
      } else {
        const row = document.createElement('div');
        row.className = 'pair-editor-row';
        row.style.gridTemplateColumns = '1fr 1fr';
        row.style.marginBottom = '1rem';
        latInp = document.createElement('input');
        latInp.type = 'number';
        latInp.className = 'ix-blank-input';
        latInp.style.width = '100%';
        latInp.placeholder = 'Breitengrad (-90 bis 90, z. B. 52)';
        lonInp = document.createElement('input');
        lonInp.type = 'number';
        lonInp.className = 'ix-blank-input';
        lonInp.style.width = '100%';
        lonInp.placeholder = 'Längengrad (-180 bis 180, z. B. 13)';
        row.append(latInp, lonInp);
        body.appendChild(row);
      }

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'btn-secondary';
      checkBtn.textContent = 'Überprüfen';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      checkBtn.addEventListener('click', () => {
        revealed = true;
        drawMap();
        let ok = false;
        if (mode === 'find') {
          if (!userPin) return;
          const dist = Math.hypot(userPin.lat - targetLat, userPin.lon - targetLon);
          ok = dist <= tol;
          fb.textContent = ok
            ? `Super getroffen! (${fmtCoord(targetLat, targetLon)})`
            : `Dein Pin: ${fmtCoord(userPin.lat, userPin.lon)} — Ziel (grün): ${fmtCoord(targetLat, targetLon)}.`;
        } else {
          const uLat = Number(latInp.value);
          const uLon = Number(lonInp.value);
          ok = Math.abs(uLat - targetLat) <= tol && Math.abs(uLon - targetLon) <= tol;
          fb.textContent = ok ? `Richtig abgelesen! (${fmtCoord(targetLat, targetLon)})` : `Gesucht war ca. ${fmtCoord(targetLat, targetLon)} (±${tol}°).`;
        }
        const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
        if (res.delta > 0) fb.textContent += ` (+${res.delta} Pkt.)`;
        fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
      });

      actions.append(checkBtn, fb);
      body.appendChild(actions);
      box.appendChild(body);
      drawMap();
      return box;
    }
  };
})();
