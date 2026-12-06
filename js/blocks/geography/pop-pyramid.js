(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const GROUPS = ['75+', '60–74', '45–59', '30–44', '15–29', '0–14'];

  const SHAPES = {
    pyramid: {
      label: 'Pyramide (stark wachsend)',
      values: [3, 6, 10, 15, 22, 30]
    },
    beehive: {
      label: 'Bienenkorb (stationär / stabil)',
      values: [8, 14, 17, 17, 16, 15]
    },
    urn: {
      label: 'Urne (schrumpfend / überaltert)',
      values: [11, 18, 22, 16, 12, 9]
    }
  };

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  registry.geo_pop_pyramid = {
    label: 'Geographie: Bevölkerungspyramide',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_pop_pyramid',
      title: 'Altersstruktur bestimmen',
      country: 'Beispiel-Land',
      shape: 'urn'
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));
      card.appendChild(helpers.createInputField('Land / Region', block.country || 'Beispiel-Land', (v) => (block.country = v)));

      const wrap = document.createElement('div');
      wrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Demografische Form (Lösung)';
      const sel = document.createElement('select');
      Object.entries(SHAPES).forEach(([k, s]) => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = s.label;
        sel.appendChild(opt);
      });
      sel.value = block.shape || 'urn';
      sel.addEventListener('change', (e) => {
        block.shape = e.target.value;
        helpers.scheduleAutoSave();
      });
      wrap.append(lbl, sel);
      card.appendChild(wrap);
    },
    renderPlayer(block, blockKey, ctx) {
      const targetKey = block.shape || 'urn';
      const vals = (SHAPES[targetKey] || SHAPES.urn).values;

      const box = document.createElement('div');
      box.className = 'inline-h5p-block';

      const header = document.createElement('div');
      header.className = 'inline-h5p-header';
      const title = document.createElement('h3');
      title.className = 'inline-h5p-title';
      title.textContent = `${block.title || 'Bevölkerungspyramide'} · ${block.country || ''}`;
      const badge = document.createElement('span');
      badge.className = 'inline-h5p-badge';
      badge.textContent = 'Demografie';
      header.append(title, badge);
      box.appendChild(header);

      const body = document.createElement('div');
      body.className = 'inline-h5p-body';

      const svg = elSvg('svg', { viewBox: '0 0 420 200', class: 'plotter-svg' });
      const cx = 210;
      const maxV = 32;

      const mLbl = elSvg('text', { x: 110, y: 16, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 600, fill: '#2A5C82' });
      mLbl.textContent = 'Männlich';
      const fLbl = elSvg('text', { x: 310, y: 16, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 600, fill: '#2D4A3E' });
      fLbl.textContent = 'Weiblich';
      svg.append(mLbl, fLbl);

      vals.forEach((v, i) => {
        const y = 26 + i * 26;
        const w = (v / maxV) * 155;
        svg.appendChild(elSvg('rect', { x: cx - 26 - w, y, width: w, height: 20, fill: '#2A5C82', opacity: 0.78 }));
        svg.appendChild(elSvg('rect', { x: cx + 26, y, width: w, height: 20, fill: '#2D4A3E', opacity: 0.82 }));
        const gLbl = elSvg('text', { x: cx, y: y + 14, 'text-anchor': 'middle', 'font-size': 9.5, fill: '#555' });
        gLbl.textContent = GROUPS[i];
        svg.appendChild(gLbl);
      });
      body.appendChild(svg);

      const prompt = document.createElement('p');
      prompt.className = 'ix-question';
      prompt.textContent = 'Welche demografische Grundform zeigt diese Bevölkerungspyramide?';
      body.appendChild(prompt);

      const opts = document.createElement('div');
      opts.className = 'ix-options';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      Object.entries(SHAPES).forEach(([k, s]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ix-option';
        btn.textContent = s.label;
        btn.addEventListener('click', () => {
          opts.querySelectorAll('.ix-option').forEach((el) => el.classList.remove('is-correct', 'is-wrong'));
          const ok = k === targetKey;
          btn.classList.add(ok ? 'is-correct' : 'is-wrong');
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
          fb.textContent = ok ? `Richtig erkannt!${note}` : 'Schau dir das Verhältnis zwischen jungen (unten) und älteren Gruppen (oben) nochmal an.';
        });
        opts.appendChild(btn);
      });

      body.append(opts, fb);
      box.appendChild(body);
      return box;
    }
  };
})();
