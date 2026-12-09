import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';
import { drawGraduatedAxes } from '../charts.js';

export const gasesSim = {
  id: 'gases',
  year: 2,
  yearLabel: '2º Ano • Termologia',
  cap: 'Caps. 8 e 9 — Gases Perfeitos, Travas (P/V/T) e 1ª Lei',
  title: 'Gases Perfeitos: Travas (🔒 P, V, T) e Gráficos',
  desc: 'Trave Pressão, Volume, Temperatura ou Calor (Adiabática) com um clique, arraste o êmbolo ou aqueça o gás e escolha qual gráfico graduado observar (P×V, V×T ou P×T).',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;
    const R = 0.0821; // atm·L / (mol·K)

    const state = {
      lock: 'T', // 'P' (isobaric) | 'V' (isochoric) | 'T' (isothermal) | 'Q' (adiabatic)
      graphMode: 'PV', // 'PV' | 'VT' | 'PT'
      n: 1.0,
      T: 300, // K (150..600)
      V: 24.6, // L (8..48)
      P: 1.0, // atm
      gamma: 1.4,
      adiabConst: 1.0 * Math.pow(24.6, 1.4),
      trail: [],
      dragging: false,
      particles: Array.from({ length: 48 }, () => ({
        x: Math.random(), y: Math.random(),
        vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2,
      })),
    };

    const syncP = () => { state.P = (state.n * R * state.T) / Math.max(4, state.V); };
    syncP();

    const recordTrail = () => {
      state.trail.push({ P: state.P, V: state.V, T: state.T });
      if (state.trail.length > 160) state.trail.shift();
    };
    recordTrail();

    const btnHeat = document.createElement('button');
    btnHeat.className = 'btn btn-primary';
    btnHeat.textContent = '🔥 Aquecer (+40 K)';
    btnHeat.onclick = () => applyTempChange(state.T + 40);

    const btnCool = document.createElement('button');
    btnCool.className = 'btn';
    btnCool.textContent = '❄️ Resfriar (−40 K)';
    btnCool.onclick = () => applyTempChange(state.T - 40);

    const btnClear = document.createElement('button');
    btnClear.className = 'btn';
    btnClear.textContent = '↺ Limpar Rastro';
    btnClear.onclick = () => { state.trail = [{ P: state.P, V: state.V, T: state.T }]; };
    actionsEl.append(btnHeat, btnCool, btnClear);

    function applyTempChange(newT) {
      if (state.lock === 'T') return; // Temperature locked!
      const clampedT = Math.max(150, Math.min(600, newT));
      if (state.lock === 'P') {
        const oldP = state.P;
        state.T = clampedT;
        state.V = Math.max(8, Math.min(48, (state.n * R * state.T) / Math.max(0.2, oldP)));
        syncP();
      } else if (state.lock === 'V') {
        state.T = clampedT;
        syncP();
      } else if (state.lock === 'Q') {
        // Adiabatic: T * V^(gamma-1) = const
        const ratio = state.T / clampedT;
        state.T = clampedT;
        state.V = Math.max(8, Math.min(48, state.V * Math.pow(ratio, 1 / (state.gamma - 1))));
        syncP();
      }
      recordTrail();
    }

    function applyVolChange(newV) {
      if (state.lock === 'V') return; // Volume locked!
      const clampedV = Math.max(8, Math.min(48, newV));
      if (state.lock === 'T') {
        state.V = clampedV;
        syncP();
      } else if (state.lock === 'P') {
        const oldP = state.P;
        state.V = clampedV;
        state.T = Math.max(150, Math.min(600, (oldP * state.V) / (state.n * R)));
        syncP();
      } else if (state.lock === 'Q') {
        const ratio = state.V / clampedV;
        state.V = clampedV;
        state.T = Math.max(150, Math.min(600, state.T * Math.pow(ratio, state.gamma - 1)));
        syncP();
      }
      recordTrail();
    }

    addButtonGroup(controlsEl, {
      label: 'Travar Grandeza (Transformação)',
      value: state.lock,
      columns: 2,
      options: [
        { value: 'T', label: '🔒 T (Isotérmica)' },
        { value: 'P', label: '🔒 P (Isobárica)' },
        { value: 'V', label: '🔒 V (Isocórica)' },
        { value: 'Q', label: '🔒 Q=0 (Adiabática)' },
      ],
      onChange: (v) => {
        state.lock = v;
        state.adiabConst = state.P * Math.pow(state.V, state.gamma);
        state.trail = [{ P: state.P, V: state.V, T: state.T }];
      },
    });
    addButtonGroup(controlsEl, {
      label: 'Gráfico Exibido',
      value: state.graphMode,
      columns: 3,
      options: [
        { value: 'PV', label: 'P × V' },
        { value: 'VT', label: 'V × T' },
        { value: 'PT', label: 'P × T' },
      ],
      onChange: (v) => { state.graphMode = v; },
    });
    addSlider(controlsEl, { label: 'Volume do Êmbolo (V)', min: 8, max: 48, step: 0.5, value: state.V, unit: ' L', onChange: (v) => applyVolChange(v) });
    addSlider(controlsEl, { label: 'Temperatura (T)', min: 150, max: 600, step: 5, value: state.T, unit: ' K', onChange: (v) => applyTempChange(v) });
    addFormulaBox(controlsEl, [
      { tex: 'P \\cdot V = n \\cdot R \\cdot T \\quad (\\text{Clapeyron})' },
      { tex: '\\Delta U = Q - W \\quad (\\text{1ª Lei da Termodinâmica})' },
      'Arraste o êmbolo no cilindro à esquerda ou clique em Aquecer/Resfriar!',
    ]);

    const cylX = 56, cylW = 210, cylBot = H - 72, cylMaxH = 310;
    const pistonY = () => cylBot - ((state.V - 4) / 48) * cylMaxH;

    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };
    const onDown = (e) => {
      if (state.lock === 'V') return;
      const p = getPointer(e);
      if (p.x >= cylX - 10 && p.x <= cylX + cylW + 10 && Math.abs(p.y - pistonY()) < 26) state.dragging = true;
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const p = getPointer(e);
      const frac = Math.max(0.08, Math.min(0.92, (cylBot - p.y) / cylMaxH));
      applyVolChange(4 + frac * 48);
    };
    const onUp = () => { state.dragging = false; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    return {
      update(dt) {
        const spd = Math.sqrt(state.T / 300) * 0.9;
        for (const pt of state.particles) {
          pt.x += pt.vx * spd * dt;
          pt.y += pt.vy * spd * dt;
          if (pt.x < 0.04 || pt.x > 0.96) { pt.vx = -pt.vx; pt.x = Math.max(0.04, Math.min(0.96, pt.x)); }
          if (pt.y < 0.04 || pt.y > 0.96) { pt.vy = -pt.vy; pt.y = Math.max(0.04, Math.min(0.96, pt.y)); }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 38);

        // Cylinder & Piston on Left
        const py = pistonY();
        const gasH = cylBot - py;
        ctx.fillStyle = state.T > 380 ? 'rgba(239, 68, 68, 0.16)' : state.T < 240 ? 'rgba(56, 189, 248, 0.18)' : 'rgba(148, 163, 184, 0.12)';
        ctx.fillRect(cylX, py, cylW, gasH);

        // Gas molecules
        const pCol = state.T > 380 ? '#f87171' : state.T < 240 ? '#38bdf8' : '#fbbf24';
        ctx.fillStyle = pCol;
        for (const pt of state.particles) {
          ctx.beginPath();
          ctx.arc(cylX + pt.x * cylW, py + pt.y * gasH, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cylinder walls
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cylX, cylBot - cylMaxH - 18); ctx.lineTo(cylX, cylBot);
        ctx.lineTo(cylX + cylW, cylBot); ctx.lineTo(cylX + cylW, cylBot - cylMaxH - 18);
        ctx.stroke();

        // Movable / Locked Piston
        ctx.fillStyle = state.lock === 'V' ? '#475569' : '#38bdf8';
        ctx.fillRect(cylX + 2, py - 14, cylW - 4, 14);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(state.lock === 'V' ? '🔒 VOLUME TRAVADO' : '↕ ARRASTE ÊMBOLO', cylX + cylW / 2, py - 4);
        if (state.lock !== 'V') drawHandle(ctx, cylX + cylW / 2, py - 24, state.dragging, '#38bdf8', 6);

        // Graduated Graph on Right (P×V, V×T, or P×T)
        const gx = 308, gy = 40, gw = W - 334, gh = H - 82;
        let cfg;
        if (state.graphMode === 'PV') cfg = { xLabel: 'Volume V (L)', yLabel: 'Pressão P (atm)', xMin: 0, xMax: 52, yMin: 0, yMax: 5.5, getX: (s) => s.V, getY: (s) => s.P };
        else if (state.graphMode === 'VT') cfg = { xLabel: 'Temperatura T (K)', yLabel: 'Volume V (L)', xMin: 100, xMax: 650, yMin: 0, yMax: 52, getX: (s) => s.T, getY: (s) => s.V };
        else cfg = { xLabel: 'Temperatura T (K)', yLabel: 'Pressão P (atm)', xMin: 100, xMax: 650, yMin: 0, yMax: 5.5, getX: (s) => s.T, getY: (s) => s.P };

        const { px, py: pgy } = drawGraduatedAxes(ctx, {
          x: gx, y: gy, w: gw, h: gh,
          xLabel: cfg.xLabel, yLabel: cfg.yLabel,
          xMin: cfg.xMin, xMax: cfg.xMax, yMin: cfg.yMin, yMax: cfg.yMax,
          xTicks: 5, yTicks: 5,
        });

        // Draw transformation trail
        if (state.trail.length > 1) {
          ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.8; ctx.beginPath();
          state.trail.forEach((pt, i) => {
            const sx = px(cfg.getX(pt)), sy = pgy(Math.min(cfg.yMax, cfg.getY(pt)));
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          });
          ctx.stroke();
        }
        // Current state dot
        ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px(cfg.getX(state)), pgy(Math.min(cfg.yMax, cfg.getY(state))), 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        setTelemetry(telemetryEl, [
          ['Pressão P', `${state.P.toFixed(2)} atm`],
          ['Volume V', `${state.V.toFixed(1)} L`],
          ['Temperatura T', `${state.T.toFixed(0)} K (${(state.T - 273).toFixed(0)} °C)`],
          ['Trava Ativa', state.lock === 'T' ? '🔒 Isotérmica' : state.lock === 'P' ? '🔒 Isobárica' : state.lock === 'V' ? '🔒 Isocórica' : '🔒 Adiabática'],
        ]);
      },
      destroy() {
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      },
    };
  },
};
