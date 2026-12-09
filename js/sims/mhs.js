import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';
import { drawGraduatedAxes } from '../charts.js';

export const mhsSim = {
  id: 'mhs',
  year: 2,
  yearLabel: '2º Ano • Oscilações (MHS)',
  cap: 'Cap. 16 — MHS, Pêndulo Simples, MCU e Gráficos Sincronizados',
  title: 'MHS: Massa-Mola, Pêndulo, Tempo Passo a Passo e Gráficos',
  desc: 'Controle o tempo quadro a quadro (±0,05s ou câmera lenta) e acompanhe os gráficos graduados de elongação x(t), velocidade v(t) e aceleração a(t) no MHS.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;

    const state = {
      mode: 'spring', // 'spring' | 'pendulum'
      A: 1.5, // amplitude (m) or rad*0.3
      k: 20, // N/m
      m: 2.0, // kg
      L: 1.5, // pendulum length (m)
      damping: 0.0,
      t: 0,
      timeScale: 1.0,
      playing: true,
      showVel: true,
      showAcc: false,
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Play'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnBack = document.createElement('button');
    btnBack.className = 'btn';
    btnBack.textContent = '⏮ −0,05s';
    btnBack.onclick = () => { state.playing = false; syncPlay(); state.t = Math.max(0, state.t - 0.05); };

    const btnFwd = document.createElement('button');
    btnFwd.className = 'btn';
    btnFwd.textContent = '⏭ +0,05s';
    btnFwd.onclick = () => { state.playing = false; syncPlay(); state.t += 0.05; };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ t=0';
    btnReset.onclick = () => { state.t = 0; };
    actionsEl.append(btnPlay, btnBack, btnFwd, btnReset);

    addButtonGroup(controlsEl, {
      label: 'Sistema Oscilatório',
      value: state.mode,
      columns: 2,
      options: [{ value: 'spring', label: 'Massa-Mola' }, { value: 'pendulum', label: 'Pêndulo Simples' }],
      onChange: (v) => { state.mode = v; state.t = 0; },
    });
    addButtonGroup(controlsEl, {
      label: 'Velocidade do Tempo',
      value: String(state.timeScale),
      columns: 3,
      options: [{ value: '0.25', label: '0,25×' }, { value: '0.5', label: '0,5×' }, { value: '1', label: '1×' }],
      onChange: (v) => { state.timeScale = Number(v); },
    });
    addSlider(controlsEl, { label: 'Amplitude (A)', min: 0.4, max: 2.5, step: 0.1, value: state.A, unit: ' m', onChange: (v) => { state.A = v; } });
    addSlider(controlsEl, { label: 'Constante k (ou Comp. L)', min: 5, max: 60, step: 1, value: state.k, unit: ' N/m', onChange: (v) => { state.k = v; state.L = Math.max(0.4, v / 15); } });
    addSlider(controlsEl, { label: 'Massa (m)', min: 0.5, max: 8, step: 0.5, value: state.m, unit: ' kg', onChange: (v) => { state.m = v; } });
    addSlider(controlsEl, { label: 'Amortecimento (b)', min: 0, max: 0.6, step: 0.05, value: state.damping, onChange: (v) => { state.damping = v; } });
    addCheckbox(controlsEl, { label: 'Plotar Velocidade v(t) [verde]', checked: state.showVel, onChange: (v) => { state.showVel = v; } });
    addCheckbox(controlsEl, { label: 'Plotar Aceleração a(t) [rosa]', checked: state.showAcc, onChange: (v) => { state.showAcc = v; } });
    addFormulaBox(controlsEl, [
      { tex: 'x(t) = A \\cos(\\omega t) \\quad|\\quad T_{\\text{mola}} = 2\\pi\\sqrt{\\frac{m}{k}}' },
      { tex: 'T_{\\text{pêndulo}} = 2\\pi\\sqrt{\\frac{L}{g}} \\quad|\\quad a = -\\omega^2 x' },
    ]);

    const getOmega = () => state.mode === 'spring' ? Math.sqrt(state.k / state.m) : Math.sqrt(9.8 / state.L);
    const evalMHS = (t) => {
      const w = getOmega();
      const env = Math.exp(-state.damping * t);
      const x = state.A * env * Math.cos(w * t);
      const v = -state.A * w * env * Math.sin(w * t);
      const a = -w * w * x;
      return { x, v, a, w, T: (2 * Math.PI) / w };
    };

    return {
      update(dt) {
        if (state.playing) state.t += dt * state.timeScale;
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 38);

        const cur = evalMHS(state.t);

        // Top half: Spring-Mass or Pendulum visual
        if (state.mode === 'spring') {
          const wallX = 72, eqX = W * 0.52, midY = 128;
          const bx = eqX + cur.x * 86;

          ctx.fillStyle = '#334155'; ctx.fillRect(wallX - 18, midY - 48, 18, 96);
          // Equilibrium line
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(eqX, midY - 52); ctx.lineTo(eqX, midY + 52); ctx.stroke();
          ctx.setLineDash([]);

          // Zigzag spring
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.6; ctx.beginPath();
          const coils = 14;
          for (let i = 0; i <= coils; i++) {
            const sx = wallX + (i / coils) * (bx - 28 - wallX);
            const sy = midY + (i === 0 || i === coils ? 0 : (i % 2 === 0 ? -15 : 15));
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          // Mass block
          ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.roundRect(bx - 28, midY - 26, 56, 52, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${state.m}kg`, bx, midY);

          if (Math.abs(cur.v) > 0.1) drawArrow(ctx, bx, midY - 36, bx + Math.max(-90, Math.min(90, cur.v * 14)), midY - 36, '#34d399', 2.4);
          if (Math.abs(cur.a) > 0.2) drawArrow(ctx, bx, midY + 36, bx + Math.max(-90, Math.min(90, cur.a * 4.5)), midY + 36, '#f43f5e', 2.4);
        } else {
          const pivX = W * 0.5, pivY = 34, lenPx = 155;
          const th = (cur.x / 2.5) * 0.55;
          const bx = pivX + Math.sin(th) * lenPx, by = pivY + Math.cos(th) * lenPx;
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(pivX, pivY); ctx.lineTo(bx, by); ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
        }

        // Bottom half: Crisp Graduated Time Graph (x(t), v(t), a(t))
        const winSpan = Math.max(6, cur.T * 3);
        const tStart = Math.max(0, state.t - winSpan * 0.72);
        const tEnd = tStart + winSpan;
        const yRange = Math.max(state.A * 1.3, state.showVel ? state.A * cur.w * 1.15 : 1);

        const { px, py } = drawGraduatedAxes(ctx, {
          x: 28, y: 230, w: W - 56, h: H - 256,
          xLabel: `Tempo t (s)   |   Período T = ${cur.T.toFixed(2)} s`,
          yLabel: `x(t) [ciano]${state.showVel ? ' • v(t) [verde]' : ''}${state.showAcc ? ' • a(t) [rosa]' : ''}`,
          xMin: tStart, xMax: tEnd, yMin: -yRange, yMax: yRange,
          xTicks: 6, yTicks: 4,
        });

        const plotFn = (fn, col, lw = 2.4) => {
          ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
          for (let i = 0; i <= 140; i++) {
            const tt = tStart + (i / 140) * winSpan;
            const val = Math.max(-yRange, Math.min(yRange, fn(tt)));
            if (i === 0) ctx.moveTo(px(tt), py(val)); else ctx.lineTo(px(tt), py(val));
          }
          ctx.stroke();
        };

        plotFn((tt) => evalMHS(tt).x, '#38bdf8', 2.8);
        if (state.showVel) plotFn((tt) => evalMHS(tt).v, '#34d399', 2.0);
        if (state.showAcc) plotFn((tt) => evalMHS(tt).a, '#f43f5e', 1.8);

        // Current time marker line & dot
        const tx = px(state.t);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx, 248); ctx.lineTo(tx, H - 56); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(tx, py(cur.x), 5.5, 0, Math.PI * 2); ctx.fill();

        setTelemetry(telemetryEl, [
          ['Tempo t', `${state.t.toFixed(2)} s`],
          ['Posição x(t)', `${cur.x.toFixed(2)} m`],
          ['Velocidade v(t)', `${cur.v.toFixed(2)} m/s`],
          ['Aceleração a(t)', `${cur.a.toFixed(2)} m/s²`],
          ['Período T / Freq f', `${cur.T.toFixed(2)} s / ${(1 / cur.T).toFixed(2)} Hz`],
        ]);
      },
      destroy() {},
    };
  },
};
