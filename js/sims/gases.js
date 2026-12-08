import { addSlider, addSelect, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const gasesSim = {
  id: 'gases',
  year: 2,
  yearLabel: '2º Ano • Termologia',
  cap: 'Caps. 8 e 9 — Gases Perfeitos e 1ª Lei da Termodinâmica',
  title: 'Gases Perfeitos: Êmbolo, Chama e 1ª Lei (P×V)',
  desc: 'Arraste o êmbolo do cilindro verticalmente, clique na Chama (🔥) ou no Gelo (❄️) abaixo do cilindro e observe a área do Trabalho τ e a 1ª Lei (ΔU = Q − τ) no gráfico P × V!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'free', // free, isothermal, isobaric, isochoric
      n: 1.0,
      T: 300,
      V: 10.0,
      R: 0.082, // atm·L/(mol·K)
      T0: 300,
      workJ: 0, // accumulated work τ in Joules
      particles: [],
      pvHistory: [],
      draggingPiston: false,
      showIsotherms: true,
      showVelVectors: false,
      thermalAction: 0, // +1 heating, -1 cooling, 0 idle
      t: 0,
    };

    const cyl = { x: 64, y: 52, w: 236, maxH: 318 };
    const flameBtn = { x: 112, y: 422, r: 28 };
    const iceBtn = { x: 248, y: 422, r: 28 };

    const getP = (n = state.n, T = state.T, V = state.V) => (n * state.R * T) / V;

    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2;
      state.particles.push({ x: Math.random(), y: Math.random(), vx: Math.cos(a), vy: Math.sin(a) });
    }

    const recordState = (prevV, prevP) => {
      const curP = getP();
      if (prevV !== undefined) {
        const dV = state.V - prevV;
        state.workJ += 0.5 * (prevP + curP) * dV * 101.325; // 1 atm·L = 101.325 J
      }
      state.pvHistory.push({ V: state.V, P: curP });
      if (state.pvHistory.length > 220) state.pvHistory.shift();
    };

    const resetThermo = () => {
      state.T0 = state.T;
      state.workJ = 0;
      state.pvHistory = [{ V: state.V, P: getP() }];
    };

    const clearBtn = document.createElement('button');
    clearBtn.className = 'btn primary';
    clearBtn.textContent = '↻ Zerar ΔU / τ / Gráfico';
    clearBtn.onclick = resetThermo;
    actionsEl.appendChild(clearBtn);

    addSelect(controlsEl, {
      label: 'Transformação Gasosa',
      value: state.mode,
      options: [
        { value: 'free', label: 'Livre (P = nRT/V)' },
        { value: 'isothermal', label: 'Isotérmica (T constante)' },
        { value: 'isobaric', label: 'Isobárica (P constante)' },
        { value: 'isochoric', label: 'Isocórica (V constante — travado)' },
        { value: 'adiabatic', label: 'Adiabática (Q = 0 — isolado)' },
      ],
      onChange: (v) => { state.mode = v; resetThermo(); },
    });

    const applyT = (newT) => {
      if (state.mode === 'isothermal' || state.mode === 'adiabatic') {
        tSlider.setDisplayValue(Math.round(state.T));
        return;
      }
      const prevV = state.V;
      const prevP = getP();
      state.T = Math.max(150, Math.min(600, newT));
      if (state.mode === 'isobaric') {
        state.V = Math.max(4, Math.min(20, (state.n * state.R * state.T) / prevP));
        // Re-sync T if V hit cylinder limit
        state.T = (prevP * state.V) / (state.n * state.R);
        vSlider.setDisplayValue(Number(state.V.toFixed(1)));
      }
      tSlider.setDisplayValue(Math.round(state.T));
      recordState(prevV, prevP);
    };

    const applyV = (newV) => {
      if (state.mode === 'isochoric') {
        vSlider.setDisplayValue(Number(state.V.toFixed(1)));
        return;
      }
      const prevV = state.V;
      const prevP = getP();
      const prevT = state.T;
      state.V = Math.max(4, Math.min(20, newV));
      if (state.mode === 'isobaric') {
        state.T = Math.max(150, Math.min(600, (prevP * state.V) / (state.n * state.R)));
        state.V = (state.n * state.R * state.T) / prevP;
        tSlider.setDisplayValue(Math.round(state.T));
      } else if (state.mode === 'adiabatic') {
        // Monatomic ideal gas adiabatic law: T * V^(gamma - 1) = const (gamma = 5/3 -> 2/3)
        const nextT = prevT * Math.pow(prevV / state.V, 2 / 3);
        state.T = Math.max(150, Math.min(600, nextT));
        if (nextT !== state.T) {
          state.V = Math.max(4, Math.min(20, prevV * Math.pow(prevT / state.T, 1.5)));
        }
        tSlider.setDisplayValue(Math.round(state.T));
      }
      vSlider.setDisplayValue(Number(state.V.toFixed(1)));
      recordState(prevV, prevP);
    };

    const tSlider = addSlider(controlsEl, {
      label: 'Temperatura (T)',
      min: 150, max: 600, step: 5, value: state.T, unit: ' K',
      onChange: applyT,
    });

    const vSlider = addSlider(controlsEl, {
      label: 'Volume (V)',
      min: 4, max: 20, step: 0.2, value: state.V, unit: ' L',
      onChange: applyV,
    });

    addSlider(controlsEl, {
      label: 'Quantidade de gás (n)',
      min: 0.5, max: 2.5, step: 0.1, value: state.n, unit: ' mol',
      onChange: (v) => { state.n = v; resetThermo(); },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar isotermas de referência',
      checked: state.showIsotherms,
      onChange: (v) => { state.showIsotherms = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Vetores de velocidade nas partículas',
      checked: state.showVelVectors,
      onChange: (v) => { state.showVelVectors = v; },
    });

    addFormulaBox(controlsEl, [
      'P·V = n·R·T   |   ΔU = (3/2)·n·R·ΔT',
      '1ª Lei: ΔU = Q − τ   (τ = área sob P×V)',
      'Arraste o êmbolo ou segure 🔥 / ❄️ no cilindro!'
    ]);

    resetThermo();

    const getPistonY = () => cyl.y + cyl.maxH - (state.V / 20) * cyl.maxH;

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (Math.hypot(mx - flameBtn.x, my - flameBtn.y) < flameBtn.r + 6) {
        state.thermalAction = 1;
        return;
      }
      if (Math.hypot(mx - iceBtn.x, my - iceBtn.y) < iceBtn.r + 6) {
        state.thermalAction = -1;
        return;
      }
      const py = getPistonY();
      if (mx >= cyl.x && mx <= cyl.x + cyl.w && Math.abs(my - py) < 28 && state.mode !== 'isochoric') {
        state.draggingPiston = true;
      }
    };

    const onMove = (e) => {
      if (!state.draggingPiston) return;
      const rect = canvas.getBoundingClientRect();
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const gasH = Math.max(4 / 20 * cyl.maxH, Math.min(cyl.maxH, cyl.y + cyl.maxH - my));
      applyV((gasH / cyl.maxH) * 20);
    };

    const onUp = () => {
      state.draggingPiston = false;
      state.thermalAction = 0;
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      state.t += dt;
      if (state.thermalAction !== 0) {
        applyT(state.T + state.thermalAction * 130 * dt);
      }

      const speedScale = Math.sqrt(state.T / 300) * 0.48;
      for (const p of state.particles) {
        p.x += p.vx * speedScale * dt;
        p.y += p.vy * speedScale * dt;
        if (p.x < 0.03) { p.x = 0.03; p.vx = Math.abs(p.vx); }
        if (p.x > 0.97) { p.x = 0.97; p.vx = -Math.abs(p.vx); }
        if (p.y < 0.03) { p.y = 0.03; p.vy = Math.abs(p.vy); }
        if (p.y > 0.97) { p.y = 0.97; p.vy = -Math.abs(p.vy); }
      }

      const P = getP();
      const deltaU = 1.5 * state.n * 8.314 * (state.T - state.T0);
      const Q = state.mode === 'adiabatic' ? 0 : deltaU + state.workJ;

      setTelemetry(telemetryEl, [
        ['P / V', `${P.toFixed(2)} atm / ${state.V.toFixed(1)} L`],
        ['T', `${Math.round(state.T)} K (${Math.round(state.T - 273)} °C)`],
        ['ΔU', `${deltaU >= 0 ? '+' : ''}${Math.round(deltaU)} J`],
        ['τ (Trab.)', `${state.workJ >= 0 ? '+' : ''}${Math.round(state.workJ)} J`],
        ['Q (Calor)', `${Q >= 0 ? '+' : ''}${Math.round(Q)} J`],
      ]);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);

      const gasH = (state.V / 20) * cyl.maxH;
      const pistonY = cyl.y + cyl.maxH - gasH;

      // Cylinder walls
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.strokeRect(cyl.x, cyl.y, cyl.w, cyl.maxH);

      // Gas glow color based on T
      const tempRatio = (state.T - 150) / 450;
      ctx.fillStyle = `rgba(${Math.round(56 + tempRatio * 190)}, ${Math.round(189 - tempRatio * 100)}, ${Math.round(248 - tempRatio * 180)}, 0.16)`;
      ctx.fillRect(cyl.x + 2, pistonY, cyl.w - 4, gasH - 2);

      // Draggable Piston (or Locked in Isochoric!)
      ctx.fillStyle = state.draggingPiston ? '#38bdf8' : '#475569';
      ctx.fillRect(cyl.x + 2, pistonY - 16, cyl.w - 4, 16);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cyl.x + cyl.w / 2 - 8, cyl.y - 24, 16, pistonY - cyl.y + 8);
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.mode === 'isochoric' ? '🔒 V TRAVADO' : '↕ Arraste Êmbolo', cyl.x + cyl.w / 2, pistonY - 4);
      if (state.mode !== 'isochoric') {
        drawHandle(ctx, cyl.x + cyl.w - 16, pistonY - 8, state.draggingPiston, '#38bdf8', 7);
      }

      // Particles (+ optional velocity vectors proportional to sqrt(T/300))
      const pColor = state.T > 420 ? '#f87171' : state.T > 280 ? '#fbbf24' : '#38bdf8';
      const vLen = Math.sqrt(state.T / 300) * 14;
      for (const p of state.particles) {
        const px = cyl.x + 6 + p.x * (cyl.w - 12);
        const py = pistonY + 6 + p.y * (gasH - 12);
        if (state.showVelVectors) {
          drawArrow(ctx, px, py, px + p.vx * vLen, py + p.vy * vLen, 'rgba(226, 232, 240, 0.58)', 1.3);
        }
        ctx.fillStyle = pColor;
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Interactive Flame (🔥) & Ice (❄️) Thermal Controls (locked with seal in Adiabatic/Isothermal)
      const lockedThermal = state.mode === 'adiabatic' || state.mode === 'isothermal';
      const drawThermalPad = (btn, icon, label, active, col) => {
        ctx.save();
        ctx.globalAlpha = lockedThermal ? 0.35 : 1;
        ctx.fillStyle = active && !lockedThermal ? col : 'rgba(18, 25, 48, 0.9)';
        ctx.strokeStyle = active && !lockedThermal ? '#ffffff' : col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(btn.x, btn.y, btn.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '20px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, btn.x, btn.y - 1);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText(label, btn.x, btn.y + btn.r + 14);
        ctx.restore();
      };
      drawThermalPad(flameBtn, '🔥', 'Aquecer', state.thermalAction > 0, '#ef4444');
      drawThermalPad(iceBtn, '❄️', 'Resfriar', state.thermalAction < 0, '#38bdf8');
      if (lockedThermal) {
        ctx.fillStyle = state.mode === 'adiabatic' ? '#fbbf24' : '#38bdf8';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(state.mode === 'adiabatic' ? '🧱 ISOLADO (Q = 0)' : '🌡️ T FIXA (Isotérmica)', cyl.x + cyl.w / 2, 424);
      }

      // Right Side: P × V Chart with reference Isotherms & shaded Work area τ!
      const gx = 355, gy = 48, gw = 455, gh = 370;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx, gy, gw, gh);

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Diagrama P × V  (Área sombreada = Trabalho τ)', gx + 14, gy + 24);

      const maxP = 12;
      const axX = gx + 38, axY = gy + gh - 34;
      const plotW = gw - 58, plotH = gh - 74;
      const mapX = (v) => axX + ((v - 2) / 20) * plotW;
      const mapY = (p) => axY - (Math.min(maxP, p) / maxP) * plotH;

      // Axes
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(axX, gy + 38); ctx.lineTo(axX, axY); ctx.lineTo(axX + plotW, axY);
      ctx.stroke();

      // Dashed reference isotherms (200K, 350K, 500K) with readable labels
      if (state.showIsotherms) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1;
        for (const Tref of [200, 350, 500]) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          ctx.beginPath();
          let started = false;
          let lastX = 0, lastY = 0;
          for (let v = 3.5; v <= 20; v += 0.5) {
            const p = (state.n * state.R * Tref) / v;
            if (p > maxP) continue;
            const x = mapX(v), y = mapY(p);
            if (!started) { ctx.moveTo(x, y); started = true; }
            else ctx.lineTo(x, y);
            lastX = x; lastY = y;
          }
          ctx.stroke();
          if (started) {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
            ctx.font = '11px JetBrains Mono, monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`${Tref}K`, lastX - 2, lastY - 4);
          }
        }
        ctx.restore();
      }

      // Shaded Work Area under PV trajectory (green if expanding, red if compressing)
      if (state.pvHistory.length > 1) {
        for (let i = 1; i < state.pvHistory.length; i++) {
          const a = state.pvHistory[i - 1], b = state.pvHistory[i];
          const expanding = b.V >= a.V;
          ctx.fillStyle = expanding ? 'rgba(52, 211, 153, 0.24)' : 'rgba(248, 113, 113, 0.24)';
          ctx.beginPath();
          ctx.moveTo(mapX(a.V), axY);
          ctx.lineTo(mapX(a.V), mapY(a.P));
          ctx.lineTo(mapX(b.V), mapY(b.P));
          ctx.lineTo(mapX(b.V), axY);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        state.pvHistory.forEach((pt, idx) => {
          const x = mapX(pt.V), y = mapY(pt.P);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }

      // Current operating point with drawHandle
      drawHandle(ctx, mapX(state.V), mapY(getP()), state.draggingPiston, '#fbbf24', 7.5);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left'; ctx.fillText('P (atm)', axX + 4, gy + 44);
      ctx.textAlign = 'right'; ctx.fillText('V (L)', axX + plotW, axY + 20);

      // Compact translucent legend card in top-right (never collides with P label or isotherms)
      const lx = gx + gw - 178, ly = gy + 34;
      ctx.fillStyle = 'rgba(10, 17, 34, 0.84)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(lx, ly, 166, 40, 7); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#34d399'; ctx.fillText('■ Expansão (τ > 0)', lx + 10, ly + 16);
      ctx.fillStyle = '#f87171'; ctx.fillText('■ Compressão (τ < 0)', lx + 10, ly + 33);
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
