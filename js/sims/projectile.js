import { addSlider, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';

export const projectileSim = {
  id: 'projectile',
  year: 1,
  yearLabel: '1º Ano • Mecânica',
  cap: 'Cap. 9 — Lançamento Horizontal e Oblíquo',
  title: 'Lançamento Oblíquo e Horizontal',
  desc: 'Explore a independência dos movimentos de Galileu: eixo X uniforme (MU) e eixo Y uniformemente variado (MUV).',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      v0: 28,
      angle: 45,
      h0: 0,
      g: 9.8,
      showVectors: true,
      playing: true,
      t: 0,
      trail: [],
      scale: 8.5, // px per meter
      originX: 60,
      groundY: canvas.height - 45,
    };

    const launchBtn = document.createElement('button');
    launchBtn.className = 'btn primary';
    launchBtn.textContent = 'Lançar';
    launchBtn.onclick = () => {
      state.t = 0;
      state.trail = [];
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    actionsEl.append(launchBtn, pauseBtn);

    addSlider(controlsEl, {
      label: 'Velocidade inicial (v₀)',
      min: 5, max: 45, step: 1, value: state.v0, unit: ' m/s',
      onChange: (v) => { state.v0 = v; state.t = 0; state.trail = []; }
    });
    addSlider(controlsEl, {
      label: 'Ângulo (θ)',
      min: 0, max: 85, step: 1, value: state.angle, unit: '°',
      onChange: (v) => { state.angle = v; state.t = 0; state.trail = []; }
    });
    addSlider(controlsEl, {
      label: 'Altura inicial (h₀)',
      min: 0, max: 30, step: 1, value: state.h0, unit: ' m',
      onChange: (v) => { state.h0 = v; state.t = 0; state.trail = []; }
    });
    addSlider(controlsEl, {
      label: 'Gravidade (g)',
      min: 1.6, max: 20, step: 0.2, value: state.g, unit: ' m/s²',
      onChange: (v) => { state.g = v; state.t = 0; state.trail = []; }
    });
    addCheckbox(controlsEl, {
      label: 'Mostrar vetores (vₓ, vᵧ, v)',
      checked: state.showVectors,
      onChange: (v) => { state.showVectors = v; }
    });
    addFormulaBox(controlsEl, [
      'x(t) = v₀·cos(θ)·t',
      'y(t) = h₀ + v₀·sen(θ)·t − ½·g·t²',
      'vᵧ(t) = v₀·sen(θ) − g·t'
    ]);

    function update(dt) {
      const rad = (state.angle * Math.PI) / 180;
      const vx = state.v0 * Math.cos(rad);
      const vy0 = state.v0 * Math.sin(rad);

      if (state.playing) {
        const nextT = state.t + dt;
        const yNext = state.h0 + vy0 * nextT - 0.5 * state.g * nextT * nextT;
        if (yNext <= 0 && nextT > 0.02) {
          // Exact landing time
          const disc = vy0 * vy0 + 2 * state.g * state.h0;
          state.t = (vy0 + Math.sqrt(Math.max(0, disc))) / state.g;
          state.playing = false;
          pauseBtn.textContent = 'Continuar';
        } else {
          state.t = nextT;
        }
        const x = vx * state.t;
        const y = Math.max(0, state.h0 + vy0 * state.t - 0.5 * state.g * state.t * state.t);
        state.trail.push({ x, y });
        if (state.trail.length > 600) state.trail.shift();
      }

      const x = vx * state.t;
      const y = Math.max(0, state.h0 + vy0 * state.t - 0.5 * state.g * state.t * state.t);
      const vy = vy0 - state.g * state.t;
      const v = Math.hypot(vx, vy);
      const tFlight = (vy0 + Math.sqrt(vy0 * vy0 + 2 * state.g * state.h0)) / state.g;
      const maxH = state.h0 + (vy0 * vy0) / (2 * state.g);
      const range = vx * tFlight;

      setTelemetry(telemetryEl, [
        ['t', `${state.t.toFixed(2)} s`],
        ['x', `${x.toFixed(1)} m`],
        ['y', `${y.toFixed(1)} m`],
        ['v', `${v.toFixed(1)} m/s`],
        ['H máx', `${maxH.toFixed(1)} m`],
        ['Alcance', `${range.toFixed(1)} m`],
      ]);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, canvas.width, canvas.height, 40);

      // Ground
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, state.groundY, canvas.width, canvas.height - state.groundY);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, state.groundY);
      ctx.lineTo(canvas.width, state.groundY);
      ctx.stroke();

      // Platform if h0 > 0
      if (state.h0 > 0) {
        const platY = state.groundY - state.h0 * state.scale;
        ctx.fillStyle = '#334155';
        ctx.fillRect(state.originX - 24, platY, 34, state.h0 * state.scale);
      }

      // Trail
      if (state.trail.length > 1) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        state.trail.forEach((p, idx) => {
          const px = state.originX + p.x * state.scale;
          const py = state.groundY - p.y * state.scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      const rad = (state.angle * Math.PI) / 180;
      const vx = state.v0 * Math.cos(rad);
      const vy0 = state.v0 * Math.sin(rad);
      const x = vx * state.t;
      const y = Math.max(0, state.h0 + vy0 * state.t - 0.5 * state.g * state.t * state.t);
      const vy = vy0 - state.g * state.t;

      const px = state.originX + x * state.scale;
      const py = state.groundY - y * state.scale;

      // Projectile
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (state.showVectors) {
        const vScale = 2.2;
        drawArrow(ctx, px, py, px + vx * vScale, py, '#34d399', 2);
        drawArrow(ctx, px, py, px, py - vy * vScale, '#f87171', 2);
        drawArrow(ctx, px, py, px + vx * vScale, py - vy * vScale, '#38bdf8', 2.5);
      }
    }

    return { update, draw, destroy() {} };
  }
};
