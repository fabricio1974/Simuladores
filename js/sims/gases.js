import { addSlider, addSelect, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const gasesSim = {
  id: 'gases',
  year: 2,
  yearLabel: '2º Ano • Termologia',
  cap: 'Caps. 8 e 9 — Gases Perfeitos e Termodinâmica',
  title: 'Gases Perfeitos (Clapeyron e Transformações)',
  desc: 'Observe as partículas do gás ideal no cilindro e o gráfico P × V em tempo real nas transformações isotérmica, isobárica e isocórica.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'free', // free, isothermal, isobaric, isochoric
      n: 1.0, // mols
      T: 300, // Kelvin
      V: 10.0, // Liters
      R: 0.082, // atm·L/(mol·K)
      particles: [],
      pvHistory: [],
    };

    const getP = () => (state.n * state.R * state.T) / state.V;

    const initParticles = (count = 55) => {
      state.particles = [];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        state.particles.push({
          x: Math.random(),
          y: Math.random(),
          vx: Math.cos(angle),
          vy: Math.sin(angle),
        });
      }
    };
    initParticles();

    const clearBtn = document.createElement('button');
    clearBtn.className = 'btn';
    clearBtn.textContent = 'Limpar Gráfico P×V';
    clearBtn.onclick = () => { state.pvHistory = []; };
    actionsEl.appendChild(clearBtn);

    addSelect(controlsEl, {
      label: 'Transformação',
      value: state.mode,
      options: [
        { value: 'free', label: 'Livre (P = nRT/V)' },
        { value: 'isothermal', label: 'Isotérmica (T constante)' },
        { value: 'isobaric', label: 'Isobárica (P constante)' },
        { value: 'isochoric', label: 'Isocórica (V constante)' },
      ],
      onChange: (v) => { state.mode = v; }
    });

    const tSlider = addSlider(controlsEl, {
      label: 'Temperatura (T)',
      min: 150, max: 600, step: 10, value: state.T, unit: ' K',
      onChange: (v) => {
        if (state.mode === 'isothermal') return;
        const oldP = getP();
        state.T = v;
        if (state.mode === 'isobaric') {
          state.V = Math.min(20, Math.max(4, (state.n * state.R * state.T) / oldP));
          vSlider.value = state.V;
          vSlider.previousElementSibling.querySelector('.val').textContent = `${state.V.toFixed(1)} L`;
        }
        recordPV();
      }
    });

    const vSlider = addSlider(controlsEl, {
      label: 'Volume (V)',
      min: 4, max: 20, step: 0.5, value: state.V, unit: ' L',
      onChange: (v) => {
        if (state.mode === 'isochoric') return;
        const oldP = getP();
        state.V = v;
        if (state.mode === 'isobaric') {
          state.T = Math.min(600, Math.max(150, (oldP * state.V) / (state.n * state.R)));
          tSlider.value = state.T;
          tSlider.previousElementSibling.querySelector('.val').textContent = `${Math.round(state.T)} K`;
        }
        recordPV();
      }
    });

    addSlider(controlsEl, {
      label: 'Quantidade de gás (n)',
      min: 0.5, max: 2.5, step: 0.1, value: state.n, unit: ' mol',
      onChange: (v) => { state.n = v; recordPV(); }
    });

    addFormulaBox(controlsEl, [
      'P·V = n·R·T',
      'R = 0,082 atm·L/(mol·K)',
      'Ec média ∝ T'
    ]);

    function recordPV() {
      state.pvHistory.push({ V: state.V, P: getP() });
      if (state.pvHistory.length > 150) state.pvHistory.shift();
    }
    recordPV();

    function update(dt) {
      const speedScale = Math.sqrt(state.T / 300) * 0.45;
      for (const p of state.particles) {
        p.x += p.vx * speedScale * dt;
        p.y += p.vy * speedScale * dt;
        if (p.x < 0.03) { p.x = 0.03; p.vx = Math.abs(p.vx); }
        if (p.x > 0.97) { p.x = 0.97; p.vx = -Math.abs(p.vx); }
        if (p.y < 0.03) { p.y = 0.03; p.vy = Math.abs(p.vy); }
        if (p.y > 0.97) { p.y = 0.97; p.vy = -Math.abs(p.vy); }
      }

      const P = getP();
      setTelemetry(telemetryEl, [
        ['P', `${P.toFixed(2)} atm`],
        ['V', `${state.V.toFixed(1)} L`],
        ['T', `${Math.round(state.T)} K (${Math.round(state.T - 273)} °C)`],
        ['n', `${state.n.toFixed(1)} mol`],
      ]);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, canvas.width, canvas.height, 40);

      // Cylinder on the left
      const cylX = 70;
      const cylY = 60;
      const cylW = 240;
      const maxH = 360;
      const gasH = (state.V / 20) * maxH;
      const pistonY = cylY + maxH - gasH;

      // Cylinder walls
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.strokeRect(cylX, cylY, cylW, maxH);

      // Gas region
      const tempRatio = (state.T - 150) / 450;
      ctx.fillStyle = `rgba(${Math.round(56 + tempRatio * 190)}, ${Math.round(189 - tempRatio * 100)}, ${Math.round(248 - tempRatio * 180)}, 0.14)`;
      ctx.fillRect(cylX + 2, pistonY, cylW - 4, gasH - 2);

      // Piston
      ctx.fillStyle = '#475569';
      ctx.fillRect(cylX + 2, pistonY - 14, cylW - 4, 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cylX + cylW / 2 - 8, cylY - 25, 16, pistonY - cylY + 11);

      // Particles
      const pColor = state.T > 420 ? '#f87171' : state.T > 280 ? '#fbbf24' : '#38bdf8';
      ctx.fillStyle = pColor;
      for (const p of state.particles) {
        const px = cylX + 6 + p.x * (cylW - 12);
        const py = pistonY + 6 + p.y * (gasH - 12);
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // P x V Chart on the right
      const gx = 390;
      const gy = 60;
      const gw = 390;
      const gh = 340;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.85)';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx, gy, gw, gh);

      ctx.fillStyle = '#e8eefc';
      ctx.font = '13px Inter, sans-serif';
      ctx.fillText('Diagrama P × V', gx + 12, gy + 24);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('P (atm)', gx + 10, gy + 44);
      ctx.fillText('V (L)', gx + gw - 45, gy + gh - 10);

      // Plot history
      const maxP = 15;
      const mapX = (v) => gx + 30 + ((v - 2) / 20) * (gw - 50);
      const mapY = (p) => gy + gh - 25 - (Math.min(maxP, p) / maxP) * (gh - 55);

      if (state.pvHistory.length > 1) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        state.pvHistory.forEach((pt, idx) => {
          const x = mapX(pt.V);
          const y = mapY(pt.P);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }

      // Current point
      const cx = mapX(state.V);
      const cy = mapY(getP());
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    return { update, draw, destroy() {} };
  }
};
