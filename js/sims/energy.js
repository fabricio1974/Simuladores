import { addSlider, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const energySim = {
  id: 'energy',
  year: 1,
  yearLabel: '1º Ano • Mecânica',
  cap: 'Cap. 15 — Energia e Conservação',
  title: 'Conservação da Energia Mecânica',
  desc: 'Observe a transformação entre Energia Potencial Gravitacional (Ep) e Energia Cinética (Ec) em uma pista parabólica, com ou sem atrito.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mass: 2,
      g: 9.8,
      h0: 8, // meters
      mu: 0.0,
      playing: true,
      x: -8, // horizontal coordinate in meters [-10, 10]
      vx: 0,
      eDiss: 0,
    };

    // Track shape: y(x) = 0.08 * x^2 (so at x = +-10, y = 8m)
    const yOfX = (x) => 0.08 * x * x;
    const slopeOfX = (x) => 0.16 * x; // dy/dx

    const resetBall = () => {
      state.x = -Math.sqrt(state.h0 / 0.08);
      state.vx = 0;
      state.eDiss = 0;
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn primary';
    resetBtn.textContent = 'Soltar';
    resetBtn.onclick = resetBall;

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };
    actionsEl.append(resetBtn, pauseBtn);

    addSlider(controlsEl, {
      label: 'Altura inicial (h₀)',
      min: 2, max: 10, step: 0.5, value: state.h0, unit: ' m',
      onChange: (v) => { state.h0 = v; resetBall(); }
    });
    addSlider(controlsEl, {
      label: 'Massa (m)',
      min: 1, max: 10, step: 0.5, value: state.mass, unit: ' kg',
      onChange: (v) => { state.mass = v; resetBall(); }
    });
    addSlider(controlsEl, {
      label: 'Atrito (μ)',
      min: 0, max: 0.25, step: 0.01, value: state.mu, unit: '',
      onChange: (v) => { state.mu = v; }
    });
    addSlider(controlsEl, {
      label: 'Gravidade (g)',
      min: 1.6, max: 20, step: 0.2, value: state.g, unit: ' m/s²',
      onChange: (v) => { state.g = v; resetBall(); }
    });
    addFormulaBox(controlsEl, [
      'Ep = m·g·h',
      'Ec = ½·m·v²',
      'Emec = Ep + Ec'
    ]);

    resetBall();

    function update(dt) {
      if (state.playing) {
        const subSteps = 6;
        const hDt = dt / subSteps;
        for (let i = 0; i < subSteps; i++) {
          const dy = slopeOfX(state.x);
          const theta = Math.atan(dy);
          const sinT = Math.sin(theta);
          const cosT = Math.cos(theta);

          // Tangential acceleration along track
          const vTang = state.vx / cosT;
          let aTang = -state.g * sinT;
          if (state.mu > 0 && Math.abs(vTang) > 0.005) {
            aTang -= Math.sign(vTang) * state.mu * state.g * cosT;
          }
          const vTangNew = vTang + aTang * hDt;
          const ds = vTangNew * hDt;
          state.x += ds * cosT;
          state.vx = vTangNew * cosT;

          if (state.mu > 0) {
            state.eDiss += state.mu * state.mass * state.g * cosT * Math.abs(ds);
          }
        }
      }

      const h = yOfX(state.x);
      const dy = slopeOfX(state.x);
      const v = Math.abs(state.vx / Math.cos(Math.atan(dy)));
      const ep = state.mass * state.g * h;
      const ec = 0.5 * state.mass * v * v;
      const emec = ep + ec;

      setTelemetry(telemetryEl, [
        ['h', `${h.toFixed(2)} m`],
        ['v', `${v.toFixed(2)} m/s`],
        ['Ep', `${ep.toFixed(1)} J`],
        ['Ec', `${ec.toFixed(1)} J`],
        ['Emec', `${emec.toFixed(1)} J`],
      ]);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, canvas.width, canvas.height, 40);

      const cx = canvas.width * 0.45;
      const groundY = canvas.height - 60;
      const scaleX = 28;
      const scaleY = 32;

      // Draw parabolic track
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = -11.5; x <= 11.5; x += 0.2) {
        const px = cx + x * scaleX;
        const py = groundY - yOfX(x) * scaleY;
        if (x === -11.5) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Ball
      const bx = cx + state.x * scaleX;
      const by = groundY - yOfX(state.x) * scaleY;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(bx, by - 10, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Energy Bar Chart on the right
      const h = yOfX(state.x);
      const dy = slopeOfX(state.x);
      const v = Math.abs(state.vx / Math.cos(Math.atan(dy)));
      const ep = state.mass * state.g * h;
      const ec = 0.5 * state.mass * v * v;
      const eTotal = state.mass * state.g * state.h0;

      const chartX = canvas.width - 190;
      const chartY = 60;
      const chartH = 260;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.85)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1;
      ctx.fillRect(chartX - 15, chartY - 30, 180, chartH + 65);
      ctx.strokeRect(chartX - 15, chartY - 30, 180, chartH + 65);

      const bars = [
        { label: 'Ep', val: ep, color: '#818cf8' },
        { label: 'Ec', val: ec, color: '#34d399' },
        { label: 'Emec', val: ep + ec, color: '#38bdf8' },
        { label: 'Ediss', val: Math.min(eTotal, state.eDiss), color: '#f87171' },
      ];

      bars.forEach((b, i) => {
        const bxPos = chartX + i * 40;
        const bh = Math.min(chartH, (b.val / Math.max(1, eTotal)) * chartH);
        ctx.fillStyle = b.color;
        ctx.fillRect(bxPos, chartY + chartH - bh, 24, bh);
        ctx.fillStyle = '#e8eefc';
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.label, bxPos + 12, chartY + chartH + 18);
      });
    }

    return { update, draw, destroy() {} };
  }
};
