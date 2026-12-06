(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});

  let audioCtx = null;
  function playClick(accent) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(accent ? 880 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.06);
      gain.gain.setValueAtTime(accent ? 0.35 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (_) { /* ignore */ }
  }

  registry.music_rhythm = {
    label: 'Musik: Rhythmus- & Taktarten-Studio',
    isExercise: true,
    defaultBlock: () => ({
      type: 'music_rhythm',
      title: 'Rhythmus-Diktat (4/4-Takt)',
      mode: 'copy',
      meter: '4/4',
      bpm: 100,
      pattern: '1,0,1,0,1,1,1,0'
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const mWrap = document.createElement('div');
      mWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Modus';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="copy">Rhythmus-Diktat (anhören & nachbauen)</option>' +
        '<option value="free">Freies Rhythmus-Studio (Experimentieren)</option>';
      sel.value = block.mode || 'copy';
      sel.addEventListener('change', () => { block.mode = sel.value; helpers.scheduleAutoSave(); });
      mWrap.append(lbl, sel);
      card.appendChild(mWrap);

      const tWrap = document.createElement('div');
      tWrap.className = 'form-field';
      const tl = document.createElement('label');
      tl.textContent = 'Taktart';
      const ts = document.createElement('select');
      ts.innerHTML = '<option value="4/4">4/4-Takt (8 Achtel-Schritte)</option><option value="3/4">3/4-Takt (6 Achtel-Schritte)</option>';
      ts.value = block.meter || '4/4';
      ts.addEventListener('change', () => {
        block.meter = ts.value;
        block.pattern = ts.value === '3/4' ? '1,0,1,1,1,0' : '1,0,1,0,1,1,1,0';
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      tWrap.append(tl, ts);
      card.appendChild(tWrap);

      card.appendChild(helpers.createInputField('Tempo (BPM)', String(block.bpm || 100), (v) => (block.bpm = Math.max(50, Math.min(180, parseInt(v, 10) || 100)))));
      card.appendChild(helpers.createInputField('Ziel-Pattern (1 = Schlag, 0 = Pause, kommagetrennt)', block.pattern || '1,0,1,0,1,1,1,0', (v) => (block.pattern = v)));
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Rhythmus-Studio';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = block.meter || '4/4';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const mode = block.mode || 'copy';
      const stepsCount = (block.meter || '4/4') === '3/4' ? 6 : 8;
      const bpm = Number(block.bpm) || 100;
      const target = (block.pattern || '1,0,1,0,1,1,1,0')
        .split(',')
        .map((x) => (x.trim() === '1' ? 1 : 0))
        .slice(0, stepsCount);
      while (target.length < stepsCount) target.push(0);

      const userPat = mode === 'free' ? target.slice() : new Array(stepsCount).fill(0);

      const prompt = document.createElement('p');
      prompt.className = 'ix-prompt';
      prompt.textContent = mode === 'copy'
        ? 'Höre dir den Ziel-Rhythmus an, klicke die Schläge im Raster nach und prüfe dein Ergebnis.'
        : 'Klicke auf die Zählzeiten, um eigene Rhythmen zu bauen und abzuspielen.';
      body.appendChild(prompt);

      const grid = document.createElement('div');
      grid.style.cssText = `display:grid;grid-template-columns:repeat(${stepsCount},1fr);gap:0.4rem;margin-bottom:0.85rem;`;
      const cells = [];

      const renderGrid = (activeStep = -1) => {
        cells.forEach((btn, i) => {
          const on = userPat[i] === 1;
          btn.style.background = on ? '#2D4A3E' : '#FAFAFA';
          btn.style.color = on ? '#FFFFFF' : '#444444';
          btn.style.borderColor = i === activeStep ? '#C2185B' : (on ? '#2D4A3E' : '#D5D5D5');
          btn.style.boxShadow = i === activeStep ? '0 0 0 2px rgba(194,24,91,0.35)' : 'none';
        });
      };

      for (let i = 0; i < stepsCount; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = 'height:54px;border:1.5px solid #D5D5D5;border-radius:6px;font-weight:700;font-size:0.85rem;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;';
        const countLabel = i % 2 === 0 ? String(i / 2 + 1) : '+';
        btn.innerHTML = `<span>${countLabel}</span>`;
        btn.addEventListener('click', () => {
          userPat[i] = userPat[i] ? 0 : 1;
          if (userPat[i]) playClick(i === 0);
          renderGrid();
        });
        cells.push(btn);
        grid.appendChild(btn);
      }
      renderGrid();
      body.appendChild(grid);

      let timer = null;
      const playSeq = (seq, highlight) => {
        if (timer) { clearInterval(timer); timer = null; }
        let idx = 0;
        const stepMs = (60000 / bpm) / 2;
        const tick = () => {
          if (idx >= stepsCount) {
            clearInterval(timer);
            timer = null;
            renderGrid(-1);
            return;
          }
          if (highlight) renderGrid(idx);
          if (seq[idx]) playClick(idx === 0);
          idx++;
        };
        tick();
        timer = setInterval(tick, stepMs);
      };

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      if (mode === 'copy') {
        const hearTarget = document.createElement('button');
        hearTarget.type = 'button';
        hearTarget.className = 'btn-secondary';
        hearTarget.textContent = '▶ Ziel-Rhythmus anhören';
        hearTarget.addEventListener('click', () => playSeq(target, false));

        const hearMine = document.createElement('button');
        hearMine.type = 'button';
        hearMine.className = 'inserter-btn';
        hearMine.textContent = '▶ Meinen Rhythmus spielen';
        hearMine.addEventListener('click', () => playSeq(userPat, true));

        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'inserter-btn';
        checkBtn.textContent = 'Prüfen';
        checkBtn.addEventListener('click', () => {
          const ok = target.every((v, i) => v === userPat[i]);
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = ok
            ? 'Perfekt nachgebaut! Der Rhythmus sitzt!' + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : 'Noch nicht ganz identisch – höre dir Ziel- und deinen Rhythmus im Vergleich an!';
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        });
        actions.append(hearTarget, hearMine, checkBtn, fb);
      } else {
        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'btn-secondary';
        playBtn.textContent = '▶ Abspielen';
        playBtn.addEventListener('click', () => playSeq(userPat, true));
        actions.append(playBtn, fb);
      }

      body.appendChild(actions);
      box.appendChild(body);
      return box;
    }
  };
})();
