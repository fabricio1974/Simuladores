import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';
import { drawSphere3D } from '../engine3d.js';

export const projectileSim = {
  id: 'projectile',
  year: 1,
  yearLabel: '1º Ano • Mecânica',
  cap: 'Cap. 9 — Lançamento Horizontal e Oblíquo',
  title: 'Lançamento Oblíquo: Mira e Alvo Interativos',
  desc: 'Arraste a ponta do vetor v₀ para mirar o canhão, arraste a plataforma (h₀) ou o alvo no solo e compare ângulos complementares (ex.: 30° vs 60°)!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      v0: 26,
      angle: 45,
      h0: 0,
      g: 9.8,
      targetX: 60, // meters
      showVectors: true,
      showPreview: true,
      showTimeMarks: true,
      timeScale: 1,
      playing: true,
      t: 0,
      trail: [],
      ghostTrails: [],
      hitStatus: '',
      dragging: null, // 'aim' | 'platform' | 'target' | null
      originX: 68,
      groundY: canvas.height - 52,
    };

    const getFlightStats = (v0 = state.v0, angle = state.angle, h0 = state.h0, g = state.g) => {
      const rad = (angle * Math.PI) / 180;
      const vx = v0 * Math.cos(rad);
      const vy0 = v0 * Math.sin(rad);
      const disc = Math.max(0, vy0 * vy0 + 2 * g * h0);
      const tFlight = (vy0 + Math.sqrt(disc)) / g;
      const maxH = h0 + (vy0 * vy0) / (2 * g);
      const range = vx * tFlight;
      return { vx, vy0, tFlight, maxH, range };
    };

    const getScale = () => {
      const { range, maxH } = getFlightStats();
      const maxX = Math.max(80, range * 1.12, state.targetX * 1.15);
      const maxY = Math.max(42, maxH * 1.18, state.h0 + 18);
      return Math.min((canvas.width - state.originX - 36) / maxX, (state.groundY - 38) / maxY);
    };

    const launch = (saveGhost = true) => {
      if (saveGhost && state.trail.length > 6) {
        state.ghostTrails.push({ angle: state.angle, pts: [...state.trail] });
        if (state.ghostTrails.length > 4) state.ghostTrails.shift();
      }
      state.t = 0;
      state.trail = [{ x: 0, y: state.h0 }];
      state.hitStatus = '';
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const launchBtn = document.createElement('button');
    launchBtn.className = 'btn primary';
    launchBtn.textContent = '🚀 Lançar';
    launchBtn.onclick = () => launch(true);

    const compBtn = document.createElement('button');
    compBtn.className = 'btn';
    compBtn.textContent = '⇄ Complementar (90°−θ)';
    compBtn.onclick = () => {
      if (state.trail.length > 6) {
        state.ghostTrails.push({ angle: state.angle, pts: [...state.trail] });
        if (state.ghostTrails.length > 4) state.ghostTrails.shift();
      }
      state.angle = Math.max(5, Math.min(85, 90 - state.angle));
      angSlider.setDisplayValue(state.angle);
      launch(false);
    };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    const clearBtn = document.createElement('button');
    clearBtn.className = 'btn';
    clearBtn.textContent = 'Limpar Rastros';
    clearBtn.onclick = () => { state.ghostTrails = []; };

    actionsEl.append(launchBtn, compBtn, pauseBtn, clearBtn);

    const v0Slider = addSlider(controlsEl, {
      label: 'Velocidade inicial (v₀)',
      min: 5, max: 45, step: 1, value: state.v0, unit: ' m/s',
      onChange: (v) => { state.v0 = v; launch(false); },
    });
    const angSlider = addSlider(controlsEl, {
      label: 'Ângulo (θ)',
      min: 0, max: 85, step: 1, value: state.angle, unit: '°',
      onChange: (v) => { state.angle = v; launch(false); },
    });
    const h0Slider = addSlider(controlsEl, {
      label: 'Altura inicial (h₀)',
      min: 0, max: 30, step: 1, value: state.h0, unit: ' m',
      onChange: (v) => { state.h0 = v; launch(false); },
    });
    addSlider(controlsEl, {
      label: 'Gravidade (g)',
      min: 1.6, max: 20, step: 0.2, value: state.g, unit: ' m/s²',
      onChange: (v) => { state.g = v; launch(false); },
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
      label: 'Mostrar prévia tracejada',
      checked: state.showPreview,
      onChange: (v) => { state.showPreview = v; },
    });
    addCheckbox(controlsEl, {
      label: 'Marcas de tempo (Δt = 0,5 s)',
      checked: state.showTimeMarks,
      onChange: (v) => { state.showTimeMarks = v; },
    });
    addCheckbox(controlsEl, {
      label: 'Mostrar vetores (vₓ, vᵧ, v)',
      checked: state.showVectors,
      onChange: (v) => { state.showVectors = v; },
    });
    addFormulaBox(controlsEl, [
      'x(t) = v₀·cos(θ)·t  (MU)',
      'y(t) = h₀ + v₀·sen(θ)·t − ½·g·t²  (MUV)',
      'Arraste a ponta da mira, a plataforma ou o alvo!'
    ]);

    const getAimHandlePos = (scale) => {
      const cx = state.originX;
      const cy = state.groundY - state.h0 * scale;
      const rad = (state.angle * Math.PI) / 180;
      const len = 34 + state.v0 * 2.1;
      return { x: cx + Math.cos(rad) * len, y: cy - Math.sin(rad) * len, cx, cy };
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const scale = getScale();
      const aim = getAimHandlePos(scale);
      const tx = state.originX + state.targetX * scale;

      if (Math.hypot(mx - aim.x, my - aim.y) < 26) {
        if (state.trail.length > 6) {
          state.ghostTrails.push({ angle: state.angle, pts: [...state.trail] });
          if (state.ghostTrails.length > 4) state.ghostTrails.shift();
        }
        state.dragging = 'aim';
        state.playing = false;
      } else if (Math.hypot(mx - tx, my - state.groundY) < 28) {
        state.dragging = 'target';
      } else if (Math.abs(mx - state.originX) < 28 && my >= aim.cy - 22 && my <= state.groundY + 12) {
        if (state.trail.length > 6) {
          state.ghostTrails.push({ angle: state.angle, pts: [...state.trail] });
          if (state.ghostTrails.length > 4) state.ghostTrails.shift();
        }
        state.dragging = 'platform';
        state.playing = false;
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const scale = getScale();

      if (state.dragging === 'aim') {
        const cy = state.groundY - state.h0 * scale;
        const dx = Math.max(8, mx - state.originX);
        const dy = Math.max(0, cy - my);
        const deg = Math.round(Math.max(0, Math.min(85, (Math.atan2(dy, dx) * 180) / Math.PI)));
        const spd = Math.round(Math.max(5, Math.min(45, (Math.hypot(dx, dy) - 34) / 2.1)));
        state.angle = deg;
        state.v0 = spd;
        angSlider.setDisplayValue(deg);
        v0Slider.setDisplayValue(spd);
        state.t = 0;
        state.trail = [{ x: 0, y: state.h0 }];
      } else if (state.dragging === 'platform') {
        const hNew = Math.round(Math.max(0, Math.min(30, (state.groundY - my) / scale)));
        state.h0 = hNew;
        h0Slider.setDisplayValue(hNew);
        state.t = 0;
        state.trail = [{ x: 0, y: state.h0 }];
      } else if (state.dragging === 'target') {
        state.targetX = Math.round(Math.max(10, Math.min(220, (mx - state.originX) / scale)));
      }
    };

    const onUp = () => {
      if (state.dragging === 'aim' || state.dragging === 'platform') {
        state.dragging = null;
        launch(true);
      } else {
        state.dragging = null;
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      const { vx, vy0, tFlight, maxH, range } = getFlightStats();

      if (state.playing) {
        const nextT = state.t + dt * state.timeScale;
        if (nextT >= tFlight) {
          state.t = tFlight;
          state.playing = false;
          pauseBtn.textContent = 'Continuar';
          const err = range - state.targetX;
          state.hitStatus = Math.abs(err) <= 2.5 ? '🎯 ALVO ATINGIDO!' : `Erro: ${err > 0 ? '+' : ''}${err.toFixed(1)} m`;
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

      setTelemetry(telemetryEl, [
        ['t', `${state.t.toFixed(2)} s`],
        ['x / y', `${x.toFixed(1)}m / ${y.toFixed(1)}m`],
        ['v', `${v.toFixed(1)} m/s`],
        ['H máx', `${maxH.toFixed(1)} m`],
        ['Alcance', `${range.toFixed(1)} m`],
        ['Alvo', `${state.targetX} m ${state.hitStatus ? '• ' + state.hitStatus : ''}`],
      ]);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      const scale = getScale();
      const { vx, vy0, tFlight } = getFlightStats();

      // Ground & auto-scaled meter ruler
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, state.groundY, w, h - state.groundY);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, state.groundY);
      ctx.lineTo(w, state.groundY);
      ctx.stroke();

      const meterStep = scale < 3.5 ? 25 : scale < 6.5 ? 10 : 5;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      for (let m = 0; state.originX + m * scale < w - 16; m += meterStep) {
        const gx = state.originX + m * scale;
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.beginPath();
        ctx.moveTo(gx, state.groundY);
        ctx.lineTo(gx, state.groundY + 7);
        ctx.stroke();
        ctx.fillText(`${m}m`, gx, state.groundY + 20);
      }

      // Draggable Launch Platform
      const cannonY = state.groundY - state.h0 * scale;
      if (state.h0 > 0) {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.fillRect(state.originX - 24, cannonY, 44, state.h0 * scale);
        ctx.strokeRect(state.originX - 24, cannonY, 44, state.h0 * scale);
      }

      // Draggable Target on ground
      const tx = state.originX + state.targetX * scale;
      const isHit = state.hitStatus.includes('ATINGIDO');
      ctx.fillStyle = isHit ? '#34d399' : '#ef4444';
      ctx.beginPath();
      ctx.ellipse(tx, state.groundY, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(tx, state.groundY, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isHit ? '#34d399' : '#fca5a5';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText(isHit ? '🎯 ACERTOU!' : `Alvo (${state.targetX}m)`, tx, state.groundY + 35);

      // Dashed parabola preview (toggleable for aiming challenge!)
      if (state.showPreview) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k <= 40; k++) {
          const tt = (k / 40) * tFlight;
          const px = state.originX + vx * tt * scale;
          const py = state.groundY - Math.max(0, state.h0 + vy0 * tt - 0.5 * state.g * tt * tt) * scale;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Ghost trails from previous launches (comparing 30° vs 60°!)
      state.ghostTrails.forEach((gt, gIdx) => {
        ctx.save();
        ctx.strokeStyle = `rgba(129, 140, 248, ${0.28 + gIdx * 0.1})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        gt.pts.forEach((p, idx) => {
          const px = state.originX + p.x * scale;
          const py = state.groundY - p.y * scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        const peak = gt.pts[Math.floor(gt.pts.length / 2)];
        if (peak) {
          ctx.fillStyle = 'rgba(165, 180, 252, 0.78)';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.fillText(`${gt.angle}°`, state.originX + peak.x * scale, state.groundY - peak.y * scale - 6);
        }
        ctx.restore();
      });

      // Active Trail
      if (state.trail.length > 1) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        state.trail.forEach((p, idx) => {
          const px = state.originX + p.x * scale;
          const py = state.groundY - p.y * scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Stroboscopic time markers every 0.5s (shows constant Δx in MU and growing Δy in MUV!)
      if (state.showTimeMarks && state.t >= 0.5) {
        ctx.save();
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        for (let tm = 0.5; tm <= state.t + 1e-6; tm += 0.5) {
          const mx = state.originX + vx * tm * scale;
          const my = state.groundY - Math.max(0, state.h0 + vy0 * tm - 0.5 * state.g * tm * tm) * scale;
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(mx, my, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#bae6fd';
          ctx.fillText(`${tm.toFixed(1)}s`, mx, my - 9);
        }
        ctx.restore();
      }

      // Cannon barrel + draggable aim vector handle
      const aim = getAimHandlePos(scale);
      ctx.save();
      ctx.translate(aim.cx, aim.cy);
      ctx.rotate(-(state.angle * Math.PI) / 180);
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-8, -7, 34, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      drawSphere3D(ctx, aim.cx, aim.cy, 8, '#cbd5e1', '#64748b', '#1e293b', '');

      drawArrow(ctx, aim.cx, aim.cy, aim.x, aim.y, 'rgba(251, 191, 36, 0.7)', 2.2);
      drawHandle(ctx, aim.x, aim.y, state.dragging === 'aim', '#fbbf24', 8);

      // Projectile
      const x = vx * state.t;
      const y = Math.max(0, state.h0 + vy0 * state.t - 0.5 * state.g * state.t * state.t);
      const vy = vy0 - state.g * state.t;
      const px = state.originX + x * scale;
      const py = state.groundY - y * scale;

      drawSphere3D(ctx, px, py, 9, '#fef08a', '#fbbf24', '#92400e', '');

      if (state.showVectors) {
        const vScale = 2.0;
        drawArrow(ctx, px, py, px + vx * vScale, py, '#34d399', 2);
        drawArrow(ctx, px, py, px, py - vy * vScale, '#f87171', 2);
        drawArrow(ctx, px, py, px + vx * vScale, py - vy * vScale, '#38bdf8', 2.4);

        ctx.fillStyle = 'rgba(18, 25, 48, 0.85)';
        ctx.fillRect(14, 14, 152, 68);
        ctx.strokeStyle = '#26335c';
        ctx.strokeRect(14, 14, 152, 68);
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#34d399'; ctx.fillText('→ vₓ (constante)', 22, 33);
        ctx.fillStyle = '#f87171'; ctx.fillText('→ vᵧ (varia c/ g)', 22, 51);
        ctx.fillStyle = '#38bdf8'; ctx.fillText('→ v resultante', 22, 69);
      }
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
