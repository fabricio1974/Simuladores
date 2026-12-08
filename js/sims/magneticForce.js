import { addSlider, addSelect, addCheckbox, addButtonGroup, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';
import { createCamera3D, drawSphere3D, depthAlpha } from '../engine3d.js';

const PARTICLES = {
  proton: { label: 'Próton (p⁺)', q: +1, m: 1.0, color: '#f87171' },
  electron: { label: 'Elétron (e⁻)', q: -1, m: 0.25, color: '#38bdf8' },
  alpha: { label: 'Partícula Alfa (α²⁺)', q: +2, m: 4.0, color: '#fbbf24' },
  neutron: { label: 'Nêutron (n⁰)', q: 0, m: 1.0, color: '#94a3b8' },
};

export const magneticForceSim = {
  id: 'magnetic-force',
  year: 3,
  yearLabel: '3º Ano • Eletromagnetismo',
  cap: 'Cap. 14 — Força Magnética 2D & Hélice 3D (Aurora)',
  title: 'Força Magnética: Seletor 2D e Hélice 3D',
  desc: 'Dispare partículas em campo B! No modo 2D, arraste o canhão e compare rastros no Seletor de Velocidades. No modo 3D, varie o ângulo θ e gire a trajetória helicoidal (como na Aurora Boreal)!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      viewMode: '3d', // '2d' | '3d'
      particleKey: 'proton',
      q: 1,
      m: 1.0,
      v0: 190,
      angleDeg: 58, // Angle relative to B field (for 3D helix!)
      B: 1.5,
      bDir: 1,
      E: 0,
      showVectors: true,
      keepTrails: true,
      timeScale: 1,
      playing: true,
      fieldStartX: 210,
      emitterY: canvas.height / 2,
      draggingEmitter: false,
      // 2D state
      pos: { x: 60, y: canvas.height / 2 },
      vel: { x: 190, y: 0 },
      trail: [],
      pastTrails: [],
      // 3D Helical state
      pos3: { x: -240, y: 0, z: 0 },
      vel3: { x: 0, y: 0, z: 0 },
      trail3: [],
    };

    const cam = createCamera3D(canvas, {
      rotX: 0.28,
      rotY: -0.45,
      autoSpin: 0.14,
      focal: 720,
      canDrag: () => state.viewMode === '3d',
    });

    const launch = () => {
      if (state.keepTrails && state.trail.length > 10 && state.viewMode === '2d') {
        state.pastTrails.push({ color: PARTICLES[state.particleKey].color, pts: [...state.trail] });
        if (state.pastTrails.length > 6) state.pastTrails.shift();
      }
      state.pos = { x: 60, y: state.emitterY };
      state.vel = { x: state.v0, y: 0 };
      state.trail = [{ x: state.pos.x, y: state.pos.y }];

      // Reset 3D helix (B is along +X axis in 3D!)
      const rad = (state.angleDeg * Math.PI) / 180;
      const vPar = state.v0 * Math.cos(rad);
      const vPerp = state.v0 * Math.sin(rad);
      state.pos3 = { x: state.angleDeg >= 85 ? 0 : -240, y: 0, z: 0 };
      state.vel3 = { x: vPar, y: vPerp, z: 0 };
      state.trail3 = [{ ...state.pos3 }];

      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const launchBtn = document.createElement('button');
    launchBtn.className = 'btn primary';
    launchBtn.textContent = 'Disparar';
    launchBtn.onclick = launch;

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
    clearBtn.onclick = () => { state.pastTrails = []; launch(); };

    const balanceBtn = document.createElement('button');
    balanceBtn.className = 'btn';
    balanceBtn.textContent = 'Equilibrar (v=E/B)';
    balanceBtn.onclick = () => {
      state.viewMode = '2d';
      viewGrp.setActive('2d');
      const neededE = Math.max(-450, Math.min(450, state.v0 * state.B * state.bDir));
      state.E = neededE;
      eSlider.setDisplayValue(Math.round(neededE));
      launch();
    };

    actionsEl.append(launchBtn, pauseBtn, balanceBtn, clearBtn);

    const viewGrp = addButtonGroup(controlsEl, {
      label: 'Modo de Visualização',
      columns: 2,
      value: state.viewMode,
      options: [
        { value: '3d', label: '3D (Hélice / Aurora)' },
        { value: '2d', label: '2D (Seletor E×B)' },
      ],
      onChange: (v) => { state.viewMode = v; launch(); },
    });

    addSelect(controlsEl, {
      label: 'Partícula',
      value: state.particleKey,
      options: Object.entries(PARTICLES).map(([k, p]) => ({ value: k, label: p.label })),
      onChange: (k) => {
        state.particleKey = k;
        state.q = PARTICLES[k].q;
        state.m = PARTICLES[k].m;
        launch();
      },
    });

    addButtonGroup(controlsEl, {
      label: 'Sentido do Campo B (Modo 2D)',
      columns: 2,
      value: '1',
      options: [
        { value: '1', label: 'Entrando (⊗)' },
        { value: '-1', label: 'Saindo (⊙)' },
      ],
      onChange: (v) => { state.bDir = Number(v); launch(); },
    });

    addSlider(controlsEl, {
      label: 'Ângulo θ com B (Modo 3D)',
      min: 15, max: 90, step: 1, value: state.angleDeg, unit: '°',
      onChange: (v) => { state.angleDeg = v; launch(); },
    });

    addSlider(controlsEl, {
      label: 'Campo Magnético (B)',
      min: 0.4, max: 3.5, step: 0.1, value: state.B, unit: ' T',
      onChange: (v) => { state.B = v; launch(); },
    });

    addSlider(controlsEl, {
      label: 'Velocidade inicial (v)',
      min: 80, max: 320, step: 10, value: state.v0,
      format: (v) => `${(v / 100).toFixed(1)}×10⁶ m/s`,
      onChange: (v) => { state.v0 = v; launch(); },
    });

    const eSlider = addSlider(controlsEl, {
      label: 'Campo Elétrico E (Modo 2D)',
      min: -450, max: 450, step: 15, value: state.E,
      format: (v) => `${(v / 100).toFixed(2)} MV/m`,
      onChange: (v) => { state.E = v; launch(); },
    });

    addButtonGroup(controlsEl, {
      label: 'Velocidade da Simulação',
      columns: 3,
      value: '1',
      options: [
        { value: '0.25', label: '0,25×' },
        { value: '0.5', label: '0,5×' },
        { value: '1', label: '1×' },
      ],
      onChange: (v) => { state.timeScale = Number(v); },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar vetores (v, Fm, Fe)',
      checked: state.showVectors,
      onChange: (v) => { state.showVectors = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Manter rastros anteriores (2D)',
      checked: state.keepTrails,
      onChange: (v) => { state.keepTrails = v; },
    });

    addFormulaBox(controlsEl, [
      'Fm = |q|·v·B·sen(θ)',
      'R = m·v·sen(θ) / (|q|·B)',
      'Passo helicoidal: p = v·cos(θ)·T'
    ]);

    // 2D direct manipulation: drag emitter vertically or click canvas to fire
    const onDown = (e) => {
      if (state.viewMode !== '2d') return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (mx < 90 && Math.abs(my - state.emitterY) < 35) {
        state.draggingEmitter = true;
      } else {
        launch();
      }
    };
    const onMove = (e) => {
      if (!state.draggingEmitter) return;
      const rect = canvas.getBoundingClientRect();
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      state.emitterY = Math.max(55, Math.min(canvas.height - 55, my));
      state.pos.y = state.emitterY;
    };
    const onUp = () => {
      if (state.draggingEmitter) {
        state.draggingEmitter = false;
        launch();
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    launch();

    function getForces2D(x, vx, vy) {
      if (x < state.fieldStartX || state.q === 0) return { fmx: 0, fmy: 0, fex: 0, fey: 0 };
      const bz = state.B * state.bDir;
      return { fmx: state.q * (vy * bz), fmy: state.q * (-vx * bz), fex: 0, fey: state.q * state.E };
    }

    function update(dt) {
      const effDt = dt * state.timeScale;
      if (state.viewMode === '3d') {
        cam.update(dt, state.playing);
        if (state.playing) {
          // B along +X axis: F = q * (v x B) => Fx = 0, Fy = q * vz * B, Fz = -q * vy * B
          const sub = 10;
          const hDt = effDt / sub;
          const bScale = state.B * 1.45;
          for (let i = 0; i < sub; i++) {
            const fy = state.q * state.vel3.z * bScale;
            const fz = -state.q * state.vel3.y * bScale;
            state.vel3.y += (fy / state.m) * hDt;
            state.vel3.z += (fz / state.m) * hDt;
            state.pos3.x += state.vel3.x * hDt;
            state.pos3.y += state.vel3.y * hDt;
            state.pos3.z += state.vel3.z * hDt;
          }
          state.trail3.push({ ...state.pos3 });
          if (state.trail3.length > 700) state.trail3.shift();
          if (state.pos3.x > 260) {
            const rad = (state.angleDeg * Math.PI) / 180;
            state.pos3 = { x: -240, y: 0, z: 0 };
            state.vel3 = { x: state.v0 * Math.cos(rad), y: state.v0 * Math.sin(rad), z: 0 };
            state.trail3 = [{ ...state.pos3 }];
          }
        }
      } else if (state.playing) {
        const sub = 8;
        const hDt = effDt / sub;
        for (let i = 0; i < sub; i++) {
          const { fmx, fmy, fex, fey } = getForces2D(state.pos.x, state.vel.x, state.vel.y);
          state.vel.x += ((fmx + fex) / state.m) * hDt;
          state.vel.y += ((fmy + fey) / state.m) * hDt;
          state.pos.x += state.vel.x * hDt;
          state.pos.y += state.vel.y * hDt;
        }
        state.trail.push({ x: state.pos.x, y: state.pos.y });
        if (state.trail.length > 900) state.trail.shift();
        if (state.pos.x > canvas.width + 30 || state.pos.x < -30 || state.pos.y > canvas.height + 30 || state.pos.y < -30) {
          state.playing = false;
          pauseBtn.textContent = 'Continuar';
        }
      }

      const rad = (state.viewMode === '3d' ? state.angleDeg : 90) * (Math.PI / 180);
      const R = state.q !== 0 ? (state.m * state.v0 * Math.sin(rad)) / (Math.abs(state.q) * state.B) : Infinity;
      const T = state.q !== 0 ? (2 * Math.PI * state.m) / (Math.abs(state.q) * state.B) : Infinity;
      const pitch = Number.isFinite(T) ? state.v0 * Math.cos(rad) * T : Infinity;

      setTelemetry(telemetryEl, [
        ['Carga q', `${state.q > 0 ? '+' : ''}${state.q}e`],
        ['Raio R', Number.isFinite(R) ? `${(R / 50).toFixed(2)} cm` : '∞ (reta)'],
        ['Período T', Number.isFinite(T) ? `${T.toFixed(2)} ns` : '—'],
        ['Passo p', state.viewMode === '3d' && Number.isFinite(pitch) ? `${(pitch / 50).toFixed(2)} cm` : '—'],
        ['Dica', state.viewMode === '3d' ? 'Arraste para girar 3D' : 'Arraste o canhão ou clique p/ disparar'],
      ]);
    }

    function draw3D(w, h) {
      const cx = w / 2, cy = h / 2;
      const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 420);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#050811');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 3D Magnetic field lines parallel to X-axis
      const ys = [-110, 0, 110];
      const zs = [-110, 0, 110];
      for (const y of ys) {
        for (const z of zs) {
          const p1 = cam.project(-250, y, z, cx, cy, 1);
          const p2 = cam.project(250, y, z, cx, cy, 1);
          drawArrow(ctx, p1.sx, p1.sy, p2.sx, p2.sy, 'rgba(56, 189, 248, 0.24)', 1.5);
        }
      }
      const bLbl = cam.project(268, -110, 0, cx, cy, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillText('B (campo uniforme)', bLbl.sx - 65, bLbl.sy - 8);

      // Glowing 3D Helical Trail with depth-cued opacity & lineWidth
      const pInfo = PARTICLES[state.particleKey];
      if (state.trail3.length > 1) {
        ctx.save();
        ctx.strokeStyle = pInfo.color;
        ctx.lineCap = 'round';
        let pPrev = cam.project(state.trail3[0].x, state.trail3[0].y, state.trail3[0].z, cx, cy, 1);
        for (let i = 1; i < state.trail3.length; i++) {
          const pt = state.trail3[i];
          const pCur = cam.project(pt.x, pt.y, pt.z, cx, cy, 1);
          const a = depthAlpha((pPrev.z + pCur.z) * 0.5, 180, 0.22, 0.98);
          ctx.globalAlpha = a;
          ctx.lineWidth = 1.6 + a * 1.8;
          ctx.beginPath();
          ctx.moveTo(pPrev.sx, pPrev.sy);
          ctx.lineTo(pCur.sx, pCur.sy);
          ctx.stroke();
          pPrev = pCur;
        }
        ctx.restore();
      }

      // Particle sphere
      const curP = cam.project(state.pos3.x, state.pos3.y, state.pos3.z, cx, cy, 1);
      drawSphere3D(ctx, curP.sx, curP.sy, 10 * curP.scale, '#ffffff', pInfo.color, '#0f172a', '');

      // 3D Velocity & Centripetal Magnetic Force vectors
      if (state.showVectors) {
        const vEnd = cam.project(state.pos3.x + state.vel3.x * 0.26, state.pos3.y + state.vel3.y * 0.26, state.pos3.z + state.vel3.z * 0.26, cx, cy, 1);
        drawArrow(ctx, curP.sx, curP.sy, vEnd.sx, vEnd.sy, '#34d399', 2.6);

        const bScale = state.B * 1.45;
        const fy = state.q * state.vel3.z * bScale;
        const fz = -state.q * state.vel3.y * bScale;
        if (Math.hypot(fy, fz) > 1) {
          const fEnd = cam.project(state.pos3.x, state.pos3.y + fy * 0.16, state.pos3.z + fz * 0.16, cx, cy, 1);
          drawArrow(ctx, curP.sx, curP.sy, fEnd.sx, fEnd.sy, '#f87171', 2.8);
        }
      }

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Trajetória Helicoidal 3D (θ = ${state.angleDeg}°) — Arraste para girar a câmera!`, cx, 28);

      // Legend box in 3D mode
      ctx.fillStyle = 'rgba(18, 25, 48, 0.85)';
      ctx.fillRect(14, 14, 165, 72);
      ctx.strokeStyle = '#26335c';
      ctx.strokeRect(14, 14, 165, 72);
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#34d399'; ctx.fillText('→ v  Velocidade', 24, 34);
      ctx.fillStyle = '#f87171'; ctx.fillText('→ Fm Força Magnética', 24, 53);
      ctx.fillStyle = '#38bdf8'; ctx.fillText('→ B  Campo Magnético', 24, 72);
    }

    function draw2D(w, h) {
      drawGrid(ctx, w, h, 40);
      ctx.fillStyle = state.bDir > 0 ? 'rgba(56, 189, 248, 0.06)' : 'rgba(129, 140, 248, 0.07)';
      ctx.fillRect(state.fieldStartX, 0, w - state.fieldStartX, h);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(state.fieldStartX, 0); ctx.lineTo(state.fieldStartX, h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1.5;
      for (let x = state.fieldStartX + 42; x < w - 20; x += 64) {
        for (let y = 42; y < h - 20; y += 64) {
          ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
          if (state.bDir > 0) {
            ctx.beginPath();
            ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5);
            ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5);
            ctx.stroke();
          } else {
            ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      if (Math.abs(state.E) > 1) {
        const topPos = state.E > 0;
        ctx.fillStyle = topPos ? 'rgba(248, 113, 113, 0.35)' : 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(state.fieldStartX, 0, w - state.fieldStartX, 12);
        ctx.fillStyle = topPos ? 'rgba(56, 189, 248, 0.35)' : 'rgba(248, 113, 113, 0.35)';
        ctx.fillRect(state.fieldStartX, h - 12, w - state.fieldStartX, 12);
      }

      // Past trails for comparison!
      for (const ptList of state.pastTrails) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = ptList.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ptList.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
        ctx.restore();
      }

      // Draggable Emitter Gun
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(18, state.emitterY - 18, 42, 36, 6);
      ctx.fill();
      ctx.stroke();

      const pInfo = PARTICLES[state.particleKey];
      if (state.trail.length > 1) {
        ctx.strokeStyle = pInfo.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        state.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
      }

      drawSphere3D(ctx, state.pos.x, state.pos.y, 9, '#ffffff', pInfo.color, '#0f172a', '');

      if (state.showVectors) {
        const drawVecTag = (dx, dy, color, label) => {
          const mag = Math.hypot(dx, dy);
          if (mag < 2) return;
          const tx = state.pos.x + dx;
          const ty = state.pos.y + dy;
          ctx.fillStyle = color;
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, tx + (dx / mag) * 12, ty + (dy / mag) * 12);
          ctx.textBaseline = 'alphabetic';
        };
        const vdx = state.vel.x * 0.28, vdy = state.vel.y * 0.28;
        drawArrow(ctx, state.pos.x, state.pos.y, state.pos.x + vdx, state.pos.y + vdy, '#34d399', 2.4);
        drawVecTag(vdx, vdy, '#34d399', 'v');
        const { fmx, fmy, fex, fey } = getForces2D(state.pos.x, state.vel.x, state.vel.y);
        if (Math.hypot(fmx, fmy) > 2) {
          drawArrow(ctx, state.pos.x, state.pos.y, state.pos.x + fmx * 0.14, state.pos.y + fmy * 0.14, '#f87171', 2.6);
          drawVecTag(fmx * 0.14, fmy * 0.14, '#f87171', 'Fm');
        }
        if (Math.hypot(fex, fey) > 2) {
          drawArrow(ctx, state.pos.x, state.pos.y, state.pos.x + fex * 0.14, state.pos.y + fey * 0.14, '#fbbf24', 2.4);
          drawVecTag(fex * 0.14, fey * 0.14, '#fbbf24', 'Fe');
        }
      }
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (state.viewMode === '3d') draw3D(canvas.width, canvas.height);
      else draw2D(canvas.width, canvas.height);
    }

    function destroy() {
      cam.destroy();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
