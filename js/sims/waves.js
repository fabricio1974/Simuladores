import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';
import { drawSphere3D } from '../engine3d.js';

export const wavesSim = {
  id: 'waves',
  year: 2,
  yearLabel: '2º Ano • Ondulatória & Acústica',
  cap: 'Caps. 17 a 19 — Ondas Estacionárias e Interferência 2D',
  title: 'Ondas: Cordas Vibrantes e Interferência 2D',
  desc: 'Puxe a corda vibrante para ajustar a amplitude dos harmônicos (n = 1..6) ou arraste as duas fontes F₁, F₂ e a sonda P no Tanque de Ondas para explorar interferência construtiva e destrutiva!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'string', // 'string' | 'tank'
      // Mode 1: Vibrating String (Taylor & Harmonics)
      harmonic: 3,
      tension: 40, // N
      mu: 0.01,    // kg/m
      L: 1.2,      // m
      ampPx: 75,
      showEnvelope: true,
      // Mode 2: 2D Ripple Tank Interference
      lambda: 56, // px
      f1: { x: 260, y: 175 },
      f2: { x: 260, y: 325 },
      probe: { x: 560, y: 250 },
      dragging: null,
      playing: true,
      t: 0,
      phase: 0,
    };

    // Offscreen low-res buffer for silky-smooth real-time 2D wave interference heatmap!
    const tankBuf = document.createElement('canvas');
    tankBuf.width = 210;
    tankBuf.height = 125;
    const tankCtx = tankBuf.getContext('2d');
    const tankImg = tankCtx.createImageData(tankBuf.width, tankBuf.height);

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };
    actionsEl.appendChild(pauseBtn);

    addButtonGroup(controlsEl, {
      label: 'Experimento Ondulatório',
      columns: 2,
      value: state.mode,
      options: [
        { value: 'string', label: 'Cordas (Harmônicos)' },
        { value: 'tank', label: 'Tanque 2D (F₁ + F₂)' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addSlider(controlsEl, {
      label: 'Harmônico da Corda (n)',
      min: 1, max: 6, step: 1, value: state.harmonic, unit: 'º',
      onChange: (v) => { state.harmonic = v; },
    });

    addSlider(controlsEl, {
      label: 'Tração na Corda (T)',
      min: 10, max: 160, step: 5, value: state.tension, unit: ' N',
      onChange: (v) => { state.tension = v; },
    });

    addSlider(controlsEl, {
      label: 'Densidade Linear (μ)',
      min: 0.005, max: 0.04, step: 0.005, value: state.mu, unit: ' kg/m',
      onChange: (v) => { state.mu = v; },
    });

    addSlider(controlsEl, {
      label: 'Comprimento de Onda (λ 2D)',
      min: 30, max: 100, step: 2, value: state.lambda, unit: ' px',
      onChange: (v) => { state.lambda = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar envoltória, Nós (N) e Ventres (V)',
      checked: state.showEnvelope,
      onChange: (v) => { state.showEnvelope = v; },
    });

    addFormulaBox(controlsEl, [
      'v = √(T / μ)  [Equação de Taylor]',
      'fₙ = n·v / (2L)   |   λₙ = 2L / n',
      'Interferência: Δd = k·λ (Const.) | (k+½)λ (Dest.)'
    ]);

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'string') {
        state.dragging = 'string';
        state.ampPx = Math.max(15, Math.min(130, Math.abs(my - canvas.height / 2)));
      } else {
        if (Math.hypot(mx - state.probe.x, my - state.probe.y) < 22) state.dragging = state.probe;
        else if (Math.hypot(mx - state.f1.x, my - state.f1.y) < 22) state.dragging = state.f1;
        else if (Math.hypot(mx - state.f2.x, my - state.f2.y) < 22) state.dragging = state.f2;
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = Math.max(24, Math.min(canvas.width - 24, (e.clientX - rect.left) * (canvas.width / rect.width)));
      const my = Math.max(24, Math.min(canvas.height - 24, (e.clientY - rect.top) * (canvas.height / rect.height)));
      if (state.dragging === 'string') {
        state.ampPx = Math.max(15, Math.min(130, Math.abs(my - canvas.height / 2)));
      } else {
        state.dragging.x = mx;
        state.dragging.y = my;
      }
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    function update(dt) {
      if (state.playing) {
        state.t += dt;
        const vStr = Math.sqrt(state.tension / state.mu);
        const omega = 3.2 + state.harmonic * vStr * 0.025;
        state.phase += omega * dt;
      }

      if (state.mode === 'string') {
        const v = Math.sqrt(state.tension / state.mu);
        const lambdaM = (2 * state.L) / state.harmonic;
        const freq = (state.harmonic * v) / (2 * state.L);
        setTelemetry(telemetryEl, [
          ['v (Taylor)', `${v.toFixed(1)} m/s`],
          ['Harmônico', `${state.harmonic}º (${state.harmonic + 1} nós, ${state.harmonic} ventres)`],
          ['λ', `${lambdaM.toFixed(2)} m`],
          ['Frequência fₙ', `${freq.toFixed(1)} Hz`],
          ['Dica', 'Puxe a corda verticalmente para variar a amplitude!'],
        ]);
      } else {
        const d1 = Math.hypot(state.probe.x - state.f1.x, state.probe.y - state.f1.y);
        const d2 = Math.hypot(state.probe.x - state.f2.x, state.probe.y - state.f2.y);
        const ddLam = Math.abs(d1 - d2) / state.lambda;
        const frac = Math.abs((ddLam % 1) - 0.5);
        const kind = frac > 0.36 ? 'CONSTRUTIVA (Máximo!)' : frac < 0.14 ? 'DESTRUTIVA (Nó!)' : 'Intermediária';
        setTelemetry(telemetryEl, [
          ['d₁ / d₂', `${(d1 / state.lambda).toFixed(2)}λ / ${(d2 / state.lambda).toFixed(2)}λ`],
          ['|d₁ − d₂|', `${ddLam.toFixed(2)} λ`],
          ['Interferência em P', kind],
          ['Dica', 'Arraste F₁, F₂ e a sonda amarela P!'],
        ]);
      }
    }

    function drawStringMode(w, h) {
      drawGrid(ctx, w, h, 40);
      const sx = 72, ex = w - 72, cy = h / 2;
      const lenPx = ex - sx;
      const osc = Math.cos(state.phase);

      // Fixed Wall Anchors
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 18, cy - 85, 18, 170);
      ctx.fillRect(ex, cy - 85, 18, 170);

      // Equilibrium center line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(sx, cy); ctx.lineTo(ex, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Standing Wave Envelope
      if (state.showEnvelope) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 1.6;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= 140; i++) {
            const f = i / 140;
            const x = sx + f * lenPx;
            const y = cy + sgn * state.ampPx * Math.sin(state.harmonic * Math.PI * f);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // Active Vibrating String
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const f = i / 160;
        const x = sx + f * lenPx;
        const y = cy - state.ampPx * Math.sin(state.harmonic * Math.PI * f) * osc;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Highlight Nodes (N) and Antinodes (V)
      if (state.showEnvelope) {
        for (let k = 0; k <= state.harmonic; k++) {
          const nx = sx + (k / state.harmonic) * lenPx;
          ctx.fillStyle = '#f87171';
          ctx.beginPath();
          ctx.arc(nx, cy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fca5a5';
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('N', nx, cy + 20);
        }
        for (let k = 0; k < state.harmonic; k++) {
          const vx = sx + ((k + 0.5) / state.harmonic) * lenPx;
          ctx.fillStyle = '#34d399';
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('V', vx, cy - state.ampPx - 14);
        }
      }

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Onda Estacionária — ${state.harmonic}º Harmônico (L = ${state.L} m) • Puxe a corda!`, w / 2, 34);
    }

    function drawTankMode(w, h) {
      const bw = tankBuf.width, bh = tankBuf.height;
      const sx = bw / w, sy = bh / h;
      const k = (2 * Math.PI) / state.lambda;
      const phase = state.t * 5.2;
      const data = tankImg.data;

      let idx = 0;
      for (let y = 0; y < bh; y++) {
        const cyReal = y / sy;
        for (let x = 0; x < bw; x++) {
          const cxReal = x / sx;
          const d1 = Math.hypot(cxReal - state.f1.x, cyReal - state.f1.y);
          const d2 = Math.hypot(cxReal - state.f2.x, cyReal - state.f2.y);
          const amp = (Math.sin(k * d1 - phase) + Math.sin(k * d2 - phase)) * 0.5;
          const norm = (amp + 1) * 0.5;
          data[idx++] = Math.round(12 + norm * 52);
          data[idx++] = Math.round(24 + norm * 165);
          data[idx++] = Math.round(52 + norm * 195);
          data[idx++] = 255;
        }
      }
      tankCtx.putImageData(tankImg, 0, 0);
      ctx.drawImage(tankBuf, 0, 0, w, h);

      // Path lines from F1 and F2 to Probe P
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(state.f1.x, state.f1.y); ctx.lineTo(state.probe.x, state.probe.y);
      ctx.moveTo(state.f2.x, state.f2.y); ctx.lineTo(state.probe.x, state.probe.y);
      ctx.stroke();
      ctx.restore();

      // Sources F1, F2 & Probe P
      drawSphere3D(ctx, state.f1.x, state.f1.y, 13, '#fecaca', '#ef4444', '#7f1d1d', 'F₁');
      drawSphere3D(ctx, state.f2.x, state.f2.y, 13, '#fecaca', '#ef4444', '#7f1d1d', 'F₂');
      drawSphere3D(ctx, state.probe.x, state.probe.y, 11, '#fef08a', '#fbbf24', '#854d0e', 'P');

      // Floating interference readout near P
      const d1 = Math.hypot(state.probe.x - state.f1.x, state.probe.y - state.f1.y);
      const d2 = Math.hypot(state.probe.x - state.f2.x, state.probe.y - state.f2.y);
      const ddLam = Math.abs(d1 - d2) / state.lambda;
      const frac = Math.abs((ddLam % 1) - 0.5);
      const isConst = frac > 0.36;
      const isDest = frac < 0.14;

      const bx = Math.min(w - 165, state.probe.x + 16);
      const by = Math.max(16, state.probe.y - 46);
      ctx.fillStyle = 'rgba(11, 16, 32, 0.9)';
      ctx.strokeStyle = isConst ? '#34d399' : isDest ? '#f87171' : '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, 152, 38, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Δd = ${ddLam.toFixed(2)} λ`, bx + 8, by + 14);
      ctx.fillStyle = isConst ? '#34d399' : isDest ? '#f87171' : '#fbbf24';
      ctx.fillText(isConst ? '★ CONSTRUTIVA' : isDest ? '✕ DESTRUTIVA' : '• Intermediária', bx + 8, by + 29);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (state.mode === 'string') drawStringMode(canvas.width, canvas.height);
      else drawTankMode(canvas.width, canvas.height);
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    return { update, draw, destroy };
  },
};
