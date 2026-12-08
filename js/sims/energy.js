import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';
import { drawSphere3D } from '../engine3d.js';

const TRACKS = {
  parabola: {
    y: (x) => 0.085 * x * x,
    dy: (x) => 0.17 * x,
    minX: -10.5, maxX: 10.5,
  },
  coaster: {
    // Double valley with central hill at x = 0 (height ~4.2m)!
    y: (x) => 0.0022 * Math.pow(x, 4) - 0.145 * x * x + 4.0,
    dy: (x) => 0.0088 * Math.pow(x, 3) - 0.29 * x,
    minX: -10.2, maxX: 10.2,
  },
  ramp: {
    // Smooth ramp descending to flat floor + uphill brake on right
    y: (x) => (x < -1 ? 0.12 * (x + 1) * (x + 1) : x > 5 ? 0.22 * (x - 5) * (x - 5) : 0),
    dy: (x) => (x < -1 ? 0.24 * (x + 1) : x > 5 ? 0.44 * (x - 5) : 0),
    minX: -10.0, maxX: 10.2,
  },
};

export const energySim = {
  id: 'energy',
  year: 1,
  yearLabel: '1º Ano • Mecânica',
  cap: 'Cap. 15 — Conservação da Energia Mecânica',
  title: 'Energia Mecânica: Pista Interativa e Atrito',
  desc: 'Arraste a esfera para qualquer ponto da pista (Parábola, Montanha-Russa ou Rampa) e observe a conservação exata de Emec = Ep + Ec ou a dissipação por atrito!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      trackKey: 'coaster',
      mass: 2,
      g: 9.8,
      h0: 7.5,
      mu: 0.0,
      playing: true,
      dragging: false,
      x: -8.8,
      vTang: 0,
      eTotalRef: 0,
      eDiss: 0,
      timeScale: 1,
      showTrail: true,
      trail: [],
    };

    const cx = canvas.width * 0.41;
    const groundY = canvas.height - 62;
    const scaleX = 27;
    const scaleY = 33;

    const getTrack = () => TRACKS[state.trackKey];

    const placeAtX = (xVal) => {
      const tr = getTrack();
      state.x = Math.max(tr.minX, Math.min(tr.maxX, xVal));
      state.vTang = 0;
      state.h0 = tr.y(state.x);
      state.eTotalRef = state.mass * state.g * state.h0;
      state.eDiss = 0;
      state.trail = [];
      h0Slider.setDisplayValue(Math.min(10, Math.max(1, Number(state.h0.toFixed(1)))));
    };

    const resetFromH0 = () => {
      const tr = getTrack();
      // Find leftmost x matching desired h0
      let bestX = tr.minX;
      let bestDiff = Infinity;
      for (let x = tr.minX; x <= -0.5; x += 0.05) {
        const d = Math.abs(tr.y(x) - state.h0);
        if (d < bestDiff) { bestDiff = d; bestX = x; }
      }
      state.x = bestX;
      state.vTang = 0;
      state.h0 = tr.y(state.x);
      state.eTotalRef = state.mass * state.g * state.h0;
      state.eDiss = 0;
      state.trail = [];
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn primary';
    resetBtn.textContent = '↻ Soltar Novamente';
    resetBtn.onclick = resetFromH0;

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };
    actionsEl.append(resetBtn, pauseBtn);

    addButtonGroup(controlsEl, {
      label: 'Formato da Pista',
      columns: 3,
      value: state.trackKey,
      options: [
        { value: 'parabola', label: 'Parábola' },
        { value: 'coaster', label: 'Montanha' },
        { value: 'ramp', label: 'Rampa' },
      ],
      onChange: (k) => { state.trackKey = k; resetFromH0(); },
    });

    const h0Slider = addSlider(controlsEl, {
      label: 'Altura inicial (h₀)',
      min: 1.5, max: 10, step: 0.5, value: state.h0, unit: ' m',
      onChange: (v) => { state.h0 = v; resetFromH0(); },
    });
    addSlider(controlsEl, {
      label: 'Massa (m)',
      min: 1, max: 10, step: 0.5, value: state.mass, unit: ' kg',
      onChange: (v) => { state.mass = v; resetFromH0(); },
    });
    addSlider(controlsEl, {
      label: 'Atrito (μ)',
      min: 0, max: 0.25, step: 0.01, value: state.mu, unit: '',
      onChange: (v) => { state.mu = v; },
    });
    addSlider(controlsEl, {
      label: 'Gravidade (g)',
      min: 1.6, max: 20, step: 0.2, value: state.g, unit: ' m/s²',
      onChange: (v) => { state.g = v; resetFromH0(); },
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
      label: 'Rastro de velocidade (ciano→vermelho)',
      checked: state.showTrail,
      onChange: (v) => { state.showTrail = v; },
    });
    addFormulaBox(controlsEl, [
      'Ep = m·g·h   |   Ec = ½·m·v²',
      'Emec = Ep + Ec = E_total − Ediss',
      'Arraste a esfera diretamente sobre a pista!'
    ]);

    const getBallScreenPos = () => {
      const tr = getTrack();
      const bx = cx + state.x * scaleX;
      const by = groundY - tr.y(state.x) * scaleY;
      // Normal vector perpendicular to track surface
      const dyPx = -tr.dy(state.x) * (scaleY / scaleX);
      const len = Math.hypot(1, dyPx) || 1;
      const nx = dyPx / len;
      const ny = -1 / len;
      return { x: bx + nx * 12, y: by + ny * 12 };
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const bp = getBallScreenPos();
      if (Math.hypot(mx - bp.x, my - bp.y) < 32 || mx < canvas.width - 210) {
        state.dragging = true;
        placeAtX((mx - cx) / scaleX);
      }
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      placeAtX((mx - cx) / scaleX);
    };
    const onUp = () => {
      if (state.dragging) {
        state.dragging = false;
        state.playing = true;
        pauseBtn.textContent = 'Pausar';
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    resetFromH0();

    function update(dt) {
      const tr = getTrack();

      if (state.playing && !state.dragging) {
        const sub = 10;
        const hDt = (dt * state.timeScale) / sub;
        for (let i = 0; i < sub; i++) {
          // RK2 Midpoint integrator along curved track
          const evalAcc = (xPos, vT) => {
            const theta = Math.atan(tr.dy(xPos));
            const sinT = Math.sin(theta);
            const cosT = Math.cos(theta);
            let aT = -state.g * sinT;
            if (state.mu > 0) {
              if (Math.abs(vT) > 0.015) {
                aT -= Math.sign(vT) * state.mu * state.g * cosT;
              } else if (Math.abs(sinT) <= state.mu * cosT) {
                return { aT: 0, dx: 0, staticStop: true, cosT };
              }
            }
            return { aT, dx: vT * cosT, staticStop: false, cosT };
          };

          const k1 = evalAcc(state.x, state.vTang);
          if (k1.staticStop) {
            state.vTang = 0;
            break;
          }
          const xMid = state.x + k1.dx * hDt * 0.5;
          const vMid = state.vTang + k1.aT * hDt * 0.5;
          const k2 = evalAcc(xMid, vMid);

          const ds = vMid * hDt;
          state.x = Math.max(tr.minX, Math.min(tr.maxX, state.x + k2.dx * hDt));
          state.vTang += k2.aT * hDt;

          if (state.mu === 0) {
            // Exact energy projection to prevent any floating-point drift when conservative
            const epNow = state.mass * state.g * tr.y(state.x);
            const ecExact = Math.max(0, state.eTotalRef - epNow);
            state.vTang = Math.sign(state.vTang || -tr.dy(state.x)) * Math.sqrt((2 * ecExact) / state.mass);
          } else {
            state.eDiss = Math.min(state.eTotalRef, state.eDiss + state.mu * state.mass * state.g * k2.cosT * Math.abs(ds));
          }
        }
        const vMax = Math.sqrt(Math.max(1, 2 * state.g * Math.max(1, state.h0)));
        const bpNow = getBallScreenPos();
        state.trail.push({ x: bpNow.x, y: bpNow.y, vNorm: Math.min(1, Math.abs(state.vTang) / vMax) });
        if (state.trail.length > 38) state.trail.shift();
      }

      const h = tr.y(state.x);
      const v = Math.abs(state.vTang);
      const ep = state.mass * state.g * h;
      const ec = 0.5 * state.mass * v * v;
      const emec = ep + ec;

      setTelemetry(telemetryEl, [
        ['h', `${h.toFixed(2)} m`],
        ['v', `${v.toFixed(2)} m/s`],
        ['Ep', `${ep.toFixed(1)} J`],
        ['Ec', `${ec.toFixed(1)} J`],
        ['Emec', `${emec.toFixed(1)} J`],
        ['Ediss', `${state.eDiss.toFixed(1)} J`],
      ]);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      const tr = getTrack();

      // Reference dashed line for initial height h0
      const yRef = groundY - state.h0 * scaleY;
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(20, yRef);
      ctx.lineTo(w - 220, yRef);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`h₀ = ${state.h0.toFixed(1)} m (limite Emec)`, 26, yRef - 6);
      ctx.restore();

      // Ground baseline
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, groundY);
      ctx.lineTo(w - 220, groundY);
      ctx.stroke();

      // Roller-coaster vertical support pillars under the track
      ctx.save();
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.42)';
      ctx.lineWidth = 2;
      for (const sx of [-9, -6, -3, 0, 3, 6, 9]) {
        const px = cx + sx * scaleX;
        const py = groundY - tr.y(sx) * scaleY;
        if (groundY - py > 6) {
          ctx.beginPath(); ctx.moveTo(px, groundY); ctx.lineTo(px, py + 2); ctx.stroke();
        }
      }
      ctx.restore();

      // Curved Track with metallic inner rail highlight
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = tr.minX; x <= tr.maxX; x += 0.15) {
        const px = cx + x * scaleX;
        const py = groundY - tr.y(x) * scaleY;
        if (x === tr.minX) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Speed-colored trail (cyan slow -> amber medium -> red fast!)
      if (state.showTrail && state.trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 1; i < state.trail.length; i++) {
          const p0 = state.trail[i - 1], p1 = state.trail[i];
          const vn = p1.vNorm;
          const col = vn < 0.5 ? '#38bdf8' : vn < 0.8 ? '#fbbf24' : '#ef4444';
          ctx.strokeStyle = col;
          ctx.globalAlpha = (i / state.trail.length) * 0.82;
          ctx.lineWidth = 3 + (i / state.trail.length) * 3;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
        ctx.restore();
      }

      // Ball offset cleanly along track normal!
      const bp = getBallScreenPos();
      drawSphere3D(ctx, bp.x, bp.y, 12, '#e0f2fe', '#38bdf8', '#0369a1', '');

      // Energy Bar Chart on the right
      const ep = state.mass * state.g * tr.y(state.x);
      const ec = 0.5 * state.mass * state.vTang * state.vTang;
      const eMax = Math.max(1, state.eTotalRef);

      const chartX = w - 195, chartY = 76, chartH = 252;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.9)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(chartX - 16, chartY - 40, 192, chartH + 80, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Energias (J)', chartX + 80, chartY - 18);

      const bars = [
        { label: 'Ep', val: ep, color: '#818cf8' },
        { label: 'Ec', val: ec, color: '#34d399' },
        { label: 'Emec', val: ep + ec, color: '#38bdf8' },
        { label: 'Ediss', val: state.eDiss, color: '#f87171' },
      ];
      bars.forEach((b, i) => {
        const bx = chartX + i * 42;
        const bh = Math.min(chartH, (b.val / eMax) * chartH);
        const topY = chartY + chartH - bh;
        ctx.fillStyle = b.color;
        ctx.fillRect(bx, topY, 26, bh);
        ctx.fillStyle = b.color;
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.fillText(`${Math.round(b.val)}J`, bx + 13, Math.max(chartY - 3, topY - 5));
        ctx.fillStyle = '#e8eefc';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText(b.label, bx + 13, chartY + chartH + 18);
      });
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
