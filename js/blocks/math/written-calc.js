(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});

  const PRESETS = [
    { label: 'Addition (348 + 275)', op: 'add', num1: 348, num2: 275 },
    { label: 'Subtraktion (824 − 357)', op: 'sub', num1: 824, num2: 357 },
    { label: 'Multiplikation (246 · 4)', op: 'mul', num1: 246, num2: 4 }
  ];

  registry.math_written_calc = {
    label: 'Mathematik: Schriftliches Rechnen',
    isExercise: true,
    defaultBlock: () => ({
      type: 'math_written_calc',
      title: 'Schriftliche Addition',
      op: 'add',
      num1: 348,
      num2: 275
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
          block.op = p.op;
          block.num1 = p.num1;
          block.num2 = p.num2;
          block.title = p.op === 'add' ? 'Schriftliche Addition' : (p.op === 'sub' ? 'Schriftliche Subtraktion' : 'Schriftliche Multiplikation');
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        });
        presetRow.appendChild(btn);
      });
      card.appendChild(presetRow);

      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));

      const dWrap = document.createElement('div');
      dWrap.className = 'form-field';
      const dLbl = document.createElement('label');
      dLbl.textContent = 'Darstellung';
      const dSel = document.createElement('select');
      dSel.innerHTML =
        '<option value="exercise">Interaktive Aufgabe (Schüler rechnet selbst)</option>' +
        '<option value="example">Beispiel im Text (fertig gelöst inkl. Übertrag)</option>';
      dSel.value = block.displayMode || 'exercise';
      dSel.addEventListener('change', () => { block.displayMode = dSel.value; helpers.scheduleAutoSave(); });
      dWrap.append(dLbl, dSel);
      card.appendChild(dWrap);

      const oWrap = document.createElement('div');
      oWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Rechenart';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="add">Schriftliche Addition (+)</option>' +
        '<option value="sub">Schriftliche Subtraktion (−)</option>' +
        '<option value="mul">Schriftliche Multiplikation (·)</option>';
      sel.value = block.op || 'add';
      sel.addEventListener('change', () => { block.op = sel.value; helpers.scheduleAutoSave(); });
      oWrap.append(lbl, sel);
      card.appendChild(oWrap);

      const row = document.createElement('div');
      row.className = 'pair-editor-row';
      row.style.gridTemplateColumns = '1fr 1fr';
      row.append(
        helpers.createInputField('Erste Zahl (oben)', String(block.num1 ?? 348), (v) => (block.num1 = Math.max(0, parseInt(v, 10) || 0))),
        helpers.createInputField('Zweite Zahl (unten / Faktor)', String(block.num2 ?? 275), (v) => (block.num2 = Math.max(0, parseInt(v, 10) || 0)))
      );
      card.appendChild(row);
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Schriftliches Rechnen';
      const isExample = (block.displayMode || 'exercise') === 'example';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = isExample ? 'Rechenbeispiel' : 'Kästchenrechnen';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const op = block.op || 'add';
      let n1 = Math.max(0, parseInt(block.num1, 10) || 0);
      let n2 = Math.max(0, parseInt(block.num2, 10) || 0);
      if (op === 'sub' && n2 > n1) {
        const tmp = n1; n1 = n2; n2 = tmp;
      }

      const expected = op === 'add' ? n1 + n2 : (op === 'sub' ? n1 - n2 : n1 * n2);
      const s1 = String(n1);
      const s2 = String(n2);
      const sExp = String(expected);
      const opSym = op === 'add' ? '+' : (op === 'sub' ? '−' : '·');

      if (!isExample) {
        const prompt = document.createElement('p');
        prompt.className = 'ix-prompt';
        prompt.textContent = op === 'mul'
          ? `Berechne ${n1} · ${n2} schriftlich und trage jede Ziffer des Ergebnisses in das Kästchenraster ein.`
          : `Rechne schriftlich (${n1} ${opSym} ${n2}). Du kannst die kleinen Kästchen über dem Strich für deine Überträge nutzen.`;
        body.appendChild(prompt);
      }

      const cols = Math.max(s1.length, s2.length, sExp.length) + 1; // +1 for operator column
      const padDigits = (str) => str.padStart(cols, ' ').split('');

      const gridWrap = document.createElement('div');
      gridWrap.style.cssText = 'display:table;margin:0 auto 0.9rem;padding:1.15rem 1.45rem;background:#F8FAFC;border:1px solid #DCE3EC;border-radius:14px;';

      const rowGridStyle = `display:grid;grid-template-columns:repeat(${cols}, 44px);gap:6px;align-items:center;justify-items:center;`;
      const cellStyle = 'width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:1.18rem;font-weight:700;color:#0F172A;border:1px solid #E2E8F0;background:#FFFFFF;box-sizing:border-box;';

      // Place value headers (T H Z E)
      const places = ['', 'M', 'HT', 'ZT', 'T', 'H', 'Z', 'E'];
      const placeRow = document.createElement('div');
      placeRow.style.cssText = rowGridStyle + 'margin-bottom:6px;';
      for (let c = 0; c < cols; c++) {
        const p = document.createElement('span');
        const idxFromRight = cols - 1 - c;
        const label = c === 0 ? '' : (places[places.length - 1 - idxFromRight] || '');
        p.style.cssText = 'font-size:0.72rem;font-weight:700;color:#64748B;letter-spacing:0.04em;';
        p.textContent = label;
        placeRow.appendChild(p);
      }
      gridWrap.appendChild(placeRow);

      // Row 1 (first number)
      const r1 = document.createElement('div');
      r1.style.cssText = rowGridStyle + 'margin-bottom:6px;';
      padDigits(s1).forEach((ch) => {
        const cell = document.createElement('span');
        cell.style.cssText = cellStyle + (ch === ' ' ? 'background:transparent;border-color:transparent;' : 'border-radius:8px;');
        cell.textContent = ch.trim();
        r1.appendChild(cell);
      });
      gridWrap.appendChild(r1);

      // Row 2 (operator + second number)
      const r2 = document.createElement('div');
      r2.style.cssText = rowGridStyle + 'margin-bottom:8px;';
      const d2 = padDigits(s2);
      d2[0] = opSym;
      d2.forEach((ch, idx) => {
        const cell = document.createElement('span');
        const isOp = idx === 0;
        cell.style.cssText = cellStyle + (ch === ' ' ? 'background:transparent;border-color:transparent;' : 'border-radius:8px;') + (isOp ? 'color:#1D4ED8;background:#EFF6FF;border-color:#BFDBFE;' : '');
        cell.textContent = ch.trim();
        r2.appendChild(cell);
      });
      gridWrap.appendChild(r2);

      // Carry row (for add / sub; auto-computed in example mode)
      if (op === 'add' || op === 'sub') {
        const carries = new Array(cols).fill('');
        if (isExample) {
          let carry = 0;
          const aDigs = padDigits(s1);
          const bDigs = padDigits(s2);
          for (let c = cols - 1; c >= 1; c--) {
            const da = parseInt(aDigs[c], 10) || 0;
            const db = parseInt(bDigs[c], 10) || 0;
            if (op === 'add') {
              const sum = da + db + carry;
              carry = Math.floor(sum / 10);
            } else {
              const diff = da - db - carry;
              carry = diff < 0 ? 1 : 0;
            }
            if (carry > 0 && c - 1 >= 1) carries[c - 1] = String(carry);
          }
        }
        const rCarry = document.createElement('div');
        rCarry.style.cssText = rowGridStyle + 'margin-bottom:8px;';
        for (let c = 0; c < cols; c++) {
          if (c === 0 || c === cols - 1) {
            const sp = document.createElement('span');
            rCarry.appendChild(sp);
          } else if (isExample) {
            const sp = document.createElement('span');
            sp.style.cssText = 'width:44px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:0.8rem;font-weight:700;color:#1D4ED8;';
            sp.textContent = carries[c];
            rCarry.appendChild(sp);
          } else {
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.maxLength = 1;
            inp.setAttribute('aria-label', 'Übertrag');
            inp.placeholder = '·';
            inp.style.cssText = 'width:38px;min-width:38px;height:24px;text-align:center;font-family:var(--font-mono);font-size:0.8rem;font-weight:700;color:#1D4ED8;background:#EFF6FF;border:1px dashed #93C5FD;border-radius:6px;padding:0;box-sizing:border-box;';
            rCarry.appendChild(inp);
          }
        }
        gridWrap.appendChild(rCarry);
      }

      // Horizontal calculation line
      const bar = document.createElement('div');
      bar.style.cssText = 'height:2.5px;background:#0F172A;border-radius:2px;margin-bottom:10px;';
      gridWrap.appendChild(bar);

      // Result row (static solved cells in example mode, exact 44x44 inputs in exercise mode)
      const rRes = document.createElement('div');
      rRes.style.cssText = rowGridStyle;
      const expPadded = padDigits(sExp);
      const resInputs = [];

      expPadded.forEach((expCh, idx) => {
        if (idx === 0 && expCh === ' ') {
          const sp = document.createElement('span');
          rRes.appendChild(sp);
          return;
        }
        if (isExample) {
          const cell = document.createElement('span');
          cell.style.cssText = cellStyle + 'border-radius:8px;background:#EFF6FF;border-color:#93C5FD;color:#1E40AF;';
          cell.textContent = expCh.trim();
          rRes.appendChild(cell);
          return;
        }
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.inputMode = 'numeric';
        inp.maxLength = 1;
        inp.className = 'ix-blank-input';
        inp.style.cssText = 'width:44px;min-width:44px;max-width:44px;height:44px;text-align:center;font-family:var(--font-mono);font-size:1.18rem;font-weight:700;padding:0;box-sizing:border-box;';
        inp.dataset.expected = expCh.trim();
        resInputs.push(inp);
        rRes.appendChild(inp);
      });

      // Auto-advance from right to left (natural written calculation direction!)
      resInputs.forEach((inp, i) => {
        inp.addEventListener('input', () => {
          inp.value = inp.value.replace(/[^0-9]/g, '').slice(0, 1);
          if (inp.value && i > 0) {
            resInputs[i - 1].focus();
          }
        });
      });

      gridWrap.appendChild(rRes);
      body.appendChild(gridWrap);

      if (!isExample) {
        const actions = document.createElement('div');
        actions.className = 'ix-actions';
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-primary';
        checkBtn.textContent = 'Überprüfen';
        const fb = document.createElement('span');
        fb.className = 'ix-feedback';

        checkBtn.addEventListener('click', () => {
          let allOk = true;
          resInputs.forEach((inp) => {
            const val = inp.value.trim();
            const exp = inp.dataset.expected;
            const ok = val === exp;
            if (!ok) allOk = false;
            inp.classList.toggle('is-correct', ok);
            inp.classList.toggle('is-wrong', !ok);
          });
          const res = allOk && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = allOk
            ? `Perfekt gerechnet! (${n1} ${opSym} ${n2} = ${expected})` + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : 'Mindestens eine Ziffer stimmt noch nicht – prüfe die rot markierten Kästchen (Übertrag beachten!).';
          fb.className = `ix-feedback ${allOk ? 'is-ok' : 'is-err'}`;
        });

        actions.append(checkBtn, fb);
        body.appendChild(actions);
      }
      box.appendChild(body);
      return box;
    }
  };
})();
