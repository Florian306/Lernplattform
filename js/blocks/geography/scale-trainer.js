(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PRESETS = [
    { label: 'Wanderkarte (1 : 50.000)', mode: 'toReal', scale: 50000, mapCm: 6 },
    { label: 'Autokarte (1 : 250.000)', mode: 'toReal', scale: 250000, mapCm: 4.5 },
    { label: 'Deutschland (1 : 2.000.000)', mode: 'toMap', scale: 2000000, realKm: 120 },
    { label: 'Maßstab bestimmen', mode: 'findScale', mapCm: 5, realKm: 25 }
  ];

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function fmtNum(n) {
    return Number(n).toLocaleString('de-DE');
  }

  function buildScaleBarSvg(scale) {
    const svg = elSvg('svg', { viewBox: '0 0 460 66', class: 'geo-svg-canvas' });
    svg.style.maxHeight = '76px';
    svg.style.background = '#FFFFFF';

    // 1 cm on map = scale / 100000 km
    const kmPerCm = scale / 100000;
    const x0 = 40;
    const y0 = 28;
    const segW = 76;

    for (let i = 0; i < 5; i++) {
      svg.appendChild(elSvg('rect', {
        x: x0 + i * segW,
        y: y0,
        width: segW,
        height: 10,
        fill: i % 2 === 0 ? '#2D4A3E' : '#FFFFFF',
        stroke: '#2D4A3E',
        'stroke-width': 1.2
      }));
      const t = elSvg('text', {
        x: x0 + i * segW,
        y: y0 - 6,
        'text-anchor': 'middle',
        'font-size': 11,
        fill: '#444444'
      });
      t.textContent = `${i} cm`;
      svg.appendChild(t);

      const kmVal = +(i * kmPerCm).toFixed(2);
      const t2 = elSvg('text', {
        x: x0 + i * segW,
        y: y0 + 26,
        'text-anchor': 'middle',
        'font-size': 11,
        fill: '#2D4A3E',
        'font-weight': 600
      });
      t2.textContent = i === 0 ? '0' : `${fmtNum(kmVal)} km`;
      svg.appendChild(t2);
    }

    const endCm = elSvg('text', { x: x0 + 5 * segW, y: y0 - 6, 'text-anchor': 'middle', 'font-size': 11, fill: '#444444' });
    endCm.textContent = '5 cm';
    svg.appendChild(endCm);

    const endKm = elSvg('text', { x: x0 + 5 * segW, y: y0 + 26, 'text-anchor': 'middle', 'font-size': 11, fill: '#2D4A3E', 'font-weight': 600 });
    endKm.textContent = `${fmtNum(+(5 * kmPerCm).toFixed(2))} km`;
    svg.appendChild(endKm);

    return svg;
  }

  registry.geo_scale = {
    label: 'Geographie: Maßstab-Trainer',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_scale',
      title: 'Maßstab umrechnen',
      mode: 'toReal',
      scale: 50000,
      mapCm: 6,
      realKm: 3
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
          block.mode = p.mode;
          if (p.scale) block.scale = p.scale;
          if (p.mapCm) block.mapCm = p.mapCm;
          if (p.realKm) block.realKm = p.realKm;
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
        '<option value="toReal">Wirklichkeit (km) aus Kartenstrecke (cm) berechnen</option>' +
        '<option value="toMap">Kartenstrecke (cm) aus Wirklichkeit (km) berechnen</option>' +
        '<option value="findScale">Maßstab (1 : X) bestimmen</option>';
      sel.value = block.mode || 'toReal';
      sel.addEventListener('change', () => {
        block.mode = sel.value;
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      mWrap.append(lbl, sel);
      card.appendChild(mWrap);

      if (block.mode !== 'findScale') {
        card.appendChild(helpers.createInputField('Maßstabszahl (1 : X)', String(block.scale || 50000), (v) => (block.scale = Math.max(100, parseInt(v, 10) || 50000))));
      }
      if (block.mode === 'toReal' || block.mode === 'findScale') {
        card.appendChild(helpers.createInputField('Strecke auf der Karte (cm)', String(block.mapCm || 6), (v) => (block.mapCm = parseFloat(v) || 1)));
      }
      if (block.mode === 'toMap' || block.mode === 'findScale') {
        card.appendChild(helpers.createInputField('Strecke in Wirklichkeit (km)', String(block.realKm || 25), (v) => (block.realKm = parseFloat(v) || 1)));
      }
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Maßstab umrechnen';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = 'Maßstab';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const mode = block.mode || 'toReal';
      const scale = Number(block.scale) || 50000;
      const mapCm = Number(block.mapCm) || 6;
      const realKm = Number(block.realKm) || 25;

      let expected = 0;
      let unit = 'km';
      let promptText = '';

      if (mode === 'toReal') {
        expected = +((mapCm * scale) / 100000).toFixed(2);
        unit = 'km';
        promptText = `Auf einer Karte im Maßstab 1 : ${fmtNum(scale)} misst eine Strecke ${fmtNum(mapCm)} cm. Wie lang ist sie in Wirklichkeit?`;
      } else if (mode === 'toMap') {
        expected = +((realKm * 100000) / scale).toFixed(2);
        unit = 'cm';
        promptText = `Zwei Orte liegen in Wirklichkeit ${fmtNum(realKm)} km auseinander. Wie viele cm sind sie auf einer Karte im Maßstab 1 : ${fmtNum(scale)} voneinander entfernt?`;
      } else {
        expected = Math.round((realKm * 100000) / mapCm);
        unit = '';
        promptText = `Eine Strecke von ${fmtNum(realKm)} km ist auf einer Karte genau ${fmtNum(mapCm)} cm lang. Wie lautet die Maßstabszahl X (1 : X)?`;
      }

      const prompt = document.createElement('p');
      prompt.className = 'ix-prompt';
      prompt.textContent = promptText;
      body.appendChild(prompt);

      if (mode !== 'findScale') {
        const barWrap = document.createElement('div');
        barWrap.style.marginBottom = '0.85rem';
        barWrap.appendChild(buildScaleBarSvg(scale));
        body.appendChild(barWrap);
      }

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:0.5rem;margin-bottom:0.85rem;flex-wrap:wrap;';
      if (mode === 'findScale') {
        const pref = document.createElement('span');
        pref.style.fontWeight = '600';
        pref.textContent = '1 :';
        row.appendChild(pref);
      }
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'ix-blank-input';
      inp.style.width = '180px';
      inp.placeholder = mode === 'findScale' ? 'z. B. 500000' : `Ergebnis in ${unit}`;
      row.appendChild(inp);
      if (unit) {
        const uSpan = document.createElement('span');
        uSpan.style.fontWeight = '600';
        uSpan.textContent = unit;
        row.appendChild(uSpan);
      }
      body.appendChild(row);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'btn-secondary';
      checkBtn.textContent = 'Überprüfen';

      const hintBtn = document.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'inserter-btn';
      hintBtn.textContent = '? Rechenhilfe';

      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      const hintBox = document.createElement('div');
      hintBox.hidden = true;
      hintBox.style.cssText = 'margin-top:0.65rem;padding:0.55rem 0.75rem;background:#FAFAFA;border:1px solid #E5E5E5;border-radius:6px;font-size:0.84rem;color:#444444;';
      hintBox.textContent = 'Merke: 1 km = 100.000 cm (5 Nullen streichen bzw. anhängen). Beispiel: Bei 1 : 50.000 entspricht 1 cm auf der Karte genau 0,5 km in der Wirklichkeit.';

      hintBtn.addEventListener('click', () => { hintBox.hidden = !hintBox.hidden; });

      checkBtn.addEventListener('click', () => {
        const raw = (inp.value || '').replace(/\./g, '').replace(',', '.').trim();
        const val = parseFloat(raw);
        if (isNaN(val)) {
          fb.textContent = 'Bitte gib eine gültige Zahl ein.';
          fb.className = 'ix-feedback is-err';
          return;
        }
        const tol = mode === 'findScale' ? Math.max(10, expected * 0.01) : 0.15;
        const ok = Math.abs(val - expected) <= tol;
        const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
        fb.textContent = ok
          ? `Richtig gerechnet! (${mode === 'findScale' ? '1 : ' + fmtNum(expected) : fmtNum(expected) + ' ' + unit})` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
          : `Noch nicht ganz. Tipp: Streiche bzw. ergänze 5 Nullen für cm ↔ km.`;
        fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
      });

      actions.append(checkBtn, hintBtn, fb);
      body.append(actions, hintBox);
      box.appendChild(body);
      return box;
    }
  };
})();
