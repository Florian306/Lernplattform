(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});

  const PRESETS = [
    { label: 'Sportverein (100 Pers.)', rowA: 'Verein', rowNotA: 'Kein Verein', colB: 'Fahrrad', colNotB: 'Kein Fahrrad', ab: 32, aNotB: 18, notAB: 28, notANotB: 22 },
    { label: 'Medizintest (200 Pers.)', rowA: 'Krank', rowNotA: 'Gesund', colB: 'Test +', colNotB: 'Test −', ab: 18, aNotB: 2, notAB: 12, notANotB: 168 },
    { label: 'Schulklasse (30 Schüler)', rowA: 'Mädchen', rowNotA: 'Jungen', colB: 'Mathe-AG', colNotB: 'Keine AG', ab: 9, aNotB: 7, notAB: 6, notANotB: 8 }
  ];

  registry.math_fourfield = {
    label: 'Mathematik: Vierfeldertafel',
    isExercise: true,
    defaultBlock: () => ({
      type: 'math_fourfield',
      title: 'Vierfeldertafel vervollständigen',
      displayMode: 'exercise',
      rowA: 'Verein',
      rowNotA: 'Kein Verein',
      colB: 'Fahrrad',
      colNotB: 'Kein Fahrrad',
      ab: 32,
      aNotB: 18,
      notAB: 28,
      notANotB: 22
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
          Object.assign(block, p);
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
        '<option value="exercise">Interaktive Aufgabe (5 fehlende Felder ergänzen)</option>' +
        '<option value="example">Beispiel im Text (komplett ausgefüllt)</option>';
      dSel.value = block.displayMode || 'exercise';
      dSel.addEventListener('change', () => { block.displayMode = dSel.value; helpers.scheduleAutoSave(); });
      dWrap.append(dLbl, dSel);
      card.appendChild(dWrap);

      const lblRow = document.createElement('div');
      lblRow.className = 'pair-editor-row';
      lblRow.style.gridTemplateColumns = 'repeat(4, 1fr)';
      lblRow.append(
        helpers.createInputField('Zeile A', block.rowA || 'A', (v) => (block.rowA = v)),
        helpers.createInputField('Zeile Ā', block.rowNotA || 'Ā', (v) => (block.rowNotA = v)),
        helpers.createInputField('Spalte B', block.colB || 'B', (v) => (block.colB = v)),
        helpers.createInputField('Spalte B̄', block.colNotB || 'B̄', (v) => (block.colNotB = v))
      );
      card.appendChild(lblRow);

      const valRow = document.createElement('div');
      valRow.className = 'pair-editor-row';
      valRow.style.gridTemplateColumns = 'repeat(4, 1fr)';
      valRow.append(
        helpers.createInputField('A ∩ B', String(block.ab ?? 32), (v) => (block.ab = parseInt(v, 10) || 0)),
        helpers.createInputField('A ∩ B̄', String(block.aNotB ?? 18), (v) => (block.aNotB = parseInt(v, 10) || 0)),
        helpers.createInputField('Ā ∩ B', String(block.notAB ?? 28), (v) => (block.notAB = parseInt(v, 10) || 0)),
        helpers.createInputField('Ā ∩ B̄', String(block.notANotB ?? 22), (v) => (block.notANotB = parseInt(v, 10) || 0))
      );
      card.appendChild(valRow);
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'interactive-box';

      const isExample = (block.displayMode || 'exercise') === 'example';
      const head = document.createElement('div');
      head.className = 'interactive-box-head';
      const t = document.createElement('span');
      t.textContent = block.title || 'Vierfeldertafel';
      const b = document.createElement('span');
      b.className = 'interactive-tag';
      b.textContent = isExample ? 'Beispiel' : 'Stochastik';
      head.append(t, b);
      box.appendChild(head);

      const body = document.createElement('div');
      body.className = 'interactive-box-body';

      const ab = Number(block.ab ?? 32);
      const aNotB = Number(block.aNotB ?? 18);
      const notAB = Number(block.notAB ?? 28);
      const notANotB = Number(block.notANotB ?? 22);
      const sumA = ab + aNotB;
      const sumNotA = notAB + notANotB;
      const sumB = ab + notAB;
      const sumNotB = aNotB + notANotB;
      const total = sumA + sumNotA;

      if (!isExample) {
        const prompt = document.createElement('p');
        prompt.className = 'ix-prompt';
        prompt.textContent = 'Ergänze die fehlenden Werte in der Vierfeldertafel, sodass alle Zeilen- und Spaltensummen stimmen.';
        body.appendChild(prompt);
      }

      // Given 4 values: ab, sumA, sumB, total -> uniquely determines all other 5 cells
      const matrix = [
        [
          { val: ab, given: true },
          { val: aNotB, given: false },
          { val: sumA, given: true, isSum: true }
        ],
        [
          { val: notAB, given: false },
          { val: notANotB, given: false },
          { val: sumNotA, given: false, isSum: true }
        ],
        [
          { val: sumB, given: true, isSum: true },
          { val: sumNotB, given: false, isSum: true },
          { val: total, given: true, isSum: true }
        ]
      ];

      const rowLabels = [block.rowA || 'A', block.rowNotA || 'Ā', 'Gesamt'];
      const colLabels = ['', block.colB || 'B', block.colNotB || 'B̄', 'Gesamt'];

      const tblWrap = document.createElement('div');
      tblWrap.className = 'lesson-table-wrap';
      tblWrap.style.margin = '0 0 0.85rem';
      const tbl = document.createElement('table');
      tbl.className = 'lesson-table';
      tbl.style.width = '100%';

      const thead = document.createElement('thead');
      const trH = document.createElement('tr');
      colLabels.forEach((c) => {
        const th = document.createElement('th');
        th.style.textAlign = 'center';
        th.textContent = c;
        trH.appendChild(th);
      });
      thead.appendChild(trH);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      const inputs = [];

      matrix.forEach((row, rIdx) => {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.style.textAlign = 'left';
        th.textContent = rowLabels[rIdx];
        tr.appendChild(th);

        row.forEach((cell) => {
          const td = document.createElement('td');
          td.style.textAlign = 'center';
          if (cell.isSum) td.style.fontWeight = '700';
          if (isExample || cell.given) {
            td.textContent = String(cell.val);
            if (cell.isSum) td.style.background = '#F8FAFC';
          } else {
            const inp = document.createElement('input');
            inp.type = 'number';
            inp.className = 'ix-blank-input';
            inp.style.cssText = 'width:76px;min-width:76px;text-align:center;';
            inp.dataset.expected = String(cell.val);
            inputs.push(inp);
            td.appendChild(inp);
          }
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });

      tbl.appendChild(tbody);
      tblWrap.appendChild(tbl);
      body.appendChild(tblWrap);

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
          let hits = 0;
          inputs.forEach((inp) => {
            const ok = inp.value.trim() !== '' && Number(inp.value) === Number(inp.dataset.expected);
            if (ok) hits++;
            inp.classList.toggle('is-correct', ok);
            inp.classList.toggle('is-wrong', !ok);
          });
          const allOk = hits === inputs.length;
          const res = allOk && ctx ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
          fb.textContent = allOk
            ? 'Alle Felder perfekt ergänzt!' + (res.delta > 0 ? ` (+${res.delta} Pkt.)` : '')
            : `${hits} von ${inputs.length} Feldern richtig – prüfe die rot markierten Summen.`;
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
