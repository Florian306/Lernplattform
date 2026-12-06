(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const KEYS = [
    { major: 'C', minor: 'a', acc: '0', freq: 261.63 },
    { major: 'G', minor: 'e', acc: '1♯', freq: 392.00 },
    { major: 'D', minor: 'h', acc: '2♯', freq: 293.66 },
    { major: 'A', minor: 'f♯', acc: '3♯', freq: 440.00 },
    { major: 'E', minor: 'c♯', acc: '4♯', freq: 329.63 },
    { major: 'H', minor: 'g♯', acc: '5♯', freq: 493.88 },
    { major: 'F♯/G♭', minor: 'd♯/e♭', acc: '6♯/6♭', freq: 369.99 },
    { major: 'D♭', minor: 'b', acc: '5♭', freq: 277.18 },
    { major: 'A♭', minor: 'f', acc: '4♭', freq: 415.30 },
    { major: 'E♭', minor: 'c', acc: '3♭', freq: 311.13 },
    { major: 'B', minor: 'g', acc: '2♭', freq: 466.16 },
    { major: 'F', minor: 'd', acc: '1♭', freq: 349.23 }
  ];

  let audioCtx = null;
  function playMajorChord(baseFreq) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      [0, 4, 7].forEach((s) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq * Math.pow(2, s / 12), now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.85);
      });
    } catch (_) { /* ignore */ }
  }

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  registry.music_circle_fifths = {
    label: 'Musik: Quintenzirkel',
    isExercise: true,
    defaultBlock: () => ({
      type: 'music_circle_fifths',
      title: 'Quintenzirkel-Trainer',
      mode: 'quiz',
      targetIndex: 3
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const mWrap = document.createElement('div');
      mWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Modus';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="quiz">Quiz: Tonart anhand der Vorzeichen anklicken</option>' +
        '<option value="explore">Freies Erkunden (mit Akkord-Klang)</option>';
      sel.value = block.mode || 'quiz';
      sel.addEventListener('change', () => {
        block.mode = sel.value;
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      mWrap.append(lbl, sel);
      card.appendChild(mWrap);

      if ((block.mode || 'quiz') === 'quiz') {
        const kWrap = document.createElement('div');
        kWrap.className = 'form-field';
        const kl = document.createElement('label');
        kl.textContent = 'Gesuchte Tonart';
        const ks = document.createElement('select');
        KEYS.forEach((k, idx) => {
          const opt = document.createElement('option');
          opt.value = String(idx);
          opt.textContent = `${k.major}-Dur / ${k.minor}-Moll (${k.acc})`;
          ks.appendChild(opt);
        });
        ks.value = String(block.targetIndex != null ? block.targetIndex : 3);
        ks.addEventListener('change', () => { block.targetIndex = parseInt(ks.value, 10) || 0; helpers.scheduleAutoSave(); });
        kWrap.append(kl, ks);
        card.appendChild(kWrap);
      }
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Quintenzirkel';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = 'Quintenzirkel';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const mode = block.mode || 'quiz';
      const targetIdx = Number(block.targetIndex) || 0;
      const targetKey = KEYS[targetIdx] || KEYS[0];

      const prompt = document.createElement('p');
      prompt.className = 'ix-prompt';
      prompt.textContent = mode === 'quiz'
        ? `Klicke im Quintenzirkel auf die Tonart mit genau ${targetKey.acc === '0' ? 'keinen Vorzeichen' : targetKey.acc + ' Vorzeichen'}!`
        : 'Klicke auf eine Tonart im Quintenzirkel, um Vorzeichen, Moll-Parallele und den Dur-Dreiklang zu hören.';
      body.appendChild(prompt);

      const svg = elSvg('svg', { viewBox: '0 0 320 320', class: 'geo-svg-canvas' });
      svg.style.cssText = 'max-width:320px;margin:0 auto 0.75rem;display:block;background:transparent;border:none;';

      const cx = 160, cy = 160;
      svg.appendChild(elSvg('circle', { cx, cy, r: 142, fill: '#FAFAFA', stroke: '#D5D5D5', 'stroke-width': 1.2 }));
      svg.appendChild(elSvg('circle', { cx, cy, r: 96, fill: '#FFFFFF', stroke: '#E5E5E5', 'stroke-width': 1 }));
      svg.appendChild(elSvg('circle', { cx, cy, r: 52, fill: '#FAFAFA', stroke: '#E5E5E5', 'stroke-width': 1 }));

      const centerTxt = elSvg('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: '#2D4A3E' });
      centerTxt.textContent = 'Dur / Moll';
      svg.appendChild(centerTxt);

      const fb = document.createElement('div');
      fb.className = 'ix-feedback';
      fb.style.textAlign = 'center';

      KEYS.forEach((k, i) => {
        const angle = ((i * 30) - 90) * (Math.PI / 180);
        const mx = cx + Math.cos(angle) * 119;
        const my = cy + Math.sin(angle) * 119;
        const ix = cx + Math.cos(angle) * 74;
        const iy = cy + Math.sin(angle) * 74;

        const g = elSvg('g', { style: 'cursor:pointer;' });
        const circ = elSvg('circle', { cx: mx, cy: my, r: 19, fill: '#FFFFFF', stroke: '#2D4A3E', 'stroke-width': 1.2 });
        const mTxt = elSvg('text', { x: mx, y: my + 4, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#1E1E1E' });
        mTxt.textContent = k.major;

        const minTxt = elSvg('text', { x: ix, y: iy + 4, 'text-anchor': 'middle', 'font-size': 10, fill: '#555555' });
        minTxt.textContent = k.minor;

        g.append(circ, mTxt, minTxt);
        g.addEventListener('click', () => {
          playMajorChord(k.freq);
          if (mode === 'explore') {
            fb.textContent = `${k.major}-Dur / ${k.minor}-Moll · Vorzeichen: ${k.acc}`;
            fb.className = 'ix-feedback';
          } else {
            const ok = i === targetIdx;
            circ.setAttribute('fill', ok ? '#DCFCE7' : '#FEE2E2');
            const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
            fb.textContent = ok
              ? `Richtig! ${k.major}-Dur (${k.minor}-Moll) hat ${k.acc}.` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
              : `Das war ${k.major}-Dur (${k.acc}) – versuche es nochmal!`;
            fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
          }
        });
        svg.appendChild(g);
      });

      body.append(svg, fb);
      box.appendChild(body);
      return box;
    }
  };
})();
