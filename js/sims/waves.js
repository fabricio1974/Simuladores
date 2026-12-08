import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';
import { drawSphere3D } from '../engine3d.js';

function lambdaNmToRGB(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else { r = 1; }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export const wavesSim = {
  id: 'waves',
  year: 2,
  yearLabel: '2º Ano • Ondulatória',
  cap: 'Caps. 17 e 18 — Ondas, Interferência 2D e Fenda Dupla de Young',
  title: 'Ondas: Cordas, Interferência 2D e Fenda Dupla (Young)',
  desc: 'Puxe a corda vibrante, arraste as fontes F₁, F₂ no Tanque 2D ou explore a Experiência da Fenda Dupla de Young medindo franjas de luz no anteparo!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'string', // 'string' | 'tank' | 'young'
      // Mode 1: Vibrating String
      harmonic: 3,
      tension: 40,
      mu: 0.01,
      L: 1.2,
      ampPx: 75,
      showEnvelope: true,
      // Mode 2: 2D Ripple Tank
      lambda: 56,
      showNodals: false,
      f1: { x: 260, y: 175 },
      f2: { x: 260, y: 325 },
      probe: { x: 560, y: 250 },
      // Mode 3: Young's Double Slit Experiment
      lightNm: 532,   // green laser nm (380..700)
      slitDmm: 0.35,  // slit separation d in mm (0.15..0.80)
      screenDm: 1.5,  // screen distance D in meters
      youngProbeY: 250, // vertical draggable probe on screen
      dragging: null,
      playing: true,
      t: 0,
      phase: 0,
    };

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
      columns: 3,
      value: state.mode,
      options: [
        { value: 'string', label: 'Cordas' },
        { value: 'tank', label: 'Tanque 2D' },
        { value: 'young', label: 'Young (Luz)' },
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
      label: 'Comprimento Onda (λ Tanque)',
      min: 30, max: 100, step: 2, value: state.lambda, unit: ' px',
      onChange: (v) => { state.lambda = v; },
    });

    addSlider(controlsEl, {
      label: 'Laser Young (λ luz)',
      min: 380, max: 700, step: 5, value: state.lightNm, unit: ' nm',
      onChange: (v) => { state.lightNm = v; },
    });

    addSlider(controlsEl, {
      label: 'Separação das Fendas (d)',
      min: 0.15, max: 0.80, step: 0.05, value: state.slitDmm, unit: ' mm',
      onChange: (v) => { state.slitDmm = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar envoltória, Nós (N) e Ventres (V)',
      checked: state.showEnvelope,
      onChange: (v) => { state.showEnvelope = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Linhas nodais (Tanque 2D)',
      checked: state.showNodals,
      onChange: (v) => { state.showNodals = v; },
    });

    addFormulaBox(controlsEl, [
      'Taylor: v = √(T / μ)   |   fₙ = n·v / (2L)',
      'Young: Δy = λ·D / d   |   I = I₀·cos²(πdy/λD)',
      'Arraste corda, fontes F₁/F₂ ou sonda no anteparo!'
    ]);

    const screenX = 585;
    const getSlitX = () => Math.round(475 - ((state.screenDm - 0.8) / 2.0) * 290);

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'string') {
        state.dragging = 'string';
        state.ampPx = Math.max(15, Math.min(130, Math.abs(my - canvas.height / 2)));
      } else if (state.mode === 'tank') {
        if (Math.hypot(mx - state.probe.x, my - state.probe.y) < 22) state.dragging = state.probe;
        else if (Math.hypot(mx - state.f1.x, my - state.f1.y) < 22) state.dragging = state.f1;
        else if (Math.hypot(mx - state.f2.x, my - state.f2.y) < 22) state.dragging = state.f2;
      } else if (state.mode === 'young') {
        if (Math.abs(mx - getSlitX()) < 26) {
          state.dragging = 'youngSlit';
        } else if (mx >= 510) {
          state.dragging = 'youngProbe';
          state.youngProbeY = Math.max(48, Math.min(canvas.height - 48, my));
        }
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = Math.max(24, Math.min(canvas.width - 24, (e.clientX - rect.left) * (canvas.width / rect.width)));
      const my = Math.max(24, Math.min(canvas.height - 24, (e.clientY - rect.top) * (canvas.height / rect.height)));
      if (state.dragging === 'string') {
        state.ampPx = Math.max(15, Math.min(130, Math.abs(my - canvas.height / 2)));
      } else if (state.dragging === 'youngSlit') {
        const clampedX = Math.max(185, Math.min(475, mx));
        state.screenDm = Math.round((0.8 + ((475 - clampedX) / 290) * 2.0) * 20) / 20;
      } else if (state.dragging === 'youngProbe') {
        state.youngProbeY = Math.max(48, Math.min(canvas.height - 48, my));
      } else {
        state.dragging.x = mx;
        state.dragging.y = my;
      }
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      if (state.playing) {
        state.t += dt;
        const vStr = Math.sqrt(state.tension / state.mu);
        state.phase += (3.2 + state.harmonic * vStr * 0.025) * dt;
      }

      if (state.mode === 'string') {
        const v = Math.sqrt(state.tension / state.mu);
        const lambdaM = (2 * state.L) / state.harmonic;
        const freq = (state.harmonic * v) / (2 * state.L);
        setTelemetry(telemetryEl, [
          ['v (Taylor)', `${v.toFixed(1)} m/s`],
          ['Harmônico', `${state.harmonic}º (${state.harmonic + 1} nós)`],
          ['λ', `${lambdaM.toFixed(2)} m`],
          ['Frequência fₙ', `${freq.toFixed(1)} Hz`],
        ]);
      } else if (state.mode === 'tank') {
        const d1 = Math.hypot(state.probe.x - state.f1.x, state.probe.y - state.f1.y);
        const d2 = Math.hypot(state.probe.x - state.f2.x, state.probe.y - state.f2.y);
        const ddLam = Math.abs(d1 - d2) / state.lambda;
        const frac = Math.abs((ddLam % 1) - 0.5);
        const kind = frac > 0.36 ? 'CONSTRUTIVA' : frac < 0.14 ? 'DESTRUTIVA' : 'Intermediária';
        setTelemetry(telemetryEl, [
          ['d₁ / d₂', `${(d1 / state.lambda).toFixed(2)}λ / ${(d2 / state.lambda).toFixed(2)}λ`],
          ['|d₁ − d₂|', `${ddLam.toFixed(2)} λ`],
          ['Interferência em P', kind],
        ]);
      } else {
        // Young's Double Slit exact optics: Δy = λ*D/d (in mm)
        const dyMm = ((state.lightNm * 1e-6) * (state.screenDm * 1000)) / state.slitDmm;
        const yMm = ((canvas.height / 2 - state.youngProbeY) / 195) * 14; // screen height spans +-14 mm
        const orderM = yMm / dyMm;
        const frac = Math.abs((Math.abs(orderM) % 1) - 0.5);
        const bandKind = frac > 0.36 ? `Máximo Claro (m ≈ ${Math.round(orderM)})` : frac < 0.14 ? 'Mínimo Escuro (destrutiva)' : 'Transição';
        setTelemetry(telemetryEl, [
          ['λ / d', `${state.lightNm} nm / ${state.slitDmm.toFixed(2)} mm`],
          ['Distância D / Δy', `${state.screenDm.toFixed(2)} m / ${dyMm.toFixed(2)} mm`],
          ['Sonda y', `${yMm >= 0 ? '+' : ''}${yMm.toFixed(2)} mm (m=${orderM.toFixed(2)})`],
          ['Franja', bandKind],
        ]);
      }
    }

    function drawStringMode(w, h) {
      const sx = 72, ex = w - 72, cy = h / 2, lenPx = ex - sx;
      const osc = Math.cos(state.phase);

      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 18, cy - 85, 18, 170);
      ctx.fillRect(ex, cy - 85, 18, 170);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(sx, cy); ctx.lineTo(ex, cy); ctx.stroke();
      ctx.setLineDash([]);

      if (state.showEnvelope) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 1.6;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= 140; i++) {
            const f = i / 140;
            const x = sx + f * lenPx;
            const y = cy + sgn * state.ampPx * Math.sin(state.harmonic * Math.PI * f);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      ctx.save();
      ctx.strokeStyle = '#38bdf8'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12; ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const f = i / 160;
        const x = sx + f * lenPx;
        const y = cy - state.ampPx * Math.sin(state.harmonic * Math.PI * f) * osc;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      if (state.showEnvelope) {
        for (let k = 0; k <= state.harmonic; k++) {
          const nx = sx + (k / state.harmonic) * lenPx;
          ctx.fillStyle = '#f87171';
          ctx.beginPath(); ctx.arc(nx, cy, 5.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText('N', nx, cy + 20);
        }
        for (let k = 0; k < state.harmonic; k++) {
          const vx = sx + ((k + 0.5) / state.harmonic) * lenPx;
          ctx.fillStyle = '#34d399'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText('V', vx, cy - state.ampPx - 14);
        }
      }

      ctx.fillStyle = '#e8eefc'; ctx.font = '600 13px Inter, sans-serif'; ctx.textAlign = 'center';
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
          const norm = ((Math.sin(k * d1 - phase) + Math.sin(k * d2 - phase)) * 0.5 + 1) * 0.5;
          const isNodal = state.showNodals && Math.abs(((Math.abs(d1 - d2) / state.lambda) % 1) - 0.5) < 0.06;
          if (isNodal) {
            data[idx++] = 215;
            data[idx++] = 68;
            data[idx++] = 82;
          } else {
            data[idx++] = Math.round(12 + norm * 52);
            data[idx++] = Math.round(24 + norm * 165);
            data[idx++] = Math.round(52 + norm * 195);
          }
          data[idx++] = 255;
        }
      }
      tankCtx.putImageData(tankImg, 0, 0);
      ctx.drawImage(tankBuf, 0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(state.f1.x, state.f1.y); ctx.lineTo(state.probe.x, state.probe.y);
      ctx.moveTo(state.f2.x, state.f2.y); ctx.lineTo(state.probe.x, state.probe.y);
      ctx.stroke();
      ctx.restore();

      drawSphere3D(ctx, state.f1.x, state.f1.y, 13, '#fecaca', '#ef4444', '#7f1d1d', 'F₁');
      drawSphere3D(ctx, state.f2.x, state.f2.y, 13, '#fecaca', '#ef4444', '#7f1d1d', 'F₂');
      drawSphere3D(ctx, state.probe.x, state.probe.y, 11, '#fef08a', '#fbbf24', '#854d0e', 'P');

      // Floating interference badge next to probe P
      const d1 = Math.hypot(state.probe.x - state.f1.x, state.probe.y - state.f1.y);
      const d2 = Math.hypot(state.probe.x - state.f2.x, state.probe.y - state.f2.y);
      const ddLam = Math.abs(d1 - d2) / state.lambda;
      const frac = Math.abs((ddLam % 1) - 0.5);
      const badgeTxt = frac > 0.36 ? '★ CONSTRUTIVA' : frac < 0.14 ? '✕ DESTRUTIVA' : '~ Intermediária';
      const badgeCol = frac > 0.36 ? '#34d399' : frac < 0.14 ? '#f87171' : '#fbbf24';
      const cardW = 148, cardH = 44;
      const cardX = Math.max(12, Math.min(w - cardW - 12, state.probe.x + 18));
      const cardY = Math.max(12, Math.min(h - cardH - 12, state.probe.y - 22));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = badgeCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, cardH, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Δd = ${ddLam.toFixed(2)} λ`, cardX + 10, cardY + 17);
      ctx.fillStyle = badgeCol;
      ctx.fillText(badgeTxt, cardX + 10, cardY + 34);
    }

    function drawYoungDoubleSlit(w, h) {
      const cy = h / 2;
      const [r, g, b] = lambdaNmToRGB(state.lightNm);
      const colStr = `rgb(${r}, ${g}, ${b})`;
      const slitX = getSlitX();
      const slitHalfSep = 16 + state.slitDmm * 48;

      // Laser emitter on left
      ctx.fillStyle = '#334155'; ctx.strokeStyle = colStr; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(24, cy - 18, 66, 36, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8eefc'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${state.lightNm}nm`, 57, cy + 4);

      // Incident monochromatic laser beam expanding onto double slit
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.24)`;
      ctx.beginPath();
      ctx.moveTo(90, cy - 8); ctx.lineTo(slitX, cy - slitHalfSep - 18);
      ctx.lineTo(slitX, cy + slitHalfSep + 18); ctx.lineTo(90, cy + 8);
      ctx.closePath(); ctx.fill();

      // Double-Slit Barrier (draggable horizontally to change D!)
      ctx.fillStyle = state.dragging === 'youngSlit' ? '#fbbf24' : '#64748b';
      ctx.fillRect(slitX - 4, 48, 8, cy - slitHalfSep - 56);
      ctx.fillRect(slitX - 4, cy - slitHalfSep + 8, 8, slitHalfSep * 2 - 16);
      ctx.fillRect(slitX - 4, cy + slitHalfSep + 8, 8, h - 48 - (cy + slitHalfSep + 8));

      // Drag handle on slit barrier (touch-friendly drawHandle)
      drawHandle(ctx, slitX, h - 38, state.dragging === 'youngSlit', '#fbbf24', 8);

      // Live D distance brace between slit barrier and screen
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(slitX + 4, h - 22); ctx.lineTo(screenX - 4, h - 22);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`D = ${state.screenDm.toFixed(2)} m`, (slitX + screenX) / 2, h - 7);

      ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'right';
      ctx.fillText('S₁', slitX - 10, cy - slitHalfSep + 4);
      ctx.fillText('S₂', slitX - 10, cy + slitHalfSep + 4);

      // Animated Huygens Circular Wavefronts radiating from S1 and S2!
      const waveStep = 24 + (state.lightNm - 380) * 0.04;
      const phaseShift = (state.t * 55) % waveStep;
      const maxRad = (screenX - slitX) + 120;
      ctx.save();
      ctx.beginPath(); ctx.rect(slitX + 4, 48, screenX - slitX - 4, h - 96); ctx.clip();
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.30)`;
      ctx.lineWidth = 1.6;
      for (let rad = phaseShift; rad < maxRad; rad += waveStep) {
        ctx.beginPath(); ctx.arc(slitX, cy - slitHalfSep, rad, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(slitX, cy + slitHalfSep, rad, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      }
      ctx.restore();

      // Interference Fringes Screen (x = screenX..screenX+36) + Intensity Curve I(y) (right of screen)!
      const dyMm = ((state.lightNm * 1e-6) * (state.screenDm * 1000)) / state.slitDmm;
      const evalIntensity = (py) => {
        const yMm = ((cy - py) / 195) * 14;
        const cosVal = Math.cos((Math.PI * yMm) / dyMm);
        const env = Math.exp(-Math.pow(yMm / 14, 2) * 0.8); // gentle single-slit diffraction envelope
        return cosVal * cosVal * env;
      };

      // Draw Fringe Strip pixel-row by pixel-row!
      for (let py = 48; py <= h - 48; py += 2) {
        const I = evalIntensity(py);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.06 + I * 0.94).toFixed(2)})`;
        ctx.fillRect(screenX, py, 34, 2);
      }
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.8;
      ctx.strokeRect(screenX, 48, 34, h - 96);

      // Intensity Curve I(y) = I0 * cos²(...) to the right of the screen!
      const curveBaseX = screenX + 44;
      const curveMaxW = 165;
      ctx.strokeStyle = colStr;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let py = 48; py <= h - 48; py += 2) {
        const px = curveBaseX + evalIntensity(py) * curveMaxW;
        if (py === 48) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Draggable Vertical Probe across screen & intensity curve!
      const py = state.youngProbeY;
      ctx.strokeStyle = '#fbbf24'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(slitX, cy - slitHalfSep); ctx.lineTo(screenX, py); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(slitX, cy + slitHalfSep); ctx.lineTo(screenX, py); ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(screenX - 8, py); ctx.lineTo(curveBaseX + curveMaxW + 6, py); ctx.stroke();
      drawHandle(ctx, screenX + 17, py, state.dragging === 'youngProbe', '#fbbf24', 8);

      ctx.fillStyle = '#e8eefc'; ctx.font = '600 13px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`Fenda Dupla de Young (D = ${state.screenDm.toFixed(2)} m • Δy = ${dyMm.toFixed(2)} mm) — Arraste as fendas (D) ou a sonda!`, w / 2, 28);
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('Curva I(y) = I₀·cos²(πdy/λD)', curveBaseX + 82, h - 20);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      if (state.mode === 'string') drawStringMode(w, h);
      else if (state.mode === 'tank') drawTankMode(w, h);
      else drawYoungDoubleSlit(w, h);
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
