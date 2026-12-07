import { addSelect, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';

export const electricFieldSim = {
  id: 'electric-field',
  year: 3,
  yearLabel: '3º Ano • Eletricidade',
  cap: 'Caps. 1 e 2 — Lei de Coulomb e Campo Elétrico',
  title: 'Campo Elétrico e Cargas Puntiformes',
  desc: 'Arraste as cargas elétricas no espaço e observe o campo elétrico resultante E⃗ e a força sobre uma carga de prova q₀.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      preset: 'dipole',
      showGridVectors: true,
      charges: [
        { x: 280, y: 250, q: 4 },
        { x: 560, y: 250, q: -4 },
      ],
      probe: { x: 420, y: 150, q: 1 },
      dragging: null,
    };

    const applyPreset = (p) => {
      state.preset = p;
      if (p === 'dipole') {
        state.charges = [{ x: 280, y: 250, q: 4 }, { x: 560, y: 250, q: -4 }];
      } else if (p === 'same') {
        state.charges = [{ x: 280, y: 250, q: 4 }, { x: 560, y: 250, q: 4 }];
      } else {
        state.charges = [{ x: 420, y: 250, q: 6 }];
      }
    };

    const addPosBtn = document.createElement('button');
    addPosBtn.className = 'btn';
    addPosBtn.textContent = '+ Carga (+4 μC)';
    addPosBtn.onclick = () => state.charges.push({ x: 200 + Math.random() * 440, y: 120 + Math.random() * 260, q: 4 });

    const addNegBtn = document.createElement('button');
    addNegBtn.className = 'btn';
    addNegBtn.textContent = '+ Carga (−4 μC)';
    addNegBtn.onclick = () => state.charges.push({ x: 200 + Math.random() * 440, y: 120 + Math.random() * 260, q: -4 });

    actionsEl.append(addPosBtn, addNegBtn);

    addSelect(controlsEl, {
      label: 'Configuração inicial',
      value: state.preset,
      options: [
        { value: 'dipole', label: 'Dipolo Elétrico (+ e −)' },
        { value: 'same', label: 'Cargas Iguais (+ e +)' },
        { value: 'single', label: 'Carga Única (+)' },
      ],
      onChange: applyPreset
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar vetores de Campo Elétrico',
      checked: state.showGridVectors,
      onChange: (v) => { state.showGridVectors = v; }
    });

    addFormulaBox(controlsEl, [
      'E = k·|Q| / d²',
      'F⃗ = q₀·E⃗',
      'Dica: arraste as cargas e o ponto q₀!'
    ]);

    function fieldAt(x, y) {
      let ex = 0, ey = 0;
      const k = 9000;
      for (const c of state.charges) {
        const dx = x - c.x;
        const dy = y - c.y;
        const r2 = Math.max(400, dx * dx + dy * dy);
        const r = Math.sqrt(r2);
        const e = (k * c.q) / r2;
        ex += e * (dx / r);
        ey += e * (dy / r);
      }
      return { ex, ey };
    }

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (Math.hypot(mx - state.probe.x, my - state.probe.y) < 18) {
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
      state.dragging.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      state.dragging.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    function update() {
      const { ex, ey } = fieldAt(state.probe.x, state.probe.y);
      const eMag = Math.hypot(ex, ey);
      setTelemetry(telemetryEl, [
        ['Cargas', `${state.charges.length}`],
        ['|E⃗| em q₀', `${eMag.toFixed(2)} N/C (escala)`],
        ['q₀', '+1 μC (arrastável)'],
      ]);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, canvas.width, canvas.height, 40);

      if (state.showGridVectors) {
        for (let x = 40; x < canvas.width; x += 48) {
          for (let y = 40; y < canvas.height; y += 48) {
            const { ex, ey } = fieldAt(x, y);
            const mag = Math.hypot(ex, ey);
            if (mag < 0.05) continue;
            const len = Math.min(22, 6 + Math.log1p(mag) * 6);
            drawArrow(ctx, x, y, x + (ex / mag) * len, y + (ey / mag) * len, 'rgba(56, 189, 248, 0.55)', 1.5);
          }
        }
      }

      // Charges
      for (const c of state.charges) {
        ctx.fillStyle = c.q > 0 ? '#f87171' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#071222';
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.q > 0 ? '+' : '−', c.x, c.y);
      }

      // Probe
      const { ex, ey } = fieldAt(state.probe.x, state.probe.y);
      const mag = Math.hypot(ex, ey);
      if (mag > 0.05) {
        const len = Math.min(70, 15 + mag * 10);
        drawArrow(ctx, state.probe.x, state.probe.y, state.probe.x + (ex / mag) * len, state.probe.y + (ey / mag) * len, '#fbbf24', 3);
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(state.probe.x, state.probe.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8eefc';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('q₀', state.probe.x + 14, state.probe.y - 10);
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    return { update, draw, destroy };
  }
};
