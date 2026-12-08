import { addSlider, addSelect, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';
import { drawSphere3D } from '../engine3d.js';

export const electricFieldSim = {
  id: 'electric-field',
  year: 3,
  yearLabel: '3º Ano • Eletrostática',
  cap: 'Caps. 1, 2 e 3 — Campo, Linhas de Força e Potencial',
  title: 'Campo Elétrico, Linhas de Força e Equipotenciais',
  desc: 'Arraste cargas ou a sonda q₀, clique numa carga para inverter (+ ↔ −), dê duplo-clique no fundo para criar uma carga ou arraste até a lixeira para remover!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      preset: 'dipole',
      showFieldLines: true,
      raysPerCharge: 12,
      showGridVectors: false,
      showEquipotentials: true,
      charges: [
        { x: 280, y: 250, q: 4 },
        { x: 560, y: 250, q: -4 },
      ],
      probe: { x: 420, y: 145, q: 1 },
      dragging: null,
      dragStart: { x: 0, y: 0 },
      movedDist: 0,
    };

    const trashZone = { x: 44, y: canvas.height - 44, r: 28 };

    const applyPreset = (p) => {
      state.preset = p;
      if (p === 'dipole') {
        state.charges = [{ x: 280, y: 250, q: 4 }, { x: 560, y: 250, q: -4 }];
      } else if (p === 'same') {
        state.charges = [{ x: 280, y: 250, q: 4 }, { x: 560, y: 250, q: 4 }];
      } else if (p === 'capacitor') {
        state.charges = [
          { x: 260, y: 150, q: 3 }, { x: 260, y: 250, q: 3 }, { x: 260, y: 350, q: 3 },
          { x: 580, y: 150, q: -3 }, { x: 580, y: 250, q: -3 }, { x: 580, y: 350, q: -3 },
        ];
      } else {
        state.charges = [{ x: 420, y: 250, q: 6 }];
      }
    };

    const addPosBtn = document.createElement('button');
    addPosBtn.className = 'btn';
    addPosBtn.textContent = '+ Carga (+4 μC)';
    addPosBtn.onclick = () => state.charges.push({ x: 220 + Math.random() * 400, y: 120 + Math.random() * 260, q: 4 });

    const addNegBtn = document.createElement('button');
    addNegBtn.className = 'btn';
    addNegBtn.textContent = '+ Carga (−4 μC)';
    addNegBtn.onclick = () => state.charges.push({ x: 220 + Math.random() * 400, y: 120 + Math.random() * 260, q: -4 });

    actionsEl.append(addPosBtn, addNegBtn);

    addSelect(controlsEl, {
      label: 'Configuração inicial',
      value: state.preset,
      options: [
        { value: 'dipole', label: 'Dipolo Elétrico (+ e −)' },
        { value: 'same', label: 'Cargas Iguais (+ e +)' },
        { value: 'capacitor', label: 'Placas Paralelas (Campo Uniforme)' },
        { value: 'single', label: 'Carga Única (+)' },
      ],
      onChange: applyPreset,
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar Linhas de Força contínuas',
      checked: state.showFieldLines,
      onChange: (v) => { state.showFieldLines = v; },
    });

    addSlider(controlsEl, {
      label: 'Densidade das linhas de força',
      min: 6, max: 20, step: 2, value: state.raysPerCharge, unit: ' /carga',
      onChange: (v) => { state.raysPerCharge = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar Superfícies Equipotenciais (V)',
      checked: state.showEquipotentials,
      onChange: (v) => { state.showEquipotentials = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar grade de vetores E',
      checked: state.showGridVectors,
      onChange: (v) => { state.showGridVectors = v; },
    });

    addFormulaBox(controlsEl, [
      'E = k·|Q| / d²   |   V = k·Q / d',
      'Equipotenciais são perpendiculares (90°) às linhas de E',
      'Clique carga = inverte (+↔−) | 2× clique = nova'
    ]);

    function fieldAndPotentialAt(x, y) {
      let ex = 0, ey = 0, V = 0;
      const k = 9000;
      for (const c of state.charges) {
        const dx = x - c.x;
        const dy = y - c.y;
        const r2 = Math.max(225, dx * dx + dy * dy);
        const r = Math.sqrt(r2);
        const e = (k * c.q) / r2;
        ex += e * (dx / r);
        ey += e * (dy / r);
        V += (k * c.q) / (r * 12);
      }
      return { ex, ey, V };
    }

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      state.dragStart = { x: mx, y: my };
      state.movedDist = 0;

      if (Math.hypot(mx - state.probe.x, my - state.probe.y) < 26) {
        state.dragging = state.probe;
        return;
      }
      for (const c of state.charges) {
        if (Math.hypot(mx - c.x, my - c.y) < 22) {
          state.dragging = c;
          return;
        }
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = Math.max(16, Math.min(canvas.width - 16, (e.clientX - rect.left) * (canvas.width / rect.width)));
      const my = Math.max(16, Math.min(canvas.height - 16, (e.clientY - rect.top) * (canvas.height / rect.height)));
      state.movedDist += Math.hypot(mx - state.dragging.x, my - state.dragging.y);
      state.dragging.x = mx;
      state.dragging.y = my;
    };

    const onUp = () => {
      if (!state.dragging) return;
      if (state.dragging !== state.probe) {
        // Short click flips sign (+ <-> -)
        if (state.movedDist < 6) {
          state.dragging.q *= -1;
        } else if (Math.hypot(state.dragging.x - trashZone.x, state.dragging.y - trashZone.y) < trashZone.r + 14) {
          // Dropped onto trash zone -> delete charge
          const idx = state.charges.indexOf(state.dragging);
          if (idx >= 0 && state.charges.length > 1) state.charges.splice(idx, 1);
        }
      }
      state.dragging = null;
    };

    const onDblClick = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (state.charges.every((c) => Math.hypot(mx - c.x, my - c.y) > 26)) {
        state.charges.push({ x: mx, y: my, q: 4 });
      }
    };

    const onContext = (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const idx = state.charges.findIndex((c) => Math.hypot(mx - c.x, my - c.y) < 22);
      if (idx >= 0 && state.charges.length > 1) state.charges.splice(idx, 1);
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('dblclick', onDblClick);
    canvas.addEventListener('contextmenu', onContext);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update() {
      const { ex, ey, V } = fieldAndPotentialAt(state.probe.x, state.probe.y);
      const eMag = Math.hypot(ex, ey);
      setTelemetry(telemetryEl, [
        ['Cargas', `${state.charges.length}`],
        ['|E| em q₀', `${eMag.toFixed(2)} N/C`],
        ['Potencial V', `${V >= 0 ? '+' : ''}${V.toFixed(1)} V`],
        ['Dica', 'Clique = inverter sinal | Arraste p/ 🗑️ = apagar'],
      ]);
    }

    function drawEquipotentials(w, h) {
      // Lightweight contour cell grid sampling V(x,y)
      const step = 16;
      const levels = [-60, -30, -15, -6, 6, 15, 30, 60];
      const cols = Math.ceil(w / step) + 1;
      const rows = Math.ceil(h / step) + 1;
      const grid = new Float32Array(cols * rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r * cols + c] = fieldAndPotentialAt(c * step, r * step).V;
        }
      }
      ctx.save();
      ctx.lineWidth = 1.2;
      for (const lv of levels) {
        ctx.strokeStyle = lv > 0 ? 'rgba(248, 113, 113, 0.24)' : 'rgba(56, 189, 248, 0.24)';
        ctx.beginPath();
        for (let r = 0; r < rows - 1; r++) {
          for (let c = 0; c < cols - 1; c++) {
            const v00 = grid[r * cols + c] - lv;
            const v10 = grid[r * cols + c + 1] - lv;
            const v01 = grid[(r + 1) * cols + c] - lv;
            const v11 = grid[(r + 1) * cols + c + 1] - lv;
            const x = c * step, y = r * step;
            const pts = [];
            if ((v00 > 0) !== (v10 > 0)) pts.push([x + (v00 / (v00 - v10)) * step, y]);
            if ((v10 > 0) !== (v11 > 0)) pts.push([x + step, y + (v10 / (v10 - v11)) * step]);
            if ((v01 > 0) !== (v11 > 0)) pts.push([x + (v01 / (v01 - v11)) * step, y + step]);
            if ((v00 > 0) !== (v01 > 0)) pts.push([x, y + (v00 / (v00 - v01)) * step]);
            if (pts.length >= 2) {
              ctx.moveTo(pts[0][0], pts[0][1]);
              ctx.lineTo(pts[1][0], pts[1][1]);
            }
          }
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawFieldLines(w, h) {
      const seeds = state.charges.some((c) => c.q > 0)
        ? state.charges.filter((c) => c.q > 0).map((c) => ({ c, dir: 1 }))
        : state.charges.map((c) => ({ c, dir: -1 }));

      const raysPerCharge = state.raysPerCharge;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
      ctx.lineWidth = 1.6;

      for (const { c, dir } of seeds) {
        for (let k = 0; k < raysPerCharge; k++) {
          const ang = (k / raysPerCharge) * Math.PI * 2;
          let x = c.x + Math.cos(ang) * 19;
          let y = c.y + Math.sin(ang) * 19;
          const pts = [[x, y]];
          const arrows = [];

          for (let step = 0; step < 110; step++) {
            const { ex, ey } = fieldAndPotentialAt(x, y);
            const mag = Math.hypot(ex, ey);
            if (mag < 0.005) break;
            const nx = (ex / mag) * dir;
            const ny = (ey / mag) * dir;
            x += nx * 7.5;
            y += ny * 7.5;
            pts.push([x, y]);

            // Record periodic directional arrowhead to draw AFTER stroking path
            if (step === 18 || step === 52) {
              const ax = ex / mag, ay = ey / mag;
              arrows.push([x - ax * 5, y - ay * 5, x + ax * 6, y + ay * 6]);
            }

            if (x < -20 || x > w + 20 || y < -20 || y > h + 20) break;
            if (state.charges.some((other) => other !== c && Math.hypot(x - other.x, y - other.y) < 17)) break;
          }

          ctx.beginPath();
          pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
          ctx.stroke();

          for (const ar of arrows) {
            drawArrow(ctx, ar[0], ar[1], ar[2], ar[3], 'rgba(56, 189, 248, 0.8)', 1.5);
          }
        }
      }
      ctx.restore();
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);

      if (state.showEquipotentials) drawEquipotentials(w, h);
      if (state.showFieldLines) drawFieldLines(w, h);

      if (state.showGridVectors) {
        for (let x = 40; x < w; x += 48) {
          for (let y = 40; y < h; y += 48) {
            const { ex, ey } = fieldAndPotentialAt(x, y);
            const mag = Math.hypot(ex, ey);
            if (mag < 0.05) continue;
            const len = Math.min(22, 6 + Math.log1p(mag) * 6);
            drawArrow(ctx, x, y, x + (ex / mag) * len, y + (ey / mag) * len, 'rgba(56, 189, 248, 0.55)', 1.5);
          }
        }
      }

      // Trash Zone at bottom-left
      const overTrash = state.dragging && state.dragging !== state.probe && Math.hypot(state.dragging.x - trashZone.x, state.dragging.y - trashZone.y) < trashZone.r + 14;
      ctx.fillStyle = overTrash ? 'rgba(239, 68, 68, 0.35)' : 'rgba(18, 25, 48, 0.8)';
      ctx.strokeStyle = overTrash ? '#ef4444' : '#475569';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(trashZone.x, trashZone.y, trashZone.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🗑️', trashZone.x, trashZone.y);

      // 3D-shaded Charges
      for (const c of state.charges) {
        drawSphere3D(
          ctx, c.x, c.y, 17,
          c.q > 0 ? '#fecaca' : '#bae6fd',
          c.q > 0 ? '#ef4444' : '#38bdf8',
          c.q > 0 ? '#7f1d1d' : '#0369a1',
          c.q > 0 ? '+' : '−'
        );
      }

      // Draggable Probe q0 + Floating Potential/Field Badge
      const { ex, ey, V } = fieldAndPotentialAt(state.probe.x, state.probe.y);
      const mag = Math.hypot(ex, ey);
      if (mag > 0.05) {
        const len = Math.min(72, 16 + mag * 10);
        drawArrow(ctx, state.probe.x, state.probe.y, state.probe.x + (ex / mag) * len, state.probe.y + (ey / mag) * len, '#fbbf24', 3);
      }
      drawHandle(ctx, state.probe.x, state.probe.y, state.dragging === state.probe, '#fbbf24', 9);

      // Floating readout near probe (11px legible)
      const bx = Math.min(w - 150, state.probe.x + 16);
      const by = Math.max(18, state.probe.y - 46);
      ctx.fillStyle = 'rgba(18, 25, 48, 0.9)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, 138, 40, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`|E| = ${mag.toFixed(1)} N/C`, bx + 8, by + 15);
      ctx.fillStyle = V >= 0 ? '#fca5a5' : '#bae6fd';
      ctx.fillText(`V = ${V >= 0 ? '+' : ''}${V.toFixed(1)} V`, bx + 8, by + 31);
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('dblclick', onDblClick);
      canvas.removeEventListener('contextmenu', onContext);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
