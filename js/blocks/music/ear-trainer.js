(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});

  const INTERVALS = [
    { id: 'kl2', label: 'Kleine Sekunde', semis: [0, 1] },
    { id: 'gr2', label: 'Große Sekunde', semis: [0, 2] },
    { id: 'kl3', label: 'Kleine Terz', semis: [0, 3] },
    { id: 'gr3', label: 'Große Terz', semis: [0, 4] },
    { id: 'r4', label: 'Reine Quarte', semis: [0, 5] },
    { id: 'r5', label: 'Reine Quinte', semis: [0, 7] },
    { id: 'r8', label: 'Reine Oktave', semis: [0, 12] }
  ];

  const CHORDS = [
    { id: 'dur', label: 'Dur-Dreiklang', semis: [0, 4, 7] },
    { id: 'moll', label: 'Moll-Dreiklang', semis: [0, 3, 7] },
    { id: 'dim', label: 'Verminderter Dreiklang', semis: [0, 3, 6] },
    { id: 'aug', label: 'Übermäßiger Dreiklang', semis: [0, 4, 8] }
  ];

  let audioCtx = null;
  function playSemitones(semis, harmonic, baseFreq = 261.63) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      semis.forEach((s, idx) => {
        const freq = baseFreq * Math.pow(2, s / 12);
        const start = harmonic ? now : now + idx * 0.42;
        const dur = harmonic ? 1.1 : 0.45;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.03);
      });
    } catch (_) { /* ignore audio errors */ }
  }

  registry.music_ear_trainer = {
    label: 'Musik: Gehörbildung (Intervalle & Akkorde)',
    isExercise: true,
    defaultBlock: () => ({
      type: 'music_ear_trainer',
      title: 'Gehörbildung: Intervalle hören',
      mode: 'intervals',
      targetId: 'r5'
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const mWrap = document.createElement('div');
      mWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Aufgaben-Typ';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="intervals">Intervalle heraushören</option>' +
        '<option value="chords">Dreiklänge (Dur / Moll / Verm. / Überm.) heraushören</option>';
      sel.value = block.mode || 'intervals';
      sel.addEventListener('change', () => {
        block.mode = sel.value;
        block.targetId = sel.value === 'chords' ? 'dur' : 'r5';
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      mWrap.append(lbl, sel);
      card.appendChild(mWrap);

      const list = (block.mode || 'intervals') === 'chords' ? CHORDS : INTERVALS;
      const tWrap = document.createElement('div');
      tWrap.className = 'form-field';
      const tl = document.createElement('label');
      tl.textContent = 'Ziel-Klang (Lösung)';
      const ts = document.createElement('select');
      list.forEach((item) => {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = item.label;
        ts.appendChild(opt);
      });
      ts.value = block.targetId || list[0].id;
      ts.addEventListener('change', () => { block.targetId = ts.value; helpers.scheduleAutoSave(); });
      tWrap.append(tl, ts);
      card.appendChild(tWrap);
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Gehörbildung';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = 'Gehörbildung';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const mode = block.mode || 'intervals';
      const list = mode === 'chords' ? CHORDS : INTERVALS;
      let currentTarget = list.find((x) => x.id === block.targetId) || list[0];
      let baseFreq = 261.63;

      const prompt = document.createElement('p');
      prompt.className = 'ix-prompt';
      prompt.textContent = mode === 'chords'
        ? 'Höre dir den Dreiklang an und bestimme das Tongeschlecht.'
        : 'Höre dir das Intervall an und wähle den richtigen Namen.';
      body.appendChild(prompt);

      const playRow = document.createElement('div');
      playRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.9rem;';
      const playMel = document.createElement('button');
      playMel.type = 'button';
      playMel.className = 'btn-secondary';
      playMel.textContent = '▶ Nacheinander abspielen';
      playMel.addEventListener('click', () => playSemitones(currentTarget.semis, false, baseFreq));

      const playHarm = document.createElement('button');
      playHarm.type = 'button';
      playHarm.className = 'inserter-btn';
      playHarm.textContent = '▶ Zusammen abspielen';
      playHarm.addEventListener('click', () => playSemitones(currentTarget.semis, true, baseFreq));

      const randBtn = document.createElement('button');
      randBtn.type = 'button';
      randBtn.className = 'inserter-btn';
      randBtn.textContent = '↻ Neues Zufallsbeispiel';

      playRow.append(playMel, playHarm, randBtn);
      body.appendChild(playRow);

      const optGrid = document.createElement('div');
      optGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:0.45rem;margin-bottom:0.85rem;';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      list.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'inserter-btn';
        btn.style.cssText = 'padding:0.5rem 0.65rem;text-align:left;';
        btn.textContent = item.label;
        btn.addEventListener('click', () => {
          const ok = item.id === currentTarget.id;
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = ok
            ? `Richtig gehört! Es war: ${currentTarget.label}.` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `Nicht ganz – höre noch einmal genau hin und vergleiche!`;
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        });
        optGrid.appendChild(btn);
      });

      randBtn.addEventListener('click', () => {
        currentTarget = list[Math.floor(Math.random() * list.length)];
        baseFreq = 220 + Math.floor(Math.random() * 140);
        fb.textContent = 'Neuer Klang geladen – klicke auf Abspielen!';
        fb.className = 'ix-feedback';
        playSemitones(currentTarget.semis, mode === 'chords', baseFreq);
      });

      body.append(optGrid, fb);
      box.appendChild(body);
      return box;
    }
  };
})();
