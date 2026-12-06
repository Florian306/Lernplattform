(() => {
  'use strict';

  const registry = (window.KompendiumBlocks = window.KompendiumBlocks || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function elSvg(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, String(v)));
    return node;
  }

  function parsePointsList(raw) {
    const out = [];
    const regex = /([A-Za-z])?\s*\(\s*(-?\d+(?:[.,]\d+)?)\s*[|;,]\s*(-?\d+(?:[.,]\d+)?)\s*\)/g;
    let m;
    let idx = 0;
    while ((m = regex.exec(String(raw || ''))) !== null) {
      out.push({
        name: m[1] || String.fromCharCode(65 + idx),
        x: Number(m[2].replace(',', '.')),
        y: Number(m[3].replace(',', '.'))
      });
      idx++;
    }
    return out;
  }

  // --- 1. Coordinate System Point & Polygon Drawing (geo_coord_draw) ---

  registry.geo_coord_draw = {
    label: 'Geometrie: Punkte & Figuren zeichnen',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_coord_draw',
      title: 'Dreieck im Koordinatensystem zeichnen',
      connectPolygon: true,
      pointsText: 'A(1|1), B(5|1), C(3|4)'
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(
        helpers.createInputField('Titel der Aufgabe', block.title || '', (v) => (block.title = v), 'z. B. Dreieck zeichnen')
      );
      card.appendChild(
        helpers.createInputField(
          'Zielpunkte im Format A(x|y), B(x|y), ... (x von -6 bis 6, y von -4 bis 4)',
          block.pointsText || 'A(1|1), B(5|1), C(3|4)',
          (v) => (block.pointsText = v)
        )
      );
      const chkLabel = document.createElement('label');
      chkLabel.className = 'h5p-toggle-label';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = block.connectPolygon !== false;
      chk.addEventListener('change', (e) => {
        block.connectPolygon = e.target.checked;
        helpers.scheduleAutoSave();
      });
      chkLabel.append(chk, document.createTextNode('Gesetzte Punkte automatisch zu einer Figur verbinden'));
      card.appendChild(chkLabel);
    },
    renderPlayer(block, blockKey, ctx) {
      const targets = parsePointsList(block.pointsText || 'A(1|1), B(5|1), C(3|4)');
      const placed = [];

      const box = document.createElement('div');
      box.className = 'inline-h5p-block';

      const header = document.createElement('div');
      header.className = 'inline-h5p-header';
      const title = document.createElement('h3');
      title.className = 'inline-h5p-title';
      title.textContent = block.title || 'Punkte im Koordinatensystem zeichnen';
      const badge = document.createElement('span');
      badge.className = 'inline-h5p-badge';
      badge.textContent = 'Geometrie';
      header.append(title, badge);
      box.appendChild(header);

      const body = document.createElement('div');
      body.className = 'inline-h5p-body';

      const prompt = document.createElement('p');
      prompt.className = 'ix-question';
      prompt.textContent = `Klicke ins Koordinatensystem, um folgende Punkte zu zeichnen: ${targets
        .map((p) => `${p.name}(${p.x}|${p.y})`)
        .join(', ')}`;
      body.appendChild(prompt);

      const svg = elSvg('svg', { viewBox: '0 0 420 260', class: 'plotter-svg' });
      svg.style.cursor = 'crosshair';
      body.appendChild(svg);

      const cx = 210;
      const cy = 130;
      const scale = 28;
      let checked = false;
      let hoverPt = null;

      const draw = () => {
        svg.innerHTML = '';
        for (let x = -7; x <= 7; x++) {
          svg.appendChild(
            elSvg('line', {
              x1: cx + x * scale,
              y1: 0,
              x2: cx + x * scale,
              y2: 260,
              stroke: x === 0 ? '#777' : '#ECECEC',
              'stroke-width': x === 0 ? 1.5 : 1
            })
          );
          if (x !== 0) {
            const t = elSvg('text', { x: cx + x * scale, y: cy + 13, 'text-anchor': 'middle', 'font-size': 9, fill: '#666' });
            t.textContent = String(x);
            svg.appendChild(t);
          }
        }
        for (let y = -4; y <= 4; y++) {
          svg.appendChild(
            elSvg('line', {
              x1: 0,
              y1: cy - y * scale,
              x2: 420,
              y2: cy - y * scale,
              stroke: y === 0 ? '#777' : '#ECECEC',
              'stroke-width': y === 0 ? 1.5 : 1
            })
          );
          if (y !== 0) {
            const t = elSvg('text', { x: cx - 6, y: cy - y * scale + 3, 'text-anchor': 'end', 'font-size': 9, fill: '#666' });
            t.textContent = String(y);
            svg.appendChild(t);
          }
        }

        const xLbl = elSvg('text', { x: 412, y: cy - 6, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 600, fill: '#1E1E1E' });
        xLbl.textContent = 'x';
        const yLbl = elSvg('text', { x: cx + 8, y: 13, 'font-size': 11, 'font-weight': 600, fill: '#1E1E1E' });
        yLbl.textContent = 'y';
        svg.append(xLbl, yLbl);

        if (block.connectPolygon !== false && placed.length >= 2) {
          const ptsAttr = placed.map((p) => `${cx + p.x * scale},${cy - p.y * scale}`).join(' ');
          svg.appendChild(
            elSvg(placed.length >= 3 ? 'polygon' : 'polyline', {
              points: ptsAttr,
              fill: placed.length >= 3 ? 'rgba(45, 74, 62, 0.12)' : 'none',
              stroke: '#2D4A3E',
              'stroke-width': 2
            })
          );
        }

        placed.forEach((p, idx) => {
          const px = cx + p.x * scale;
          const py = cy - p.y * scale;
          const isMatch = targets.some((t) => Math.abs(t.x - p.x) < 0.01 && Math.abs(t.y - p.y) < 0.01);
          const color = checked ? (isMatch ? '#2D4A3E' : '#8C2D2D') : '#2D4A3E';

          svg.appendChild(elSvg('circle', { cx: px, cy: py, r: 5, fill: color, stroke: '#FFFFFF', 'stroke-width': 1.5 }));
          const lbl = elSvg('text', { x: px + 8, y: py - 6, 'font-size': 11, 'font-weight': 600, fill: color });
          lbl.textContent = `${targets[idx] ? targets[idx].name : `P${idx + 1}`}(${p.x}|${p.y})`;
          svg.appendChild(lbl);
        });

        // Live snapped hover crosshair preview
        if (hoverPt && placed.length < targets.length) {
          const hx = cx + hoverPt.x * scale;
          const hy = cy - hoverPt.y * scale;
          svg.appendChild(elSvg('circle', { cx: hx, cy: hy, r: 7, fill: 'rgba(45,74,62,0.15)', stroke: '#2D4A3E', 'stroke-width': 1.5, 'stroke-dasharray': '2,2' }));
          const hLbl = elSvg('text', { x: hx + 10, y: hy - 8, 'font-size': 10, 'font-weight': 600, fill: '#2D4A3E' });
          hLbl.textContent = `(${hoverPt.x}|${hoverPt.y})`;
          svg.appendChild(hLbl);
        }
      };

      svg.style.userSelect = 'none';
      svg.addEventListener('pointermove', (e) => {
        const rect = svg.getBoundingClientRect();
        const svgX = ((e.clientX - rect.left) / rect.width) * 420;
        const svgY = ((e.clientY - rect.top) / rect.height) * 260;
        const gx = Math.round((svgX - cx) / scale);
        const gy = Math.round((cy - svgY) / scale);
        if (gx >= -7 && gx <= 7 && gy >= -4 && gy <= 4) {
          if (!hoverPt || hoverPt.x !== gx || hoverPt.y !== gy) {
            hoverPt = { x: gx, y: gy };
            draw();
          }
        }
      });
      svg.addEventListener('pointerleave', () => {
        hoverPt = null;
        draw();
      });

      svg.addEventListener('click', (e) => {
        if (placed.length >= targets.length) return;
        const rect = svg.getBoundingClientRect();
        const svgX = ((e.clientX - rect.left) / rect.width) * 420;
        const svgY = ((e.clientY - rect.top) / rect.height) * 260;
        const gx = Math.round((svgX - cx) / scale);
        const gy = Math.round((cy - svgY) / scale);
        if (gx < -7 || gx > 7 || gy < -4 || gy > 4) return;
        checked = false;
        placed.push({ x: gx, y: gy });
        draw();
      });

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'btn-secondary';
      checkBtn.textContent = 'Überprüfen';
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'sidebar-toggle';
      undoBtn.textContent = 'Rückgängig';
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'sidebar-toggle';
      resetBtn.textContent = 'Leeren';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      undoBtn.addEventListener('click', () => {
        placed.pop();
        checked = false;
        fb.textContent = '';
        draw();
      });

      resetBtn.addEventListener('click', () => {
        placed.length = 0;
        checked = false;
        fb.textContent = '';
        draw();
      });

      checkBtn.addEventListener('click', () => {
        checked = true;
        draw();
        const matched = targets.filter((t) => placed.some((p) => Math.abs(t.x - p.x) < 0.01 && Math.abs(t.y - p.y) < 0.01)).length;
        const res = ctx.recordBlockScore(blockKey, matched, targets.length);
        const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
        const allOk = matched === targets.length && placed.length === targets.length;
        fb.className = `ix-feedback ${allOk ? 'is-ok' : 'is-err'}`;
        fb.textContent = allOk ? `Perfekt gezeichnet!${note}` : `${matched} von ${targets.length} Punkten stimmen.${note}`;
      });

      actions.append(checkBtn, undoBtn, resetBtn, fb);
      body.appendChild(actions);
      box.appendChild(body);
      draw();
      return box;
    }
  };

  // --- 2. Angle Construction & Protractor (geo_angle_draw) ---

  registry.geo_angle_draw = {
    label: 'Geometrie: Winkel konstruieren',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_angle_draw',
      title: 'Winkel konstruieren',
      targetDeg: 65,
      tolerance: 3
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v), 'z. B. Winkel von 65° zeichnen'));
      const row = document.createElement('div');
      row.className = 'pair-editor-row';
      row.style.gridTemplateColumns = '1fr 1fr';
      row.append(
        helpers.createInputField('Ziel-Winkel in Grad (10° bis 175°)', String(block.targetDeg ?? 65), (v) => (block.targetDeg = Number(v) || 60)),
        helpers.createInputField('Toleranz in Grad (z. B. 3)', String(block.tolerance ?? 3), (v) => (block.tolerance = Number(v) || 3))
      );
      card.appendChild(row);
    },
    renderPlayer(block, blockKey, ctx) {
      const targetDeg = Math.max(5, Math.min(175, Number(block.targetDeg ?? 65)));
      const tol = Math.max(1, Number(block.tolerance ?? 3));
      let curDeg = 30;
      let showScale = true;

      const box = document.createElement('div');
      box.className = 'inline-h5p-block';

      const header = document.createElement('div');
      header.className = 'inline-h5p-header';
      const title = document.createElement('h3');
      title.className = 'inline-h5p-title';
      title.textContent = block.title || 'Winkel konstruieren';
      const badge = document.createElement('span');
      badge.className = 'inline-h5p-badge';
      badge.textContent = 'Winkel';
      header.append(title, badge);
      box.appendChild(header);

      const body = document.createElement('div');
      body.className = 'inline-h5p-body';

      const prompt = document.createElement('p');
      prompt.className = 'ix-question';
      prompt.textContent = `Ziehe den oberen Schenkel so, dass ein Winkel von α = ${targetDeg}° entsteht:`;
      body.appendChild(prompt);

      const svg = elSvg('svg', { viewBox: '0 0 400 220', class: 'plotter-svg' });
      svg.style.touchAction = 'none';
      svg.style.userSelect = 'none';
      svg.style.webkitUserSelect = 'none';
      body.appendChild(svg);

      const vx = 200;
      const vy = 185;
      const len = 140;

      const angleKind = (d) => (d < 90 ? 'spitzer Winkel' : d === 90 ? 'rechter Winkel' : d < 180 ? 'stumpfer Winkel' : 'gestreckter Winkel');

      const draw = () => {
        svg.innerHTML = '';

        // Real Geodreieck (set square) overlay
        if (showScale) {
          // Outer triangle of the Geodreieck (base from vx-150 to vx+150, apex at vx, vy-150)
          svg.appendChild(
            elSvg('polygon', {
              points: `${vx - 150},${vy} ${vx + 150},${vy} ${vx},${vy - 150}`,
              fill: 'rgba(238, 243, 240, 0.55)',
              stroke: '#9FB3A8',
              'stroke-width': 1.25
            })
          );

          // 90° center line
          svg.appendChild(
            elSvg('line', {
              x1: vx,
              y1: vy,
              x2: vx,
              y2: vy - 148,
              stroke: '#9FB3A8',
              'stroke-width': 1,
              'stroke-dasharray': '3,3'
            })
          );

          // Ruler ticks along the bottom edge (-7 to +7)
          for (let cm = -7; cm <= 7; cm++) {
            const tx = vx + cm * 20;
            svg.appendChild(elSvg('line', { x1: tx, y1: vy, x2: tx, y2: vy - (cm === 0 ? 10 : 6), stroke: '#7A8C82', 'stroke-width': 1 }));
            if (cm !== 0 && cm % 2 === 0) {
              const t = elSvg('text', { x: tx, y: vy + 12, 'text-anchor': 'middle', 'font-size': 8, fill: '#7A8C82' });
              t.textContent = String(Math.abs(cm));
              svg.appendChild(t);
            }
          }

          // Inner semicircular protractor arc
          svg.appendChild(
            elSvg('path', {
              d: `M ${vx - 95} ${vy} A 95 95 0 0 1 ${vx + 95} ${vy}`,
              fill: 'rgba(255, 255, 255, 0.45)',
              stroke: '#9FB3A8',
              'stroke-width': 1
            })
          );

          for (let deg = 10; deg <= 170; deg += 10) {
            const rad = (deg * Math.PI) / 180;
            const r1 = deg % 30 === 0 ? 85 : 90;
            const x1 = vx + Math.cos(rad) * r1;
            const y1 = vy - Math.sin(rad) * r1;
            const x2 = vx + Math.cos(rad) * 95;
            const y2 = vy - Math.sin(rad) * 95;
            svg.appendChild(elSvg('line', { x1, y1, x2, y2, stroke: '#6E8277', 'stroke-width': deg % 30 === 0 ? 1.2 : 0.8 }));
            if (deg % 30 === 0) {
              const tx = vx + Math.cos(rad) * 74;
              const ty = vy - Math.sin(rad) * 74 + 3;
              const lbl = elSvg('text', { x: tx, y: ty, 'text-anchor': 'middle', 'font-size': 8.5, 'font-weight': 600, fill: '#2D4A3E' });
              lbl.textContent = `${deg}°`;
              svg.appendChild(lbl);
            }
          }
        }

        // Fixed base ray (0°)
        svg.appendChild(elSvg('line', { x1: vx, y1: vy, x2: vx + len, y2: vy, stroke: '#1E1E1E', 'stroke-width': 2.5 }));

        // Movable ray
        const rad = (curDeg * Math.PI) / 180;
        const rx = vx + Math.cos(rad) * len;
        const ry = vy - Math.sin(rad) * len;

        // Angle arc
        const arcR = 45;
        const ax = vx + Math.cos(rad) * arcR;
        const ay = vy - Math.sin(rad) * arcR;
        svg.appendChild(
          elSvg('path', {
            d: `M ${vx + arcR} ${vy} A ${arcR} ${arcR} 0 0 0 ${ax} ${ay}`,
            fill: 'none',
            stroke: '#2D4A3E',
            'stroke-width': 2
          })
        );

        svg.appendChild(elSvg('line', { x1: vx, y1: vy, x2: rx, y2: ry, stroke: '#2D4A3E', 'stroke-width': 2.5 }));
        svg.appendChild(elSvg('circle', { cx: vx, cy: vy, r: 4.5, fill: '#1E1E1E' }));

        const handle = elSvg('circle', { cx: rx, cy: ry, r: 8, fill: '#2D4A3E', stroke: '#FFFFFF', 'stroke-width': 2 });
        handle.style.cursor = 'grab';
        svg.appendChild(handle);
      };

      let dragging = false;
      const updateFromEvent = (e) => {
        const rect = svg.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / rect.width) * 400;
        const sy = ((e.clientY - rect.top) / rect.height) * 220;
        const ang = Math.atan2(vy - sy, sx - vx) * (180 / Math.PI);
        if (ang >= 0 && ang <= 180) {
          curDeg = Math.round(ang);
          draw();
        }
      };

      svg.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        dragging = true;
        svg.setPointerCapture(e.pointerId);
        updateFromEvent(e);
      });
      svg.addEventListener('pointermove', (e) => {
        if (dragging) updateFromEvent(e);
      });
      svg.addEventListener('pointerup', () => (dragging = false));

      const actions = document.createElement('div');
      actions.className = 'ix-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'btn-secondary';
      checkBtn.textContent = 'Winkel prüfen';
      const scaleBtn = document.createElement('button');
      scaleBtn.type = 'button';
      scaleBtn.className = 'sidebar-toggle';
      scaleBtn.textContent = 'Winkelmesser ausblenden';
      const fb = document.createElement('span');
      fb.className = 'ix-feedback';

      scaleBtn.addEventListener('click', () => {
        showScale = !showScale;
        scaleBtn.textContent = showScale ? 'Winkelmesser ausblenden' : 'Winkelmesser einblenden';
        draw();
      });

      checkBtn.addEventListener('click', () => {
        const diff = Math.abs(curDeg - targetDeg);
        const ok = diff <= tol;
        const res = ok ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
        const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
        fb.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
        fb.textContent = ok
          ? `Genau getroffen! Dein Winkel: ${curDeg}° (${angleKind(curDeg)}).${note}`
          : `Dein Winkel beträgt ${curDeg}° — gesucht sind ${targetDeg}° (±${tol}°).`;
      });

      actions.append(checkBtn, scaleBtn, fb);
      body.appendChild(actions);
      box.appendChild(body);
      draw();
      return box;
    }
  };

  // --- 3. Compass & Ruler Construction Board (geo_canvas) ---

  registry.geo_canvas = {
    label: 'Geometrie: Zirkel & Lineal Zeichenbrett',
    isExercise: true,
    defaultBlock: () => ({
      type: 'geo_canvas',
      title: 'Konstruktionsbrett (Zirkel & Lineal)',
      task: 'Konstruiere eine Strecke AB und die zugehörige Mittelsenkrechte mit dem Zirkel.',
      checkMode: 'bisector',
      targetValue: 4
    }),
    renderEditor(card, block, helpers) {
      card.appendChild(helpers.createInputField('Titel', block.title || '', (v) => (block.title = v)));
      card.appendChild(helpers.createTextareaField('Konstruktionsauftrag', block.task || '', (v) => (block.task = v)));

      const modeWrap = document.createElement('div');
      modeWrap.className = 'form-field';
      const lbl = document.createElement('label');
      lbl.textContent = 'Automatische Prüfung';
      const sel = document.createElement('select');
      sel.innerHTML =
        '<option value="bisector">Mittelsenkrechte (Strecke + 2 Zirkelkreise + Senkrechte)</option>' +
        '<option value="triangle_sss">Dreieck konstruieren (SSS: 3 Seitenlängen a, b, c in cm)</option>' +
        '<option value="angle_bisector">Winkelhalbierende (2 Schenkel + Zirkelkreise + Halbierende)</option>' +
        '<option value="thales">Thaleskreis (Durchmesser + Kreis + rechtwinkliges Dreieck)</option>' +
        '<option value="drop_perp">Lot fällen (Gerade + Zirkelkreise + 90°-Lot)</option>' +
        '<option value="segment_len">Strecke mit Ziel-Länge (in cm)</option>' +
        '<option value="circle_rad">Kreis mit Ziel-Radius r (in cm)</option>' +
        '<option value="free">Freies Zeichnen (ohne Prüfung)</option>';
      const buildDefaultTask = (mode) => {
        if (mode === 'triangle_sss') {
          return `Konstruiere ein Dreieck mit den Seitenlängen a = ${block.sideA ?? 5} cm, b = ${block.sideB ?? 4} cm und c = ${block.sideC ?? 3} cm mit Zirkel und Lineal.`;
        }
        if (mode === 'angle_bisector') {
          return 'Zeichne zwei Schenkel eines Winkels und konstruiere mit dem Zirkel die exakte Winkelhalbierende.';
        }
        if (mode === 'thales') {
          return 'Konstruiere ein rechtwinkliges Dreieck mit Hilfe des Thaleskreises (Strecke AB, Kreis über AB, Punkt C auf dem Kreisrand).';
        }
        if (mode === 'drop_perp') {
          return 'Zeichne eine Gerade und einen Punkt P darüber und fälle mit dem Zirkel das Lot (90°) von P auf die Gerade.';
        }
        if (mode === 'segment_len') {
          return `Zeichne mit dem Lineal eine Strecke AB der Länge ${block.targetValue ?? 4} cm.`;
        }
        if (mode === 'circle_rad') {
          return `Zeichne mit dem Zirkel einen Kreis mit dem Radius r = ${block.targetValue ?? 2.5} cm.`;
        }
        if (mode === 'bisector') {
          return 'Konstruiere eine Strecke AB und die zugehörige Mittelsenkrechte mit dem Zirkel.';
        }
        return 'Nutze Punkt, Lineal und Zirkel für deine Konstruktion.';
      };

      sel.value = block.checkMode || 'bisector';
      sel.addEventListener('change', (e) => {
        block.checkMode = e.target.value;
        block.task = buildDefaultTask(block.checkMode);
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      modeWrap.append(lbl, sel);
      card.appendChild(modeWrap);

      if (sel.value === 'segment_len' || sel.value === 'circle_rad') {
        card.appendChild(
          helpers.createInputField(
            sel.value === 'segment_len' ? 'Ziel-Länge in cm (z. B. 4)' : 'Ziel-Radius r in cm (z. B. 2.5)',
            String(block.targetValue ?? 4),
            (v) => {
              block.targetValue = Number(v.replace(',', '.')) || 4;
              block.task = buildDefaultTask(block.checkMode);
              const ta = card.querySelector('textarea');
              if (ta) ta.value = block.task;
            }
          )
        );
      } else if (sel.value === 'triangle_sss') {
        const updateTriTask = () => {
          block.task = buildDefaultTask('triangle_sss');
          const ta = card.querySelector('textarea');
          if (ta) ta.value = block.task;
        };
        const triRow = document.createElement('div');
        triRow.className = 'pair-editor-row';
        triRow.style.gridTemplateColumns = '1fr 1fr 1fr';
        triRow.append(
          helpers.createInputField('Seite a (cm)', String(block.sideA ?? 5), (v) => { block.sideA = Number(v.replace(',', '.')) || 5; updateTriTask(); }),
          helpers.createInputField('Seite b (cm)', String(block.sideB ?? 4), (v) => { block.sideB = Number(v.replace(',', '.')) || 4; updateTriTask(); }),
          helpers.createInputField('Seite c (cm)', String(block.sideC ?? 3), (v) => { block.sideC = Number(v.replace(',', '.')) || 3; updateTriTask(); })
        );
        card.appendChild(triRow);
      }
    },
    renderPlayer(block, blockKey, ctx) {
      const box = document.createElement('div');
      box.className = 'inline-h5p-block';

      const header = document.createElement('div');
      header.className = 'inline-h5p-header';
      const title = document.createElement('h3');
      title.className = 'inline-h5p-title';
      title.textContent = block.title || 'Konstruktionsbrett';
      const badge = document.createElement('span');
      badge.className = 'inline-h5p-badge';
      badge.textContent = 'Zirkel & Lineal';
      header.append(title, badge);
      box.appendChild(header);

      const body = document.createElement('div');
      body.className = 'inline-h5p-body';

      if (block.task) {
        const p = document.createElement('p');
        p.className = 'ix-question';
        p.textContent = block.task;
        body.appendChild(p);
      }

      let tool = 'point';
      const items = [];
      let pendingStart = null;
      let cursorPt = null;
      let pointCount = 0;

      // Compute magnetic snap targets: existing points, segment endpoints, and circle-circle intersections
      const getSnapPoints = () => {
        const pts = [];
        const circs = [];
        items.forEach((it) => {
          if (it.kind === 'point') pts.push({ x: it.x, y: it.y });
          if (it.kind === 'segment') {
            pts.push({ x: it.x1, y: it.y1 }, { x: it.x2, y: it.y2 });
          }
          if (it.kind === 'circle') {
            pts.push({ x: it.cx, y: it.cy });
            circs.push(it);
          }
        });
        for (let i = 0; i < circs.length; i++) {
          for (let j = i + 1; j < circs.length; j++) {
            const c1 = circs[i];
            const c2 = circs[j];
            const d = Math.hypot(c2.cx - c1.cx, c2.cy - c1.cy);
            if (d > 0.1 && d <= c1.r + c2.r && d >= Math.abs(c1.r - c2.r)) {
              const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
              const h = Math.sqrt(Math.max(0, c1.r * c1.r - a * a));
              const xm = c1.cx + (a * (c2.cx - c1.cx)) / d;
              const ym = c1.cy + (a * (c2.cy - c1.cy)) / d;
              const rx = (-(c2.cy - c1.cy) * h) / d;
              const ry = ((c2.cx - c1.cx) * h) / d;
              pts.push({ x: xm + rx, y: ym + ry, isIntersection: true });
              pts.push({ x: xm - rx, y: ym - ry, isIntersection: true });
            }
          }
        }
        return pts;
      };

      const snapCoords = (rawX, rawY) => {
        const snaps = getSnapPoints();
        for (const s of snaps) {
          if (Math.hypot(s.x - rawX, s.y - rawY) <= 12) {
            return { x: s.x, y: s.y, snapped: true };
          }
        }
        return { x: Math.round(rawX / 10) * 10, y: Math.round(rawY / 10) * 10, snapped: false };
      };

      const toolBar = document.createElement('div');
      toolBar.className = 'ta-pens';
      const toolBtns = [];
      [
        { id: 'point', label: '• Punkt' },
        { id: 'segment', label: '╱ Lineal (Strecke)' },
        { id: 'circle', label: '○ Zirkel (Kreis)' }
      ].forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `ta-pen-btn${t.id === tool ? ' is-active' : ''}`;
        b.textContent = t.label;
        b.addEventListener('click', () => {
          tool = t.id;
          pendingStart = null;
          toolBtns.forEach((btn) => btn.classList.remove('is-active'));
          b.classList.add('is-active');
        });
        toolBtns.push(b);
        toolBar.appendChild(b);
      });
      body.appendChild(toolBar);

      const svg = elSvg('svg', { viewBox: '0 0 560 300', class: 'plotter-svg' });
      svg.style.cursor = 'crosshair';
      svg.style.userSelect = 'none';
      svg.style.webkitUserSelect = 'none';
      body.appendChild(svg);

      const info = document.createElement('span');
      info.className = 'ix-feedback';
      info.textContent = 'Werkzeug wählen und auf die Zeichenfläche klicken.';

      const draw = () => {
        svg.innerHTML = '';
        for (let x = 20; x < 560; x += 20) {
          svg.appendChild(elSvg('line', { x1: x, y1: 0, x2: x, y2: 300, stroke: '#F1F2F1', 'stroke-width': 1 }));
        }
        for (let y = 20; y < 300; y += 20) {
          svg.appendChild(elSvg('line', { x1: 0, y1: y, x2: 560, y2: y, stroke: '#F1F2F1', 'stroke-width': 1 }));
        }

        items.forEach((it) => {
          if (it.kind === 'segment') {
            svg.appendChild(elSvg('line', { x1: it.x1, y1: it.y1, x2: it.x2, y2: it.y2, stroke: '#2D4A3E', 'stroke-width': 2 }));
            const mx = (it.x1 + it.x2) / 2;
            const my = (it.y1 + it.y2) / 2 - 6;
            const lenCm = (Math.hypot(it.x2 - it.x1, it.y2 - it.y1) / 40).toFixed(1);
            const lbl = elSvg('text', { x: mx, y: my, 'text-anchor': 'middle', 'font-size': 10, fill: '#595959' });
            lbl.textContent = `${lenCm} cm`;
            svg.appendChild(lbl);
          } else if (it.kind === 'circle') {
            svg.appendChild(
              elSvg('circle', {
                cx: it.cx,
                cy: it.cy,
                r: it.r,
                fill: 'none',
                stroke: '#2A5C82',
                'stroke-width': 1.5,
                'stroke-dasharray': '4,3'
              })
            );
            svg.appendChild(elSvg('circle', { cx: it.cx, cy: it.cy, r: 3, fill: '#2A5C82' }));
          } else if (it.kind === 'point') {
            svg.appendChild(elSvg('circle', { cx: it.x, cy: it.y, r: 4, fill: '#1E1E1E' }));
            const lbl = elSvg('text', { x: it.x + 7, y: it.y - 6, 'font-size': 11, 'font-weight': 600, fill: '#1E1E1E' });
            lbl.textContent = it.name;
            svg.appendChild(lbl);
          }
        });

        if (pendingStart) {
          svg.appendChild(elSvg('circle', { cx: pendingStart.x, cy: pendingStart.y, r: 5, fill: 'none', stroke: '#2D4A3E', 'stroke-width': 2 }));
        }

        // Live rubber-band preview for Ruler & Compass + magnetic snap ring
        if (cursorPt) {
          if (cursorPt.snapped) {
            svg.appendChild(elSvg('circle', { cx: cursorPt.x, cy: cursorPt.y, r: 7, fill: 'rgba(45,74,62,0.18)', stroke: '#2D4A3E', 'stroke-width': 1.5 }));
          }
          if (pendingStart && tool === 'segment') {
            svg.appendChild(
              elSvg('line', {
                x1: pendingStart.x,
                y1: pendingStart.y,
                x2: cursorPt.x,
                y2: cursorPt.y,
                stroke: '#2D4A3E',
                'stroke-width': 1.75,
                'stroke-dasharray': '4,3'
              })
            );
            const cm = (Math.hypot(cursorPt.x - pendingStart.x, cursorPt.y - pendingStart.y) / 40).toFixed(1);
            const lbl = elSvg('text', {
              x: (pendingStart.x + cursorPt.x) / 2,
              y: (pendingStart.y + cursorPt.y) / 2 - 8,
              'text-anchor': 'middle',
              'font-size': 10,
              'font-weight': 600,
              fill: '#2D4A3E'
            });
            lbl.textContent = `${cm} cm`;
            svg.appendChild(lbl);
          } else if (pendingStart && tool === 'circle') {
            const r = Math.hypot(cursorPt.x - pendingStart.x, cursorPt.y - pendingStart.y);
            if (r > 3) {
              svg.appendChild(
                elSvg('circle', {
                  cx: pendingStart.x,
                  cy: pendingStart.y,
                  r,
                  fill: 'rgba(42,92,130,0.05)',
                  stroke: '#2A5C82',
                  'stroke-width': 1.5,
                  'stroke-dasharray': '4,3'
                })
              );
              svg.appendChild(
                elSvg('line', {
                  x1: pendingStart.x,
                  y1: pendingStart.y,
                  x2: cursorPt.x,
                  y2: cursorPt.y,
                  stroke: '#2A5C82',
                  'stroke-width': 1
                })
              );
              const lbl = elSvg('text', {
                x: (pendingStart.x + cursorPt.x) / 2,
                y: (pendingStart.y + cursorPt.y) / 2 - 6,
                'text-anchor': 'middle',
                'font-size': 10,
                'font-weight': 600,
                fill: '#2A5C82'
              });
              lbl.textContent = `r = ${(r / 40).toFixed(1)} cm`;
              svg.appendChild(lbl);
            }
          }
        }
      };

      svg.addEventListener('pointermove', (e) => {
        const rect = svg.getBoundingClientRect();
        const rawX = ((e.clientX - rect.left) / rect.width) * 560;
        const rawY = ((e.clientY - rect.top) / rect.height) * 300;
        cursorPt = snapCoords(rawX, rawY);
        draw();
      });

      svg.addEventListener('pointerleave', () => {
        cursorPt = null;
        draw();
      });

      svg.addEventListener('click', (e) => {
        const rect = svg.getBoundingClientRect();
        const rawX = ((e.clientX - rect.left) / rect.width) * 560;
        const rawY = ((e.clientY - rect.top) / rect.height) * 300;
        const { x, y } = snapCoords(rawX, rawY);

        if (tool === 'point') {
          const name = String.fromCharCode(65 + (pointCount % 26));
          pointCount++;
          items.push({ kind: 'point', x, y, name });
          info.textContent = `Punkt ${name} gesetzt.`;
        } else if (tool === 'segment') {
          if (!pendingStart) {
            pendingStart = { x, y };
            info.textContent = 'Startpunkt gesetzt — jetzt Endpunkt der Strecke anklicken.';
          } else {
            items.push({ kind: 'segment', x1: pendingStart.x, y1: pendingStart.y, x2: x, y2: y });
            const cm = (Math.hypot(x - pendingStart.x, y - pendingStart.y) / 40).toFixed(1);
            info.textContent = `Strecke gezeichnet (${cm} cm).`;
            pendingStart = null;
          }
        } else if (tool === 'circle') {
          if (!pendingStart) {
            pendingStart = { x, y };
            info.textContent = 'Mittelpunkt gesetzt — jetzt einen Punkt auf dem Kreisrand anklicken.';
          } else {
            const r = Math.hypot(x - pendingStart.x, y - pendingStart.y);
            if (r > 5) {
              items.push({ kind: 'circle', cx: pendingStart.x, cy: pendingStart.y, r });
              info.textContent = `Kreis gezeichnet (Radius r = ${(r / 40).toFixed(1)} cm).`;
            }
            pendingStart = null;
          }
        }
        draw();
      });

      const actions = document.createElement('div');
      actions.className = 'ix-actions';

      const checkMode = block.checkMode || 'bisector';
      if (checkMode !== 'free') {
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'btn-secondary';
        checkBtn.textContent = 'Konstruktion prüfen';
        checkBtn.addEventListener('click', () => {
          const segs = items.filter((i) => i.kind === 'segment');
          const circs = items.filter((i) => i.kind === 'circle');
          let ok = false;
          let msg = '';

          if (checkMode === 'segment_len') {
            const targetCm = Number(block.targetValue ?? 4);
            ok = segs.some((s) => Math.abs(Math.hypot(s.x2 - s.x1, s.y2 - s.y1) / 40 - targetCm) <= 0.25);
            msg = ok ? `Strecke mit ${targetCm} cm richtig konstruiert!` : `Noch keine Strecke mit ${targetCm} cm (±0,25 cm) gefunden.`;
          } else if (checkMode === 'circle_rad') {
            const targetCm = Number(block.targetValue ?? 2.5);
            ok = circs.some((c) => Math.abs(c.r / 40 - targetCm) <= 0.25);
            msg = ok ? `Kreis mit Radius r = ${targetCm} cm richtig konstruiert!` : `Noch keinen Kreis mit r = ${targetCm} cm (±0,25 cm) gefunden.`;
          } else if (checkMode === 'triangle_sss') {
            const targetSides = [
              Number(block.sideA ?? 5),
              Number(block.sideB ?? 4),
              Number(block.sideC ?? 3)
            ].sort((x, y) => x - y);
            const drawnLens = segs
              .map((s) => Math.hypot(s.x2 - s.x1, s.y2 - s.y1) / 40)
              .sort((x, y) => x - y);

            // Strict tolerance (±0.12 cm) + require at least 2 compass circles for true SSS construction
            const used = new Set();
            let matched = 0;
            targetSides.forEach((tLen) => {
              const idx = drawnLens.findIndex((dLen, i) => !used.has(i) && Math.abs(dLen - tLen) <= 0.12);
              if (idx >= 0) {
                used.add(idx);
                matched++;
              }
            });
            const hasCompass = circs.length >= 2;
            ok = matched === 3 && hasCompass;
            msg = ok
              ? `Dreieck (${targetSides.join(' cm, ')} cm) sauber mit Zirkel & Lineal konstruiert!`
              : !hasCompass
                ? 'Konstruiere den dritten Eckpunkt mit 2 Zirkelkreisen (nicht nur freihändig schätzen!).'
                : `${matched} von 3 Seitenlängen (${targetSides.join(' / ')} cm, ±0,12 cm) stimmen exakt.`;
          } else if (checkMode === 'angle_bisector') {
            const hasCircles = circs.length >= 2;
            const hasThreeRays = segs.length >= 3;
            ok = hasCircles && hasThreeRays;
            msg = ok
              ? 'Winkelhalbierende sauber mit Zirkel & Lineal konstruiert!'
              : !hasCircles
                ? 'Nutze mindestens 2 Zirkelkreise, um den Schnittpunkt der Winkelhalbierenden zu konstruieren.'
                : 'Zeichne beide Schenkel und die Winkelhalbierende als dritte Strecke.';
          } else if (checkMode === 'thales') {
            const hasCircle = circs.length >= 1;
            let hasRightAngle = false;
            if (segs.length >= 3) {
              for (let a = 0; a < segs.length; a++) {
                for (let b = a + 1; b < segs.length; b++) {
                  const ax = segs[a].x2 - segs[a].x1, ay = segs[a].y2 - segs[a].y1;
                  const bx = segs[b].x2 - segs[b].x1, by = segs[b].y2 - segs[b].y1;
                  const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
                  if (Math.abs((ax * bx + ay * by) / (la * lb)) < 0.12) hasRightAngle = true;
                }
              }
            }
            ok = hasCircle && hasRightAngle;
            msg = ok
              ? 'Thaleskreis & rechtwinkliges Dreieck (90°) perfekt konstruiert!'
              : !hasCircle
                ? 'Zeichne zuerst den Thaleskreis mit dem Zirkel über der Strecke AB.'
                : 'Verbinde einen Punkt C auf dem Kreisrand mit A und B (ergibt einen 90°-Winkel).';
          } else if (checkMode === 'drop_perp') {
            const hasCircles = circs.length >= 2;
            let hasPerp = false;
            if (segs.length >= 2) {
              const base = segs[0];
              const bx = base.x2 - base.x1, by = base.y2 - base.y1;
              const bLen = Math.hypot(bx, by) || 1;
              for (let k = 1; k < segs.length; k++) {
                const sx = segs[k].x2 - segs[k].x1, sy = segs[k].y2 - segs[k].y1;
                const sLen = Math.hypot(sx, sy) || 1;
                if (Math.abs((bx * sx + by * sy) / (bLen * sLen)) < 0.12) hasPerp = true;
              }
            }
            ok = hasCircles && hasPerp;
            msg = ok
              ? 'Lot (90°-Senkrechte) sauber mit dem Zirkel gefällt!'
              : !hasCircles
                ? 'Konstruiere zuerst die Hilfskreise mit dem Zirkel.'
                : 'Zeichne die senkrechte Lot-Strecke (90°) auf die Ausgangsgerade.';
          } else if (checkMode === 'bisector') {
            // Check: at least 2 segments (base + perpendicular) and 2 circles of similar radius
            const hasTwoCircles = circs.length >= 2;
            let hasPerp = false;
            if (segs.length >= 2) {
              const base = segs[0];
              const bx = base.x2 - base.x1;
              const by = base.y2 - base.y1;
              const bLen = Math.hypot(bx, by) || 1;
              for (let k = 1; k < segs.length; k++) {
                const sx = segs[k].x2 - segs[k].x1;
                const sy = segs[k].y2 - segs[k].y1;
                const sLen = Math.hypot(sx, sy) || 1;
                const cosA = Math.abs((bx * sx + by * sy) / (bLen * sLen));
                if (cosA < 0.15) hasPerp = true;
              }
            }
            ok = hasTwoCircles && hasPerp;
            msg = ok
              ? 'Saubere Konstruktion (2 Zirkelkreise + Mittelsenkrechte)!'
              : !hasTwoCircles
                ? 'Zeichne zuerst eine Strecke und 2 Zirkelkreise um die Endpunkte.'
                : 'Verbinde nun die Schnittpunkte der Kreise mit einer senkrechten Strecke (Lineal).';
          }

          const res = ok && ctx ? ctx.recordBlockScore(blockKey, 3, 3) : { delta: 0 };
          const note = res.delta > 0 ? ` (+${res.delta} Pkt.)` : '';
          info.className = `ix-feedback ${ok ? 'is-ok' : 'is-err'}`;
          info.textContent = `${msg}${note}`;
        });
        actions.appendChild(checkBtn);
      }

      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'sidebar-toggle';
      undoBtn.textContent = 'Rückgängig';
      undoBtn.addEventListener('click', () => {
        pendingStart = null;
        items.pop();
        draw();
      });
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'sidebar-toggle';
      clearBtn.textContent = 'Alles leeren';
      clearBtn.addEventListener('click', () => {
        pendingStart = null;
        items.length = 0;
        pointCount = 0;
        info.textContent = 'Zeichenfläche geleert.';
        draw();
      });

      const helpBtn = document.createElement('button');
      helpBtn.type = 'button';
      helpBtn.className = 'sidebar-toggle';
      helpBtn.textContent = '? Anleitung';
      const helpBox = document.createElement('div');
      helpBox.className = 'callout-block';
      helpBox.style.marginTop = '0.9rem';
      helpBox.style.marginBottom = '0';
      helpBox.hidden = true;
      const guides = {
        bisector:
          '<strong>So konstruierst du eine Mittelsenkrechte:</strong><br>1. Zeichne mit dem <strong>Lineal</strong> eine Strecke AB.<br>2. Wähle den <strong>Zirkel</strong>, stich in A ein und ziehe einen Kreis (Radius größer als halbe Strecke).<br>3. Stich in B ein und ziehe einen <strong>gleich großen</strong> Kreis.<br>4. Verbinde die beiden Schnittpunkte der Kreise mit dem <strong>Lineal</strong>.',
        triangle_sss:
          `<strong>So konstruierst du ein Dreieck (SSS):</strong><br>1. Zeichne zuerst eine Seite (z. B. ${block.sideA ?? 5} cm) mit dem <strong>Lineal</strong>.<br>2. Ziehe mit dem <strong>Zirkel</strong> um den linken Endpunkt einen Kreis mit Radius ${block.sideB ?? 4} cm.<br>3. Ziehe um den rechten Endpunkt einen Kreis mit Radius ${block.sideC ?? 3} cm.<br>4. Verbinde beide Endpunkte mit dem <strong>Schnittpunkt</strong> der Kreise!`,
        angle_bisector:
          '<strong>So konstruierst du eine Winkelhalbierende:</strong><br>1. Zeichne zwei Schenkel ab einem gemeinsamen Scheitelpunkt S.<br>2. Ziehe mit dem <strong>Zirkel</strong> einen Kreis um S (schneidet beide Schenkel).<br>3. Ziehe um beide Schnittpunkte je einen gleich großen Kreis.<br>4. Verbinde S mit dem Schnittpunkt dieser beiden Kreise.',
        thales:
          '<strong>So konstruierst du mit dem Thaleskreis:</strong><br>1. Zeichne eine Strecke AB (Durchmesser) mit dem <strong>Lineal</strong>.<br>2. Stich mit dem <strong>Zirkel</strong> genau in der Mitte von AB ein und ziehe den Kreis durch A und B.<br>3. Verbinde einen beliebigen Punkt C auf dem Kreisrand mit A und B — bei C entsteht automatisch ein 90°-Winkel!',
        drop_perp:
          '<strong>So fällst du ein Lot:</strong><br>1. Zeichne eine Gerade und setze einen Punkt P darüber.<br>2. Ziehe einen Zirkelkreis um P, der die Gerade in zwei Punkten schneidet.<br>3. Ziehe um beide Schnittpunkte je einen gleich großen Kreis und verbinde P mit deren Schnittpunkt.',
        segment_len: `Wähle das <strong>Lineal</strong>, klicke den Startpunkt an und ziehe bis genau <strong>${block.targetValue ?? 4} cm</strong> angezeigt wird.`,
        circle_rad: `Wähle den <strong>Zirkel</strong>, klicke den Mittelpunkt an und ziehe bis genau <strong>r = ${block.targetValue ?? 2.5} cm</strong> angezeigt wird.`,
        free: 'Nutze Punkt, Lineal und Zirkel frei. 2 Gitterkästchen entsprechen genau 1,0 cm.'
      };
      helpBox.innerHTML = guides[checkMode] || guides.free;
      helpBtn.addEventListener('click', () => (helpBox.hidden = !helpBox.hidden));

      actions.append(undoBtn, clearBtn, helpBtn, info);
      body.append(actions, helpBox);
      box.appendChild(body);
      draw();
      return box;
    }
  };
})();
