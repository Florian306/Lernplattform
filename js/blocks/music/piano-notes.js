(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const NOTES = [
    { id: 'C4', label: 'C', freq: 261.63, black: false, staffY: 96, ledger: true },
    { id: 'C#4', label: 'C♯', freq: 277.18, black: true, staffY: 96, acc: '♯' },
    { id: 'D4', label: 'D', freq: 293.66, black: false, staffY: 90 },
    { id: 'D#4', label: 'D♯', freq: 311.13, black: true, staffY: 90, acc: '♯' },
    { id: 'E4', label: 'E', freq: 329.63, black: false, staffY: 84 },
    { id: 'F4', label: 'F', freq: 349.23, black: false, staffY: 78 },
    { id: 'F#4', label: 'F♯', freq: 369.99, black: true, staffY: 78, acc: '♯' },
    { id: 'G4', label: 'G', freq: 392.00, black: false, staffY: 72 },
    { id: 'G#4', label: 'G♯', freq: 415.30, black: true, staffY: 72, acc: '♯' },
    { id: 'A4', label: 'A', freq: 440.00, black: false, staffY: 66 },
    { id: 'A#4', label: 'B', freq: 466.16, black: true, staffY: 66, acc: '♯' },
    { id: 'H4', label: 'H', freq: 493.88, black: false, staffY: 60 },
    { id: 'C5', label: 'c\'', freq: 523.25, black: false, staffY: 54 }
  ];

  const CHORDS = {
    'C-Dur': ['C4', 'E4', 'G4'],
    'd-Moll': ['D4', 'F4', 'A4'],
    'e-Moll': ['E4', 'G4', 'H4'],
    'F-Dur': ['F4', 'A4', 'C5'],
    'G-Dur': ['G4', 'H4', 'D4'],
    'a-Moll': ['A4', 'C5', 'E4']
  };

  // Shared crystal-clear piano synth (per-harmonic decay + dynamics compressor)
  let audioCtx = null;
  let compressor = null;
  function playPianoNote(freq, startOffset = 0, dur = 1.3, vol = 0.28) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) {
        audioCtx = new AC();
        compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
        compressor.knee.setValueAtTime(18, audioCtx.currentTime);
        compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
        compressor.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + startOffset;

      const harmonics = [
        { mult: 1, gain: 1.0, decay: dur },
        { mult: 2, gain: 0.45, decay: dur * 0.72 },
        { mult: 3, gain: 0.22, decay: dur * 0.5 },
        { mult: 4, gain: 0.10, decay: dur * 0.34 },
        { mult: 5, gain: 0.04, decay: dur * 0.22 }
      ];

      harmonics.forEach((h) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * h.mult, t0);

        const peak = vol * h.gain * 0.65;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.08, h.decay));

        osc.connect(g);
        g.connect(compressor);
        osc.start(t0);
        osc.stop(t0 + Math.max(0.1, h.decay) + 0.03);
      });
    } catch (_) { /* ignore audio errors */ }
  }
  window.KompendiumMusicAudio = { playPianoNote };

  function playTone(freq, dur = 1.0) {
    playPianoNote(freq, 0, dur, 0.24);
  }

  function elSvg(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

  function buildStaffSvg(activeNoteIds) {
    const svg = elSvg('svg', { viewBox: '0 0 360 116', class: 'geo-svg-canvas' });
    svg.style.background = '#FFFFFF';
    svg.style.maxHeight = '126px';

    // 5 staff lines (E4=84, G4=72, H4=60, D5=48, F5=36)
    [36, 48, 60, 72, 84].forEach((y) => {
      svg.appendChild(elSvg('line', { x1: 24, y1: y, x2: 336, y2: y, stroke: '#333333', 'stroke-width': 1.2 }));
    });

    // Treble clef symbol
    const clef = elSvg('text', { x: 34, y: 80, 'font-size': 56, fill: '#1E1E1E', 'font-family': 'serif' });
    clef.textContent = '𝄞';
    svg.appendChild(clef);

    const ids = Array.isArray(activeNoteIds) ? activeNoteIds : [];
    ids.forEach((id, idx) => {
      const note = NOTES.find((n) => n.id === id);
      if (!note) return;
      const cx = ids.length === 1 ? 185 : 145 + idx * 44;
      if (note.ledger) {
        svg.appendChild(elSvg('line', { x1: cx - 13, y1: note.staffY, x2: cx + 13, y2: note.staffY, stroke: '#1E1E1E', 'stroke-width': 1.4 }));
      }
      if (note.acc) {
        const acc = elSvg('text', { x: cx - 18, y: note.staffY + 4, 'font-size': 15, 'font-weight': 700, fill: '#2D4A3E' });
        acc.textContent = note.acc;
        svg.appendChild(acc);
      }
      svg.appendChild(elSvg('ellipse', {
        cx,
        cy: note.staffY,
        rx: 7.5,
        ry: 5.5,
        transform: `rotate(-18 ${cx} ${note.staffY})`,
        fill: '#2D4A3E'
      }));
      svg.appendChild(elSvg('line', {
        x1: cx + 7,
        y1: note.staffY,
        x2: cx + 7,
        y2: note.staffY - 32,
        stroke: '#2D4A3E',
        'stroke-width': 1.6
      }));
    });

    return svg;
  }

  registry.music_piano = {
    label: 'Musik: Notenlesen & Klavier',
    isExercise: true,
    defaultBlock: () => ({
      type: 'music_piano',
      title: 'Notenlesen am Klavier',
      mode: 'read_note',
      targetNote: 'G4',
      targetChord: 'C-Dur'
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const mWrap = document.createElement('div');
      mWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Aufgaben-Modus';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="read_note">Note im Notensystem lesen & Taste drücken</option>' +
        '<option value="chord">Dreiklang (3 Tasten) auf dem Klavier bauen</option>' +
        '<option value="free">Freies Spielen (zeigt Note live im Notensystem)</option>';
      sel.value = block.mode || 'read_note';
      sel.addEventListener('change', () => {
        block.mode = sel.value;
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      mWrap.append(lbl, sel);
      card.appendChild(mWrap);

      if ((block.mode || 'read_note') === 'read_note') {
        const nWrap = document.createElement('div');
        nWrap.className = 'form-field';
        const nl = document.createElement('label');
        nl.textContent = 'Gesuchte Note';
        const ns = document.createElement('select');
        NOTES.filter((n) => !n.black).forEach((n) => {
          const opt = document.createElement('option');
          opt.value = n.id;
          opt.textContent = `${n.label} (${n.id})`;
          ns.appendChild(opt);
        });
        ns.value = block.targetNote || 'G4';
        ns.addEventListener('change', () => { block.targetNote = ns.value; helpers.scheduleAutoSave(); });
        nWrap.append(nl, ns);
        card.appendChild(nWrap);
      } else if (block.mode === 'chord') {
        const cWrap = document.createElement('div');
        cWrap.className = 'form-field';
        const cl = document.createElement('label');
        cl.textContent = 'Gesuchter Dreiklang';
        const cs = document.createElement('select');
        Object.keys(CHORDS).forEach((k) => {
          const opt = document.createElement('option');
          opt.value = k;
          opt.textContent = `${k} (${CHORDS[k].join(' – ')})`;
          cs.appendChild(opt);
        });
        cs.value = block.targetChord || 'C-Dur';
        cs.addEventListener('change', () => { block.targetChord = cs.value; helpers.scheduleAutoSave(); });
        cWrap.append(cl, cs);
        card.appendChild(cWrap);
      }
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Notenlesen am Klavier';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = 'Klavier & Noten';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const mode = block.mode || 'read_note';
      const targetNote = block.targetNote || 'G4';
      const targetChord = block.targetChord || 'C-Dur';

      const prompt = document.createElement('p');
      prompt.className = 'ix-prompt';
      if (mode === 'read_note') prompt.textContent = 'Lies die Note im Notensystem und drücke die passende Klaviertaste.';
      else if (mode === 'chord') prompt.textContent = `Wähle die 3 Töne für den Dreiklang „${targetChord}“ auf der Klaviatur aus und prüfe.`;
      else prompt.textContent = 'Spiele frei auf der Klaviatur – die gespielte Note erscheint live im Notensystem.';
      body.appendChild(prompt);

      const staffWrap = document.createElement('div');
      staffWrap.style.marginBottom = '0.85rem';
      const renderStaff = (ids) => {
        staffWrap.innerHTML = '';
        staffWrap.appendChild(buildStaffSvg(ids));
      };
      renderStaff(mode === 'read_note' ? [targetNote] : []);
      body.appendChild(staffWrap);

      // Piano keyboard (8 white keys + 5 black keys)
      const kbWrap = document.createElement('div');
      kbWrap.style.cssText = 'position:relative;display:flex;width:100%;max-width:440px;height:132px;margin:0 auto 0.9rem;user-select:none;';

      const whiteNotes = NOTES.filter((n) => !n.black);
      const selected = new Set();
      const keyButtons = new Map();
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      const updateKeyStyles = () => {
        keyButtons.forEach((btn, id) => {
          const isBlack = NOTES.find((n) => n.id === id)?.black;
          const isSel = selected.has(id);
          if (isBlack) {
            btn.style.background = isSel ? '#2D4A3E' : '#1E1E1E';
          } else {
            btn.style.background = isSel ? '#DCE7E1' : '#FFFFFF';
          }
        });
      };

      const onKeyPress = (note) => {
        playTone(note.freq);
        if (mode === 'free') {
          selected.clear();
          selected.add(note.id);
          renderStaff([note.id]);
          fb.textContent = `Gespielt: ${note.label} (${Math.round(note.freq)} Hz)`;
          fb.className = 'ix-feedback';
        } else if (mode === 'read_note') {
          selected.clear();
          selected.add(note.id);
          const ok = note.id === targetNote;
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = ok
            ? `Richtig! Das ist das ${note.label}.` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `Das war ${note.label} – versuche es nochmal!`;
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        } else if (mode === 'chord') {
          if (selected.has(note.id)) selected.delete(note.id);
          else if (selected.size < 3) selected.add(note.id);
          renderStaff(Array.from(selected));
        }
        updateKeyStyles();
      };

      whiteNotes.forEach((note) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = 'flex:1;height:100%;background:#FFFFFF;border:1px solid #C8C8C8;border-radius:0 0 5px 5px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px;font-size:0.75rem;font-weight:600;color:#444444;cursor:pointer;';
        btn.textContent = mode === 'read_note' ? '' : note.label;
        btn.addEventListener('click', () => onKeyPress(note));
        keyButtons.set(note.id, btn);
        kbWrap.appendChild(btn);
      });

      // Overlay black keys at accurate positions
      const blackPositions = { 'C#4': 0.68, 'D#4': 1.68, 'F#4': 3.68, 'G#4': 4.68, 'A#4': 5.68 };
      NOTES.filter((n) => n.black).forEach((note) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const leftPct = (blackPositions[note.id] / whiteNotes.length) * 100;
        btn.style.cssText = `position:absolute;top:0;left:${leftPct}%;width:8.5%;height:60%;background:#1E1E1E;border:1px solid #000;border-radius:0 0 4px 4px;z-index:2;cursor:pointer;`;
        btn.addEventListener('click', (e) => { e.stopPropagation(); onKeyPress(note); });
        keyButtons.set(note.id, btn);
        kbWrap.appendChild(btn);
      });

      body.appendChild(kbWrap);

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      if (mode === 'chord') {
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-secondary';
        checkBtn.textContent = 'Dreiklang prüfen';
        checkBtn.addEventListener('click', () => {
          const exp = CHORDS[targetChord] || CHORDS['C-Dur'];
          const ok = exp.length === selected.size && exp.every((id) => selected.has(id));
          if (ok) exp.forEach((id, i) => setTimeout(() => playTone(NOTES.find((n) => n.id === id).freq, 0.8), i * 60));
          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = ok
            ? `Perfekt! ${targetChord} klingt sauber!` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `Noch nicht ganz – ${targetChord} besteht aus 3 bestimmten Tönen.`;
          fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        });
        actions.appendChild(checkBtn);
      }
      actions.appendChild(fb);
      body.appendChild(actions);
      box.appendChild(body);
      return box;
    }
  };
})();
