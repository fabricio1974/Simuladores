import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';
import { drawSphere3D } from '../engine3d.js';

export const mhsSim = {
  id: 'mhs',
  year: 2,
  yearLabel: '2º Ano • Oscilações (MHS)',
  cap: 'Cap. 16 — Movimento Harmônico Simples (MHS)',
  title: 'MHS: Massa-Mola, Pêndulo e Projeção MCU',
  desc: 'Puxe o bloco na mola (com círculo MCU sincronizado provando x = A·cos ωt) ou arraste a esfera do pêndulo e acompanhe x(t), v(t), a(t) e energias no osciloscópio!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'spring', // 'spring' | 'pendulum'
      mass: 2.0,      // kg
      k: 24,          // N/m
      L: 1.4,         // m (pendulum length)
      g: 9.8,         // m/s^2
      // Spring state
      A: 105,         // px (= 1.05 m)
      phase: 0,
      // Pendulum state (true nonlinear RK4!)
      theta: 0.45,    // rad
      theta0: 0.45,
      omegaP: 0,
      showVA: true,
      showMCU: true,
      playing: true,
      dragging: false,
      history: [],
    };

    const eqX = 245;
    const springY = 104;
    const mcuCx = 245, mcuCy = 286;
    const pivotX = 245, pivotY = 58;

    const resetOsc = () => {
      state.phase = 0;
      state.theta = state.theta0;
      state.omegaP = 0;
      state.history = [];
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn primary';
    resetBtn.textContent = '↻ Reiniciar';
    resetBtn.onclick = resetOsc;

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };
    actionsEl.append(resetBtn, pauseBtn);

    addButtonGroup(controlsEl, {
      label: 'Sistema Oscilatório',
      columns: 2,
      value: state.mode,
      options: [
        { value: 'spring', label: 'Massa-Mola + MCU' },
        { value: 'pendulum', label: 'Pêndulo Simples' },
      ],
      onChange: (v) => { state.mode = v; resetOsc(); },
    });

    addSlider(controlsEl, {
      label: 'Massa (m)',
      min: 0.5, max: 8.0, step: 0.5, value: state.mass, unit: ' kg',
      onChange: (v) => { state.mass = v; },
    });

    addSlider(controlsEl, {
      label: 'Constante da Mola (k)',
      min: 5, max: 80, step: 1, value: state.k, unit: ' N/m',
      onChange: (v) => { state.k = v; },
    });

    addSlider(controlsEl, {
      label: 'Comprimento do Pêndulo (L)',
      min: 0.4, max: 2.5, step: 0.1, value: state.L, unit: ' m',
      onChange: (v) => { state.L = v; },
    });

    addSlider(controlsEl, {
      label: 'Gravidade (g)',
      min: 1.6, max: 20, step: 0.2, value: state.g, unit: ' m/s²',
      onChange: (v) => { state.g = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar projeção MCU (Massa-Mola)',
      checked: state.showMCU,
      onChange: (v) => { state.showMCU = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar v(t) e a(t) no osciloscópio',
      checked: state.showVA,
      onChange: (v) => { state.showVA = v; },
    });

    addFormulaBox(controlsEl, [
      'Mola: T = 2π·√(m / k)  (independe de g!)',
      'Pêndulo: T = 2π·√(L / g)  (independe de m!)',
      'Arraste o bloco ou o pêndulo direto no canvas!'
    ]);

    const getPendBobPos = () => {
      const pxLen = 78 + state.L * 82;
      return { x: pivotX + Math.sin(state.theta) * pxLen, y: pivotY + Math.cos(state.theta) * pxLen, pxLen };
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'spring') {
        const bx = eqX + state.A * Math.cos(state.phase);
        if (Math.abs(mx - bx) < 42 && Math.abs(my - springY) < 38) {
          state.dragging = true;
        }
      } else {
        const bob = getPendBobPos();
        if (Math.hypot(mx - bob.x, my - bob.y) < 36) {
          state.dragging = true;
          state.omegaP = 0;
        }
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'spring') {
        const dx = Math.max(-116, Math.min(116, mx - eqX));
        state.A = Math.max(12, Math.abs(dx));
        state.phase = dx >= 0 ? 0 : Math.PI;
        state.history = [];
      } else {
        const ang = Math.atan2(mx - pivotX, Math.max(20, my - pivotY));
        state.theta = Math.max(-1.05, Math.min(1.05, ang)); // +-60 deg
        state.theta0 = state.theta;
        state.omegaP = 0;
        state.history = [];
      }
    };
    const onUp = () => { state.dragging = false; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    function update(dt) {
      if (state.mode === 'spring') {
        const omega = Math.sqrt(state.k / state.mass);
        if (state.playing && !state.dragging) {
          state.phase += omega * dt;
        }
        const aM = state.A / 100;
        const x = aM * Math.cos(state.phase);
        const v = -aM * omega * Math.sin(state.phase);
        const a = -omega * omega * x;
        const T = (2 * Math.PI) / omega;

        if (state.playing && !state.dragging) {
          state.history.push({ x: x / Math.max(0.01, aM), v: v / Math.max(0.01, aM * omega), a: a / Math.max(0.01, aM * omega * omega) });
          if (state.history.length > 220) state.history.shift();
        }

        setTelemetry(telemetryEl, [
          ['T (Mola)', `${T.toFixed(2)} s`],
          ['f / ω', `${(1 / T).toFixed(2)} Hz / ${omega.toFixed(2)} rad/s`],
          ['x', `${x.toFixed(2)} m`],
          ['v', `${v.toFixed(2)} m/s`],
          ['a', `${a.toFixed(2)} m/s²`],
        ]);
      } else {
        // RK4 integration for exact nonlinear pendulum θ'' = -(g/L)*sin(θ)
        const fAcc = (th) => -(state.g / state.L) * Math.sin(th);
        if (state.playing && !state.dragging) {
          const sub = 6, hDt = dt / sub;
          for (let i = 0; i < sub; i++) {
            const k1v = fAcc(state.theta);
            const k1x = state.omegaP;
            const k2v = fAcc(state.theta + 0.5 * hDt * k1x);
            const k2x = state.omegaP + 0.5 * hDt * k1v;
            const k3v = fAcc(state.theta + 0.5 * hDt * k2x);
            const k3x = state.omegaP + 0.5 * hDt * k2v;
            const k4v = fAcc(state.theta + hDt * k3x);
            const k4x = state.omegaP + hDt * k3v;
            state.theta += (hDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
            state.omegaP += (hDt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
          }
        }
        const omega0 = Math.sqrt(state.g / state.L);
        const T = 2 * Math.PI * Math.sqrt(state.L / state.g);
        const thMax = Math.max(0.1, Math.abs(state.theta0));
        const alpha = fAcc(state.theta);

        if (state.playing && !state.dragging) {
          state.history.push({
            x: state.theta / thMax,
            v: state.omegaP / (thMax * omega0),
            a: alpha / (thMax * omega0 * omega0),
          });
          if (state.history.length > 220) state.history.shift();
        }

        const deg = (state.theta * 180) / Math.PI;
        setTelemetry(telemetryEl, [
          ['T (peq. θ)', `${T.toFixed(2)} s`],
          ['θ', `${deg.toFixed(1)}°`],
          ['v tang.', `${(state.omegaP * state.L).toFixed(2)} m/s`],
          ['α', `${alpha.toFixed(2)} rad/s²`],
          ['Obs.', Math.abs((state.theta0 * 180) / Math.PI) > 15 ? 'θ₀ > 15° (não-linear)' : 'Regime MHS (θ ≤ 15°)'],
        ]);
      }
    }

    function drawSpringAndMCU() {
      const wallX = 48;
      const bx = eqX + state.A * Math.cos(state.phase);

      // Wall & frictionless rail
      ctx.fillStyle = '#334155';
      ctx.fillRect(wallX - 16, springY - 46, 16, 92);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wallX, springY + 26); ctx.lineTo(eqX + 165, springY + 26);
      ctx.stroke();

      // Equilibrium x = 0 dashed vertical line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(eqX, springY - 46); ctx.lineTo(eqX, state.showMCU ? mcuCy + state.A + 20 : springY + 46);
      ctx.stroke();
      ctx.setLineDash([]);

      // Helical Spring Coil
      const springEnd = bx - 26;
      const coils = 12;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(wallX, springY);
      for (let i = 1; i < coils; i++) {
        const px = wallX + (i / coils) * (springEnd - wallX);
        const py = springY + (i % 2 === 0 ? -13 : 13);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(springEnd, springY);
      ctx.stroke();

      // Draggable Mass Block
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx - 26, springY - 24, 52, 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${state.mass}kg`, bx, springY + 4);

      // Restoring Force Fel = -k*x (red) & Velocity v (green) with crisp labels
      const dx = bx - eqX;
      if (Math.abs(dx) > 4) {
        drawArrow(ctx, bx, springY - 34, bx - dx * 0.55, springY - 34, '#f87171', 2.4);
        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.fillText('F_el', bx - dx * 0.55, springY - 42);
      }
      const vDir = -Math.sin(state.phase);
      if (Math.abs(vDir) > 0.08) {
        drawArrow(ctx, bx, springY + 38, bx + vDir * 55, springY + 38, '#34d399', 2.4);
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.fillText('v⃗', bx + vDir * 62, springY + 41);
      }

      // Synchronized MCU Reference Circle below!
      if (state.showMCU) {
        const r = state.A;
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mcuCx, mcuCy, r, 0, Math.PI * 2);
        ctx.stroke();

        const mx = mcuCx + r * Math.cos(state.phase);
        const my = mcuCy - r * Math.sin(state.phase);

        // Radius vector & projection line straight up to the oscillating block!
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.6)';
        ctx.beginPath(); ctx.moveTo(mcuCx, mcuCy); ctx.lineTo(mx, my); ctx.stroke();

        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(bx, springY + 24); ctx.stroke();
        ctx.setLineDash([]);

        drawSphere3D(ctx, mx, my, 8, '#fef08a', '#fbbf24', '#854d0e', '');
        ctx.fillStyle = '#a5b4fc';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Projeção MCU: x(t) = A·cos(ωt)', mcuCx, mcuCy + r + 22);
      }
    }

    function drawPendulum() {
      const bob = getPendBobPos();

      // Ceiling support
      ctx.fillStyle = '#334155';
      ctx.fillRect(pivotX - 55, pivotY - 12, 110, 12);

      // Vertical dashed equilibrium
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(pivotX, pivotY + bob.pxLen + 25); ctx.stroke();
      ctx.setLineDash([]);

      // Arc guide
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, bob.pxLen, Math.PI / 2 - Math.abs(state.theta0), Math.PI / 2 + Math.abs(state.theta0));
      ctx.stroke();

      // String
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(bob.x, bob.y); ctx.stroke();

      // Tangential velocity vector
      const vScale = 42;
      const vx = Math.cos(state.theta) * state.omegaP * vScale;
      const vy = -Math.sin(state.theta) * state.omegaP * vScale;
      if (Math.hypot(vx, vy) > 4) drawArrow(ctx, bob.x, bob.y, bob.x + vx, bob.y + vy, '#34d399', 2.4);

      // Draggable 3D Bob
      const rBob = 14 + state.mass * 1.4;
      drawSphere3D(ctx, bob.x, bob.y, rBob, '#bae6fd', '#38bdf8', '#0369a1', '');
      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Arraste a esfera para mudar θ₀!', pivotX, 34);
    }

    function drawOscilloscopeAndEnergy() {
      const ox = 465, oy = 48, ow = 350, oh = 248;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(ox, oy, ow, oh, 10); ctx.fill(); ctx.stroke();

      const midY = oy + oh / 2 + 6;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath(); ctx.moveTo(ox + 10, midY); ctx.lineTo(ox + ow - 10, midY); ctx.stroke();

      const plotCurve = (key, color, width) => {
        if (state.history.length < 2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        state.history.forEach((pt, idx) => {
          const px = ox + 12 + (idx / 220) * (ow - 24);
          const py = midY - Math.max(-1.1, Math.min(1.1, pt[key])) * (oh * 0.36);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      };

      if (state.showVA) {
        plotCurve('a', 'rgba(248, 113, 113, 0.78)', 1.8);
        plotCurve('v', 'rgba(52, 211, 153, 0.85)', 2.0);
      }
      plotCurve('x', '#38bdf8', 2.6);

      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8'; ctx.fillText('— x(t) Posição', ox + 14, oy + 20);
      if (state.showVA) {
        ctx.fillStyle = '#34d399'; ctx.fillText('— v(t) (+90°)', ox + 122, oy + 20);
        ctx.fillStyle = '#f87171'; ctx.fillText('— a(t) (+180°)', ox + 228, oy + 20);
      }

      // Live Kinetic vs Potential Energy Bars below oscilloscope!
      const ex = 465, ey = 316, ew = 350, eh = 132;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.beginPath(); ctx.roundRect(ex, ey, ew, eh, 10); ctx.fill(); ctx.stroke();

      let epFrac = 0, ecFrac = 0;
      if (state.mode === 'spring') {
        epFrac = Math.cos(state.phase) ** 2;
        ecFrac = Math.sin(state.phase) ** 2;
      } else {
        const hMax = Math.max(1e-4, 1 - Math.cos(state.theta0));
        epFrac = Math.min(1, (1 - Math.cos(state.theta)) / hMax);
        ecFrac = Math.max(0, 1 - epFrac);
      }

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText('Troca Contínua de Energia (Emec = cte)', ex + 14, ey + 24);

      const barW = ew - 108;
      const drawBar = (y, lbl, frac, col) => {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText(lbl, ex + 14, y + 13);
        ctx.fillStyle = '#070b16';
        ctx.fillRect(ex + 88, y, barW, 18);
        ctx.fillStyle = col;
        ctx.fillRect(ex + 88, y, barW * frac, 18);
      };
      drawBar(ey + 40, 'Ep (Pot.)', epFrac, '#818cf8');
      drawBar(ey + 68, 'Ec (Cin.)', ecFrac, '#34d399');
      drawBar(ey + 96, 'Emec', 1.0, '#38bdf8');
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      if (state.mode === 'spring') drawSpringAndMCU();
      else drawPendulum();
      drawOscilloscopeAndEnergy();
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    return { update, draw, destroy };
  },
};
