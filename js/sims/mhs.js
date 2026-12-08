import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';
import { drawSphere3D } from '../engine3d.js';

export const mhsSim = {
  id: 'mhs',
  year: 2,
  yearLabel: '2º Ano • Oscilações (MHS)',
  cap: 'Cap. 16 — MHS Ideal, Amortecido, Pêndulo e MCU',
  title: 'MHS: Massa-Mola, Pêndulo, Amortecimento e MCU',
  desc: 'Puxe o bloco na mola ou o pêndulo, teste na Lua (g = 1,6) para ver qual sistema depende de g, e ative o amortecimento b para observar a queda de energia no osciloscópio!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'spring', // 'spring' | 'pendulum'
      mass: 2.0,      // kg
      k: 24,          // N/m
      L: 1.4,         // m
      g: 9.8,         // m/s^2
      damping: 0.0,   // b (0..1.5)
      timeScale: 1.0,
      simT: 0,
      // Spring dynamic RK4 state (meters)
      x0: 1.05,
      xS: 1.05,
      vS: 0,
      phaseMCU: 0,
      // Pendulum dynamic RK4 state (rad)
      theta: 0.45,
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
      state.xS = state.x0;
      state.vS = 0;
      state.phaseMCU = state.x0 >= 0 ? 0 : Math.PI;
      state.theta = state.theta0;
      state.omegaP = 0;
      state.simT = 0;
      state.history = [];
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn primary';
    resetBtn.textContent = '↻ Reiniciar';
    resetBtn.onclick = resetOsc;

    const moonBtn = document.createElement('button');
    moonBtn.className = 'btn';
    moonBtn.textContent = '🌙 Testar na Lua (g=1,6)';
    moonBtn.onclick = () => {
      const onMoon = state.g < 3.0;
      state.g = onMoon ? 9.8 : 1.6;
      gSlider.setDisplayValue(state.g);
      moonBtn.textContent = onMoon ? '🌙 Testar na Lua (g=1,6)' : '🌍 Voltar à Terra (g=9,8)';
    };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };
    actionsEl.append(resetBtn, moonBtn, pauseBtn);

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

    const gSlider = addSlider(controlsEl, {
      label: 'Gravidade (g)',
      min: 1.6, max: 20, step: 0.2, value: state.g, unit: ' m/s²',
      onChange: (v) => {
        state.g = v;
        moonBtn.textContent = v < 3.0 ? '🌍 Voltar à Terra (g=9,8)' : '🌙 Testar na Lua (g=1,6)';
      },
    });

    addSlider(controlsEl, {
      label: 'Amortecimento (b)',
      min: 0.0, max: 1.5, step: 0.05, value: state.damping, unit: '',
      onChange: (v) => { state.damping = v; },
    });

    addButtonGroup(controlsEl, {
      label: 'Velocidade (Câmera Lenta)',
      columns: 3,
      value: '1',
      options: [
        { value: '0.25', label: '0,25×' },
        { value: '0.5', label: '0,5×' },
        { value: '1', label: '1× Real' },
      ],
      onChange: (v) => { state.timeScale = parseFloat(v); },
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
      'Amortecido: F = −k·x − b·v (Emec decai!)'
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
        const bx = eqX + state.xS * 100;
        if (Math.abs(mx - bx) < 42 && Math.abs(my - springY) < 38) {
          state.dragging = true;
          state.vS = 0;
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
        state.xS = (Math.abs(dx) < 12 ? (dx >= 0 ? 12 : -12) : dx) / 100;
        state.x0 = state.xS;
        state.vS = 0;
        state.phaseMCU = state.xS >= 0 ? 0 : Math.PI;
        state.simT = 0;
        state.history = [];
      } else {
        const ang = Math.atan2(mx - pivotX, Math.max(20, my - pivotY));
        state.theta = Math.max(-1.05, Math.min(1.05, ang));
        state.theta0 = state.theta;
        state.omegaP = 0;
        state.simT = 0;
        state.history = [];
      }
    };
    const onUp = () => { state.dragging = false; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function rk4Step(x, v, dt, accFn) {
      const k1v = accFn(x, v), k1x = v;
      const k2v = accFn(x + 0.5 * dt * k1x, v + 0.5 * dt * k1v), k2x = v + 0.5 * dt * k1v;
      const k3v = accFn(x + 0.5 * dt * k2x, v + 0.5 * dt * k2v), k3x = v + 0.5 * dt * k2v;
      const k4v = accFn(x + dt * k3x, v + dt * k3v), k4x = v + dt * k3v;
      return {
        x: x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
        v: v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v),
      };
    }

    function update(dt) {
      const bEff = state.damping * 2.4;
      const effDt = dt * state.timeScale;
      if (state.mode === 'spring') {
        const omega0 = Math.sqrt(state.k / state.mass);
        const accFn = (x, v) => -(state.k / state.mass) * x - (bEff / state.mass) * v;
        if (state.playing && !state.dragging) {
          const sub = 6, hDt = effDt / sub;
          for (let i = 0; i < sub; i++) {
            const nxt = rk4Step(state.xS, state.vS, hDt, accFn);
            state.xS = nxt.x;
            state.vS = nxt.v;
          }
          state.phaseMCU += omega0 * effDt;
          state.simT += effDt;
        }
        const aNow = accFn(state.xS, state.vS);
        const T = (2 * Math.PI) / omega0;
        const aRef = Math.max(0.1, Math.abs(state.x0));

        if (state.playing && !state.dragging) {
          state.history.push({
            t: state.simT,
            x: state.xS / aRef,
            v: state.vS / (aRef * omega0),
            a: aNow / (aRef * omega0 * omega0),
          });
          if (state.history.length > 220) state.history.shift();
        }

        const zeta = bEff / (2 * Math.sqrt(state.k * state.mass));
        const regime = state.damping === 0 ? 'MHS Ideal' : zeta < 0.95 ? 'Subamortecido' : 'Crítico/Super.';
        setTelemetry(telemetryEl, [
          ['T (Mola)', `${T.toFixed(2)} s`],
          ['Regime', regime],
          ['x / v', `${state.xS.toFixed(2)}m / ${state.vS.toFixed(2)}m/s`],
          ['a', `${aNow.toFixed(2)} m/s²`],
          ['g atual', `${state.g.toFixed(1)} m/s² (não muda T!)`],
        ]);
      } else {
        const omega0 = Math.sqrt(state.g / state.L);
        const accFn = (th, w) => -(state.g / state.L) * Math.sin(th) - (bEff / state.mass) * w;
        if (state.playing && !state.dragging) {
          const sub = 6, hDt = effDt / sub;
          for (let i = 0; i < sub; i++) {
            const nxt = rk4Step(state.theta, state.omegaP, hDt, accFn);
            state.theta = nxt.x;
            state.omegaP = nxt.v;
          }
          state.simT += effDt;
        }
        const T = 2 * Math.PI * Math.sqrt(state.L / state.g);
        const thMax = Math.max(0.1, Math.abs(state.theta0));
        const alpha = accFn(state.theta, state.omegaP);

        if (state.playing && !state.dragging) {
          state.history.push({
            t: state.simT,
            x: state.theta / thMax,
            v: state.omegaP / (thMax * omega0),
            a: alpha / (thMax * omega0 * omega0),
          });
          if (state.history.length > 220) state.history.shift();
        }

        const zetaP = bEff / (2 * state.mass * omega0);
        const regime = state.damping === 0 ? 'MHS Ideal' : zetaP < 0.95 ? 'Subamortecido' : 'Crítico/Super.';
        setTelemetry(telemetryEl, [
          ['T (Pêndulo)', `${T.toFixed(2)} s`],
          ['Regime', regime],
          ['θ', `${((state.theta * 180) / Math.PI).toFixed(1)}°`],
          ['v tang.', `${(state.omegaP * state.L).toFixed(2)} m/s`],
          ['g atual', `${state.g.toFixed(1)} m/s²`],
        ]);
      }
    }

    function drawSpringAndMCU() {
      const wallX = 48;
      const bx = eqX + state.xS * 100;

      ctx.fillStyle = '#334155';
      ctx.fillRect(wallX - 16, springY - 46, 16, 92);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wallX, springY + 26); ctx.lineTo(eqX + 165, springY + 26);
      ctx.stroke();

      const aPx = Math.min(116, Math.abs(state.x0) * 100);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(eqX, springY - 46); ctx.lineTo(eqX, state.showMCU ? mcuCy + aPx + 20 : springY + 46);
      ctx.stroke();
      ctx.setLineDash([]);

      // Helical Spring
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

      // Block
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(bx - 26, springY - 24, 52, 48, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${state.mass}kg`, bx, springY + 4);

      const dx = bx - eqX;
      if (Math.abs(dx) > 4) {
        drawArrow(ctx, bx, springY - 34, bx - dx * 0.55, springY - 34, '#f87171', 2.4);
        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.fillText('F_el', bx - dx * 0.55, springY - 42);
      }
      if (Math.abs(state.vS) > 0.08) {
        const vPx = Math.max(-68, Math.min(68, state.vS * 20));
        drawArrow(ctx, bx, springY + 38, bx + vPx, springY + 38, '#34d399', 2.4);
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.fillText('v', bx + vPx + Math.sign(vPx) * 8, springY + 41);
      }

      // MCU Reference Circle (shrinks dynamically with current instantaneous amplitude envelope when damped!)
      if (state.showMCU) {
        const omega0 = Math.sqrt(state.k / state.mass);
        const curEnvM = Math.hypot(state.xS, state.vS / omega0);
        const r = Math.min(116, curEnvM * 100);
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(mcuCx, mcuCy, Math.max(4, r), 0, Math.PI * 2); ctx.stroke();

        const mx = eqX + state.xS * 100;
        const my = mcuCy + (state.vS / omega0) * 100;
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
        ctx.fillText(state.damping > 0 ? 'Espiral Amortecida (MCU)' : 'Projeção MCU: x(t) = A·cos(ωt)', mcuCx, mcuCy + aPx + 22);
      }
    }

    function drawPendulum() {
      const bob = getPendBobPos();
      ctx.fillStyle = '#334155';
      ctx.fillRect(pivotX - 55, pivotY - 12, 110, 12);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(pivotX, pivotY + bob.pxLen + 25); ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(bob.x, bob.y); ctx.stroke();

      const vx = Math.cos(state.theta) * state.omegaP * 42;
      const vy = -Math.sin(state.theta) * state.omegaP * 42;
      if (Math.hypot(vx, vy) > 4) drawArrow(ctx, bob.x, bob.y, bob.x + vx, bob.y + vy, '#34d399', 2.4);

      const rBob = 14 + state.mass * 1.4;
      drawSphere3D(ctx, bob.x, bob.y, rBob, '#bae6fd', '#38bdf8', '#0369a1', '');
      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Pêndulo (g = ${state.g.toFixed(1)} m/s²) — Arraste a esfera!`, pivotX, 34);
    }

    function drawOscilloscopeAndEnergy() {
      const ox = 465, oy = 48, ow = 350, oh = 248;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(ox, oy, ow, oh, 10); ctx.fill(); ctx.stroke();

      const midY = oy + oh / 2 + 8;
      const ampH = oh * 0.35;
      const plotX0 = ox + 32;
      const plotW = ow - 44;

      // Guides & labels for +A, 0, -A
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      for (const [val, lbl] of [[1, '+A'], [0, '0'], [-1, '−A']]) {
        const gy = midY - val * ampH;
        ctx.strokeStyle = val === 0 ? 'rgba(148, 163, 184, 0.28)' : 'rgba(148, 163, 184, 0.14)';
        ctx.setLineDash(val === 0 ? [] : [4, 4]);
        ctx.beginPath(); ctx.moveTo(plotX0, gy); ctx.lineTo(plotX0 + plotW, gy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(lbl, plotX0 - 5, gy + 4);
      }

      const plotCurve = (key, color, width) => {
        if (state.history.length < 2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        state.history.forEach((pt, idx) => {
          const px = plotX0 + (idx / 220) * plotW;
          const py = midY - Math.max(-1.1, Math.min(1.1, pt[key])) * ampH;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      };

      // Exponential damping envelope +-exp(-bEff*t / 2m) when b > 0!
      if (state.damping > 0 && state.history.length > 2) {
        const bEff = state.damping * 2.4;
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.6;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          state.history.forEach((pt, idx) => {
            const env = Math.exp(-(bEff * (pt.t || 0)) / (2 * state.mass));
            const px = plotX0 + (idx / 220) * plotW;
            const py = midY - sgn * env * ampH;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
        }
        ctx.restore();
      }

      if (state.showVA) {
        plotCurve('a', 'rgba(248, 113, 113, 0.78)', 1.8);
        plotCurve('v', 'rgba(52, 211, 153, 0.85)', 2.0);
      }
      plotCurve('x', '#38bdf8', 2.6);

      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8'; ctx.fillText('— x(t)', ox + 14, oy + 20);
      if (state.showVA) {
        ctx.fillStyle = '#34d399'; ctx.fillText('— v(t)', ox + 78, oy + 20);
        ctx.fillStyle = '#f87171'; ctx.fillText('— a(t)', ox + 142, oy + 20);
      }
      if (state.damping > 0) {
        ctx.fillStyle = '#fbbf24'; ctx.fillText('-- e^(-bt/2m)', ox + 210, oy + 20);
      }

      // Real Mechanical Energy Bars (showing decay when damping b > 0!)
      const ex = 465, ey = 316, ew = 350, eh = 132;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.beginPath(); ctx.roundRect(ex, ey, ew, eh, 10); ctx.fill(); ctx.stroke();

      let epFrac = 0, ecFrac = 0;
      if (state.mode === 'spring') {
        const eMax = Math.max(1e-4, 0.5 * state.k * state.x0 * state.x0);
        epFrac = Math.min(1, (0.5 * state.k * state.xS * state.xS) / eMax);
        ecFrac = Math.min(1, (0.5 * state.mass * state.vS * state.vS) / eMax);
      } else {
        const eMax = Math.max(1e-4, state.mass * state.g * state.L * (1 - Math.cos(state.theta0)));
        epFrac = Math.min(1, (state.mass * state.g * state.L * (1 - Math.cos(state.theta))) / eMax);
        ecFrac = Math.min(1, (0.5 * state.mass * Math.pow(state.omegaP * state.L, 2)) / eMax);
      }
      const emecFrac = Math.min(1, epFrac + ecFrac);

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText(state.damping > 0 ? 'Energia Mecânica (decaindo c/ atrito)' : 'Troca Contínua de Energia (Emec = cte)', ex + 14, ey + 24);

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
      drawBar(ey + 96, 'Emec', emecFrac, '#38bdf8');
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
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
