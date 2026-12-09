import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';
import { drawSphere3D } from '../engine3d.js';

const TRACKS = {
  parabola: { y: (x) => 0.085 * x * x, dy: (x) => 0.17 * x, minX: -10.5, maxX: 10.5 },
  coaster: { y: (x) => 0.0022 * Math.pow(x, 4) - 0.145 * x * x + 4.0, dy: (x) => 0.0088 * Math.pow(x, 3) - 0.29 * x, minX: -10.2, maxX: 10.2 },
  ramp: { y: (x) => (x < -1 ? 0.12 * (x + 1) * (x + 1) : x > 5 ? 0.22 * (x - 5) * (x - 5) : 0), dy: (x) => (x < -1 ? 0.24 * (x + 1) : x > 5 ? 0.44 * (x - 5) : 0), minX: -10.0, maxX: 10.2 },
};

export const energySim = {
  id: 'energy',
  year: 1,
  yearLabel: '1º Ano • Mecânica',
  cap: 'Cap. 15 — Conservação e Dissipação da Energia Mecânica',
  title: 'Energia Mecânica: Montanha-Russa, Looping e Dissipação',
  desc: 'Solte a esfera na Montanha-Russa com Looping (cai da pista se faltar velocidade!), Parábola ou Rampa. Separe dissipação em Energia Térmica e Sonora e acompanhe os gráficos ao vivo.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;
    const cx = W * 0.42, groundY = H - 62, scaleX = 27, scaleY = 33;

    const state = {
      trackKey: 'looping', // 'looping' | 'coaster' | 'parabola' | 'ramp'
      mass: 2,
      g: 9.8,
      h0: 8.5,
      muThermal: 0.0, // friction -> thermal energy
      soundLoss: 0.0, // vibration/noise -> sound energy
      playing: true,
      x: -9.0,
      vTang: 0,
      // Looping state: 'approach' | 'loop' | 'exit' | 'detached'
      loopPhase: 'approach',
      loopTheta: -Math.PI / 2, // bottom of loop
      loopR: 2.8, // meters (v_min at top requires h0 >= 2.5 * R = 7.0 m without friction!)
      // Detached free-fall state
      fx: 0, fy: 0, fvx: 0, fvy: 0,
      eTotalRef: 0,
      eThermal: 0,
      eSound: 0,
      trail: [],
      chartHist: [],
      tSim: 0,
      dragging: false,
    };

    const resetFromH0 = () => {
      state.eThermal = 0;
      state.eSound = 0;
      state.trail = [];
      state.chartHist = [];
      state.tSim = 0;
      state.loopPhase = 'approach';
      state.loopTheta = -Math.PI / 2;
      if (state.trackKey === 'looping') {
        state.x = -Math.sqrt(state.h0 / 0.14) - 2.0;
        state.x = Math.max(-10.5, state.x);
        state.vTang = 0;
      } else {
        const tr = TRACKS[state.trackKey];
        let bestX = tr.minX, bestDiff = Infinity;
        for (let x = tr.minX; x <= -0.5; x += 0.05) {
          const d = Math.abs(tr.y(x) - state.h0);
          if (d < bestDiff) { bestDiff = d; bestX = x; }
        }
        state.x = bestX;
        state.vTang = 0;
        state.h0 = tr.y(state.x);
      }
      state.eTotalRef = state.mass * state.g * state.h0;
      state.playing = true;
      syncPlay();
    };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn btn-primary';
    const syncPlay = () => { pauseBtn.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    pauseBtn.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn';
    resetBtn.textContent = '↺ Soltar Novamente';
    resetBtn.onclick = resetFromH0;
    actionsEl.append(pauseBtn, resetBtn);

    addButtonGroup(controlsEl, {
      label: 'Pista',
      columns: 2,
      value: state.trackKey,
      options: [
        { value: 'looping', label: '🎢 Looping' },
        { value: 'coaster', label: '⛰️ Montanha' },
        { value: 'parabola', label: '🥣 Parábola' },
        { value: 'ramp', label: '📐 Rampa' },
      ],
      onChange: (k) => { state.trackKey = k; resetFromH0(); },
    });
    addSlider(controlsEl, { label: 'Altura inicial (h₀)', min: 2.0, max: 10.5, step: 0.5, value: state.h0, unit: ' m', onChange: (v) => { state.h0 = v; resetFromH0(); } });
    addSlider(controlsEl, { label: 'Massa (m)', min: 1, max: 10, step: 0.5, value: state.mass, unit: ' kg', onChange: (v) => { state.mass = v; resetFromH0(); } });
    addSlider(controlsEl, { label: 'Atrito → E. Térmica', min: 0, max: 0.30, step: 0.02, value: state.muThermal, format: (v) => `μ = ${v.toFixed(2)}`, onChange: (v) => { state.muThermal = v; } });
    addSlider(controlsEl, { label: 'Ruído → E. Sonora', min: 0, max: 0.20, step: 0.02, value: state.soundLoss, format: (v) => `${Math.round(v * 100)}%`, onChange: (v) => { state.soundLoss = v; } });
    addFormulaBox(controlsEl, [
      { tex: 'E_{\\text{total}} = E_c + E_p + E_{\\text{térm}} + E_{\\text{son}} = \\text{constante}' },
      { tex: 'E_c = \\tfrac{1}{2} m v^2 \\quad|\\quad E_p = m g h' },
      { tex: '\\text{Looping sem cair: } h_0 \\ge 2{,}5\\,R \\text{ (ou } N \\ge 0\\text{)}' },
    ]);

    resetFromH0();

    // Register custom graduated Energy Chart in the global Graphical Analysis tab!
    window.__fisicaLabChart?.setCustom({
      draw(cctx, cw, ch, drawAxes) {
        if (state.chartHist.length < 2) {
          cctx.fillStyle = '#94a3b8'; cctx.font = '12px Inter, sans-serif'; cctx.textAlign = 'center';
          cctx.fillText('Aguardando movimento para plotar E_c, E_p, E_térm e E_son...', cw / 2, ch / 2);
          return;
        }
        const tMin = state.chartHist[0].t;
        const tMax = Math.max(tMin + 2, state.chartHist[state.chartHist.length - 1].t);
        const eMax = Math.max(10, state.eTotalRef * 1.12);
        const { px, py } = drawAxes(cctx, {
          x: 6, y: 6, w: cw - 12, h: ch - 12,
          xLabel: 'Tempo (s)', yLabel: 'Energia (J): Ec [verde] • Ep [ciano] • Térm [laranja] • Son [roxo]',
          xMin: tMin, xMax: tMax, yMin: 0, yMax: eMax, xTicks: 6, yTicks: 4,
        });
        const series = [
          ['ec', '#34d399'], ['ep', '#38bdf8'], ['et', '#f97316'], ['es', '#c084fc'],
        ];
        series.forEach(([key, col]) => {
          cctx.strokeStyle = col; cctx.lineWidth = 2.2; cctx.beginPath();
          state.chartHist.forEach((pt, idx) => {
            const sx = px(pt.t), sy = py(pt[key]);
            if (idx === 0) cctx.moveTo(sx, sy); else cctx.lineTo(sx, sy);
          });
          cctx.stroke();
        });
      },
    });

    const loopCenterX = 1.5; // meters
    const approachY = (x) => (x < -2 ? 0.14 * (x + 2) * (x + 2) : 0);
    const approachDy = (x) => (x < -2 ? 0.28 * (x + 2) : 0);

    function currentPosMeters() {
      if (state.loopPhase === 'detached') return { x: state.fx, y: state.fy };
      if (state.trackKey === 'looping') {
        if (state.loopPhase === 'loop') {
          return {
            x: loopCenterX + Math.cos(state.loopTheta) * state.loopR,
            y: state.loopR + Math.sin(state.loopTheta) * state.loopR,
          };
        }
        return { x: state.x, y: approachY(state.x) };
      }
      return { x: state.x, y: TRACKS[state.trackKey].y(state.x) };
    }

    let histAcc = 0;

    return {
      update(dt) {
        if (!state.playing) return;
        const sub = 6, sdt = dt / sub;
        for (let s = 0; s < sub; s++) {
          if (state.loopPhase === 'detached') {
            state.fvy -= state.g * sdt;
            state.fx += state.fvx * sdt;
            state.fy += state.fvy * sdt;
            if (state.fy <= 0) {
              state.fy = 0;
              if (Math.abs(state.fvy) > 0.8) {
                const keBefore = 0.5 * state.mass * (state.fvy * state.fvy);
                state.fvy = -state.fvy * 0.45;
                state.fvx *= 0.78;
                const lost = keBefore * 0.79;
                state.eSound += lost * 0.4;
                state.eThermal += lost * 0.6;
              } else {
                state.fvy = 0; state.fvx *= 0.92;
              }
            }
          } else if (state.trackKey === 'looping') {
            if (state.loopPhase === 'approach') {
              const dy = approachDy(state.x);
              const sinT = dy / Math.sqrt(1 + dy * dy);
              const cosT = 1 / Math.sqrt(1 + dy * dy);
              const aGrav = -state.g * sinT;
              const sgn = state.vTang >= 0 ? 1 : -1;
              const aLoss = (state.muThermal + state.soundLoss * 0.6) * state.g * cosT;
              const aNet = aGrav - (Math.abs(state.vTang) > 0.05 ? sgn * aLoss : 0);
              const ds = Math.abs(state.vTang * sdt);
              state.eThermal += state.mass * state.muThermal * state.g * cosT * ds;
              state.eSound += state.mass * state.soundLoss * 0.6 * state.g * cosT * ds;
              state.vTang += aNet * sdt;
              state.x += state.vTang * cosT * sdt;
              if (state.x >= loopCenterX && state.vTang > 0) {
                state.loopPhase = 'loop';
                state.loopTheta = -Math.PI / 2;
              }
            } else if (state.loopPhase === 'loop') {
              const R = state.loopR;
              const aTang = -state.g * Math.cos(state.loopTheta);
              const aLoss = (state.muThermal + state.soundLoss * 0.6) * state.g;
              const ds = Math.abs(state.vTang * sdt);
              state.eThermal += state.mass * state.muThermal * state.g * ds;
              state.eSound += state.mass * state.soundLoss * 0.6 * state.g * ds;
              state.vTang += (aTang - Math.sign(state.vTang) * aLoss) * sdt;
              state.loopTheta += (state.vTang / R) * sdt;

              // REAL NORMAL FORCE CHECK: N = m*(v^2/R - g*sin(theta))! Detaches if N < 0!
              const N = state.mass * ((state.vTang * state.vTang) / R - state.g * Math.sin(state.loopTheta));
              if (N < -0.05 && Math.sin(state.loopTheta) > 0.15) {
                state.loopPhase = 'detached';
                state.fx = loopCenterX + Math.cos(state.loopTheta) * R;
                state.fy = R + Math.sin(state.loopTheta) * R;
                state.fvx = -Math.sin(state.loopTheta) * state.vTang;
                state.fvy = Math.cos(state.loopTheta) * state.vTang;
              } else if (state.loopTheta >= Math.PI * 1.5) {
                state.loopPhase = 'exit';
                state.x = loopCenterX;
              }
            } else if (state.loopPhase === 'exit') {
              const aLoss = (state.muThermal + state.soundLoss * 0.6) * state.g;
              const ds = Math.abs(state.vTang * sdt);
              state.eThermal += state.mass * state.muThermal * state.g * ds;
              state.eSound += state.mass * state.soundLoss * 0.6 * state.g * ds;
              state.vTang = Math.max(0, state.vTang - aLoss * sdt);
              state.x += state.vTang * sdt;
              if (state.x > 11.5) state.vTang = 0;
            }
          } else {
            const tr = TRACKS[state.trackKey];
            const dy = tr.dy(state.x);
            const sinT = dy / Math.sqrt(1 + dy * dy);
            const cosT = 1 / Math.sqrt(1 + dy * dy);
            const aGrav = -state.g * sinT;
            const aLoss = (state.muThermal + state.soundLoss * 0.6) * state.g * cosT;
            const ds = Math.abs(state.vTang * sdt);
            if (Math.abs(state.vTang) > 0.05) {
              state.eThermal += state.mass * state.muThermal * state.g * cosT * ds;
              state.eSound += state.mass * state.soundLoss * 0.6 * state.g * cosT * ds;
            }
            const aNet = aGrav - (Math.abs(state.vTang) > 0.05 ? Math.sign(state.vTang) * aLoss : 0);
            state.vTang += aNet * sdt;
            state.x += state.vTang * cosT * sdt;
            if (state.x < tr.minX) { state.x = tr.minX; state.vTang = Math.abs(state.vTang) * 0.85; }
            if (state.x > tr.maxX) { state.x = tr.maxX; state.vTang = -Math.abs(state.vTang) * 0.85; }
          }
        }

        const pos = currentPosMeters();
        state.trail.push({ x: cx + pos.x * scaleX, y: groundY - pos.y * scaleY });
        if (state.trail.length > 140) state.trail.shift();

        state.tSim += dt;
        histAcc += dt;
        if (histAcc >= 0.06) {
          histAcc = 0;
          const vNow = state.loopPhase === 'detached' ? Math.hypot(state.fvx, state.fvy) : Math.abs(state.vTang);
          const ep = Math.max(0, state.mass * state.g * pos.y);
          const ec = 0.5 * state.mass * vNow * vNow;
          state.chartHist.push({ t: state.tSim, ec, ep, et: state.eThermal, es: state.eSound });
          if (state.chartHist.length > 180) state.chartHist.shift();
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 38);

        // Ground
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, groundY, W, H - groundY);

        // Draw track
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        if (state.trackKey === 'looping') {
          ctx.beginPath();
          for (let x = -10.5; x <= 11.5; x += 0.15) {
            const sx = cx + x * scaleX, sy = groundY - approachY(x) * scaleY;
            if (x === -10.5) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          // Circular loop
          ctx.strokeStyle = '#a855f7';
          ctx.beginPath();
          ctx.arc(cx + loopCenterX * scaleX, groundY - state.loopR * scaleY, state.loopR * scaleY, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const tr = TRACKS[state.trackKey];
          ctx.beginPath();
          for (let x = tr.minX; x <= tr.maxX; x += 0.15) {
            const sx = cx + x * scaleX, sy = groundY - tr.y(x) * scaleY;
            if (x === tr.minX) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }

        // Trail
        if (state.trail.length > 1) {
          ctx.strokeStyle = state.loopPhase === 'detached' ? 'rgba(244, 63, 94, 0.7)' : 'rgba(52, 211, 153, 0.5)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          state.trail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.stroke();
        }

        const pos = currentPosMeters();
        const bx = cx + pos.x * scaleX, by = groundY - pos.y * scaleY;
        drawSphere3D(ctx, bx, by, 12, '#fef08a', state.loopPhase === 'detached' ? '#f43f5e' : '#34d399', '#065f46');

        if (state.loopPhase === 'detached') {
          ctx.fillStyle = '#f43f5e'; ctx.font = 'bold 13px Space Grotesk, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('⚠️ DESCOLOU DA PISTA! (Velocidade insuficiente no topo: N < 0)', W * 0.45, 34);
        }

        // 4-Bar Energy Panel on top-right
        const vNow = state.loopPhase === 'detached' ? Math.hypot(state.fvx, state.fvy) : Math.abs(state.vTang);
        const ep = Math.max(0, state.mass * state.g * pos.y);
        const ec = 0.5 * state.mass * vNow * vNow;
        const eMax = Math.max(10, state.eTotalRef);
        const bars = [
          { lbl: 'Ec', val: ec, col: '#34d399' },
          { lbl: 'Ep', val: ep, col: '#38bdf8' },
          { lbl: 'Térm', val: state.eThermal, col: '#f97316' },
          { lbl: 'Son', val: state.eSound, col: '#c084fc' },
        ];
        const bx0 = W - 188, by0 = 24, bw = 172, bh = 148;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)'; ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(bx0, by0, bw, bh, 8); ctx.fill(); ctx.stroke();
        bars.forEach((b, idx) => {
          const x = bx0 + 14 + idx * 38;
          const hBar = Math.min(96, (b.val / eMax) * 96);
          ctx.fillStyle = b.col;
          ctx.fillRect(x, by0 + 114 - hBar, 24, hBar);
          ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(b.lbl, x + 12, by0 + 132);
        });

        setTelemetry(telemetryEl, [
          ['Ec (Cinética)', `${ec.toFixed(1)} J`],
          ['Ep (Potencial)', `${ep.toFixed(1)} J`],
          ['E. Térmica (Atrito)', `${state.eThermal.toFixed(1)} J`],
          ['E. Sonora (Ruído)', `${state.eSound.toFixed(1)} J`],
          ['Velocidade v', `${vNow.toFixed(2)} m/s`],
        ]);
      },
      destroy() {},
    };
  },
};
