import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawHandle } from '../ui.js';
import { createCamera3D, drawSphere3D, createSpaceSky3D, drawSpaceSky3D } from '../engine3d.js';

export const gravity3dSim = {
  id: 'gravity-3d',
  year: 1,
  yearLabel: '1º Ano • Gravitação 3D',
  cap: 'Cap. 17 — Gravitação Universal e Leis de Kepler',
  title: 'Gravitação 3D: Órbitas e Leis de Kepler',
  desc: 'Arraste no fundo para girar a órbita em 3D! Arraste o planeta ou a ponta verde da velocidade v (estilingue orbital) e ative os setores de áreas iguais (2ª Lei de Kepler)!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const GM_BASE = 2800000; // px^3 / s^2
    const state = {
      starMass: 1.0, // solar masses
      r0: 145,       // px (= 1.0 UA when 145px)
      vFactor: 1.22, // multiple of circular speed v_c
      pos: { x: 145, z: 0 },
      vel: { x: 0, z: 0 },
      trail: [],
      showVectors: true,
      showKeplerAreas: true,
      showGrid: true,
      simSpeed: 1.0,
      sectors: [],   // alternating equal-dt swept polygons!
      sectorIdx: 0,
      sectorTimer: 0,
      curSector: [],
      playing: true,
      crashed: false,
      dragging: null, // 'planet' | 'vel' | null
    };

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const starR = 26;

    const getGM = () => GM_BASE * state.starMass;
    const getVc = (r) => Math.sqrt(getGM() / Math.max(40, r));

    // Helper: screen-space positions of planet & velocity handle for pointer hit testing
    const getHandles = () => {
      const pScr = cam.project(state.pos.x, 0, state.pos.z, cx, cy, 1);
      const vScale = 0.42;
      const vScr = cam.project(state.pos.x + state.vel.x * vScale, 0, state.pos.z + state.vel.z * vScale, cx, cy, 1);
      return { pScr, vScr, vScale };
    };

    const cam = createCamera3D(canvas, {
      rotX: 0.62,
      rotY: 0.35,
      autoSpin: 0,
      focal: 760,
      canDrag: (mx, my) => {
        const { pScr, vScr } = getHandles();
        return Math.hypot(mx - pScr.sx, my - pScr.sy) > 26 && Math.hypot(mx - vScr.sx, my - vScr.sy) > 26;
      },
    });

    const resetOrbit = (factor = state.vFactor) => {
      state.vFactor = factor;
      state.pos = { x: state.r0, z: 0 };
      const vc = getVc(state.r0);
      state.vel = { x: 0, z: vc * factor };
      state.trail = [{ ...state.pos }];
      state.sectors = [];
      state.curSector = [{ ...state.pos }];
      state.sectorTimer = 0;
      state.crashed = false;
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
      vSlider.setDisplayValue(Number(factor.toFixed(2)));
    };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn primary';
    resetBtn.textContent = '↻ Reiniciar Órbita';
    resetBtn.onclick = () => resetOrbit(state.vFactor);

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };
    actionsEl.append(resetBtn, pauseBtn);

    addButtonGroup(controlsEl, {
      label: 'Tipo de Órbita (Presets)',
      columns: 2,
      value: '1.22',
      options: [
        { value: '1.0', label: 'Circular (v = v_c)' },
        { value: '1.22', label: 'Elíptica (Kepler)' },
        { value: '1.42', label: 'Escape (v ≥ √2·v_c)' },
        { value: '0.45', label: 'Colisão (v baixa)' },
      ],
      onChange: (v) => resetOrbit(parseFloat(v)),
    });

    addSlider(controlsEl, {
      label: 'Massa da Estrela (M)',
      min: 0.4, max: 2.5, step: 0.1, value: state.starMass, unit: ' M☉',
      onChange: (v) => { state.starMass = v; resetOrbit(state.vFactor); },
    });

    const vSlider = addSlider(controlsEl, {
      label: 'Velocidade Inicial (v / v_c)',
      min: 0.3, max: 1.6, step: 0.02, value: state.vFactor, unit: '×',
      onChange: (v) => resetOrbit(v),
    });

    addSlider(controlsEl, {
      label: 'Velocidade da Simulação',
      min: 0.5, max: 3.0, step: 0.25, value: state.simSpeed, unit: '×',
      onChange: (v) => { state.simSpeed = v; },
    });

    addCheckbox(controlsEl, {
      label: '2ª Lei de Kepler (Áreas iguais em Δt)',
      checked: state.showKeplerAreas,
      onChange: (v) => { state.showKeplerAreas = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar grade polar 3D',
      checked: state.showGrid,
      onChange: (v) => { state.showGrid = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar vetores 3D (v e F_g)',
      checked: state.showVectors,
      onChange: (v) => { state.showVectors = v; },
    });

    addFormulaBox(controlsEl, [
      'F_g = G·M·m / r²   |   v_esc = √(2GM / r)',
      '2ª Lei: áreas varridas em Δt iguais são iguais!',
      '3ª Lei: T² / a³ = constante',
      'Arraste fundo = girar 3D | Arraste v = estilingue!'
    ]);

    // Project screen point onto orbital plane y = 0 using exact perspective intersection
    const screenToPlaneXZ = (mx, my) => {
      const cosY = Math.cos(cam.rotY), sinY = Math.sin(cam.rotY);
      const cosX = Math.cos(cam.rotX), sinX = Math.sin(cam.rotX);
      const dx = mx - cx;
      const dy = my - cy;
      const denom = dy * cosX - sinX * cam.focal;
      const z1 = Math.abs(denom) > 1e-3 ? (dy * cam.focal) / denom : 0;
      const x1 = (dx * (cam.focal - z1 * cosX)) / cam.focal;
      const wx = x1 * cosY + z1 * sinY;
      const wz = -x1 * sinY + z1 * cosY;
      return { x: wx, z: wz };
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const { pScr, vScr } = getHandles();

      if (Math.hypot(mx - vScr.sx, my - vScr.sy) < 26) {
        state.dragging = 'vel';
        state.playing = false;
      } else if (Math.hypot(mx - pScr.sx, my - pScr.sy) < 26) {
        state.dragging = 'planet';
        state.playing = false;
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const pt = screenToPlaneXZ(mx, my);

      if (state.dragging === 'planet') {
        const r = Math.max(65, Math.min(240, Math.hypot(pt.x, pt.z)));
        const ang = Math.atan2(pt.z, pt.x);
        state.pos = { x: Math.cos(ang) * r, z: Math.sin(ang) * r };
        state.r0 = r;
        const vc = getVc(r);
        state.vel = { x: -Math.sin(ang) * vc * state.vFactor, z: Math.cos(ang) * vc * state.vFactor };
        state.trail = [{ ...state.pos }];
        state.sectors = [];
        state.curSector = [{ ...state.pos }];
      } else if (state.dragging === 'vel') {
        const vScale = 0.42;
        state.vel = {
          x: Math.max(-360, Math.min(360, (pt.x - state.pos.x) / vScale)),
          z: Math.max(-360, Math.min(360, (pt.z - state.pos.z) / vScale)),
        };
        const r = Math.hypot(state.pos.x, state.pos.z);
        const factor = Math.hypot(state.vel.x, state.vel.z) / getVc(r);
        state.vFactor = factor;
        vSlider.setDisplayValue(Number(Math.min(1.6, Math.max(0.3, factor)).toFixed(2)));
        state.trail = [{ ...state.pos }];
        state.sectors = [];
        state.curSector = [{ ...state.pos }];
      }
    };

    const onUp = () => {
      if (state.dragging) {
        state.dragging = null;
        state.crashed = false;
        state.playing = true;
        pauseBtn.textContent = 'Pausar';
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // Pre-generate subtle background stars
    const stars = [];
    for (let i = 0; i < 65; i++) {
      stars.push({ x: (i * 137) % canvas.width, y: (i * 89) % canvas.height, r: 0.8 + (i % 3) * 0.5 });
    }

    resetOrbit(1.22);

    function accelAt(x, z) {
      const r2 = x * x + z * z;
      const r = Math.sqrt(r2);
      const mag = -getGM() / (r2 * r);
      return { ax: mag * x, az: mag * z };
    }

    function update(dt) {
      cam.update(dt, false);
      const GM = getGM();

      if (state.playing && !state.dragging && !state.crashed) {
        // Velocity Verlet Integration (exact symplectic energy conservation!)
        const effDt = dt * state.simSpeed;
        const sub = 12;
        const hDt = effDt / sub;
        for (let i = 0; i < sub; i++) {
          const a1 = accelAt(state.pos.x, state.pos.z);
          state.pos.x += state.vel.x * hDt + 0.5 * a1.ax * hDt * hDt;
          state.pos.z += state.vel.z * hDt + 0.5 * a1.az * hDt * hDt;
          const rNow = Math.hypot(state.pos.x, state.pos.z);
          if (rNow < starR + 7) {
            state.crashed = true;
            state.playing = false;
            pauseBtn.textContent = 'Continuar';
            break;
          }
          const a2 = accelAt(state.pos.x, state.pos.z);
          state.vel.x += 0.5 * (a1.ax + a2.ax) * hDt;
          state.vel.z += 0.5 * (a1.az + a2.az) * hDt;
        }
        state.trail.push({ ...state.pos });
        if (state.trail.length > 750) state.trail.shift();

        // Kepler's 2nd Law: equal-dt swept area sectors!
        state.sectorTimer += effDt;
        state.curSector.push({ ...state.pos });
        if (state.sectorTimer >= 0.42) {
          state.sectors.push({ pts: [...state.curSector], alt: state.sectorIdx++ % 2 });
          if (state.sectors.length > 8) state.sectors.shift();
          state.curSector = [{ ...state.pos }];
          state.sectorTimer = 0;
        }
      }

      // Exact orbital parameters from vis-viva & angular momentum!
      const r = Math.hypot(state.pos.x, state.pos.z);
      const v = Math.hypot(state.vel.x, state.vel.z);
      const eps = 0.5 * v * v - GM / r; // specific orbital energy
      const hAng = state.pos.x * state.vel.z - state.pos.z * state.vel.x;
      const e = Math.sqrt(Math.max(0, 1 + (2 * eps * hAng * hAng) / (GM * GM)));
      const orbitKind = state.crashed
        ? '💥 Colisão!'
        : e < 0.04 ? 'Circular'
        : e < 0.99 ? 'Elíptica'
        : e < 1.04 ? 'Parabólica (Escape)'
        : 'Hiperbólica (Escape)';

      const rUA = r / 145;
      const vKmS = (v / getVc(145)) * 29.8 * Math.sqrt(state.starMass);
      const kepler3 = eps < 0 ? `${(1 / state.starMass).toFixed(2)} anos²/UA³` : 'Aberta';

      setTelemetry(telemetryEl, [
        ['r (UA)', `${rUA.toFixed(2)} UA`],
        ['v', `${vKmS.toFixed(1)} km/s`],
        ['Excent. e', `${e.toFixed(2)}`],
        ['Órbita', orbitKind],
        ['T²/a³ (3ª Lei)', kepler3],
      ]);
    }

    const sky3d = createSpaceSky3D(260);

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Realistic 3D celestial starfield + Milky Way rotating with camera
      drawSpaceSky3D(ctx, cam, sky3d, cx, cy, w, h);

      // 3D Polar Orbital Grid on plane y = 0 (toggleable)
      if (state.showGrid) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        for (const rad of [80, 145, 215, 290]) {
          ctx.beginPath();
          for (let k = 0; k <= 48; k++) {
            const a = (k / 48) * Math.PI * 2;
            const p = cam.project(Math.cos(a) * rad, 0, Math.sin(a) * rad, cx, cy, 1);
            if (k === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.stroke();
        }
      }

      // 2nd Law of Kepler: Equal-time Swept Sectors!
      const sunP = cam.project(0, 0, 0, cx, cy, 1);
      if (state.showKeplerAreas) {
        for (const sec of state.sectors) {
          if (sec.pts.length < 2) continue;
          ctx.fillStyle = sec.alt === 0 ? 'rgba(56, 189, 248, 0.18)' : 'rgba(251, 191, 36, 0.14)';
          ctx.beginPath();
          ctx.moveTo(sunP.sx, sunP.sy);
          for (const pt of sec.pts) {
            const p = cam.project(pt.x, 0, pt.z, cx, cy, 1);
            ctx.lineTo(p.sx, p.sy);
          }
          ctx.closePath();
          ctx.fill();
        }
      }

      // Project Orbit Trail with true Z-sorting against the Sun!
      const projTrail = state.trail.map((pt) => cam.project(pt.x, 0, pt.z, cx, cy, 1));
      const drawTrailHalf = (front) => {
        if (projTrail.length < 2) return;
        ctx.save();
        ctx.strokeStyle = front ? '#38bdf8' : 'rgba(56, 189, 248, 0.58)';
        ctx.lineWidth = front ? 2.5 : 1.9;
        for (let i = 1; i < projTrail.length; i++) {
          const p0 = projTrail[i - 1], p1 = projTrail[i];
          const midZ = (p0.z + p1.z) * 0.5;
          if ((front && midZ >= sunP.z) || (!front && midZ < sunP.z)) {
            ctx.beginPath();
            ctx.moveTo(p0.sx, p0.sy);
            ctx.lineTo(p1.sx, p1.sy);
            ctx.stroke();
          }
        }
        ctx.restore();
      };
      // Draw back half of orbit (behind Sun)
      drawTrailHalf(false);

      // Analytical Perihelion & Aphelion 3D markers for elliptical orbits (0.05 <= e < 0.99)
      const GM = getGM();
      const rNow = Math.hypot(state.pos.x, state.pos.z);
      const vNow2 = state.vel.x * state.vel.x + state.vel.z * state.vel.z;
      const epsNow = 0.5 * vNow2 - GM / Math.max(1, rNow);
      if (epsNow < -1e-3 && !state.crashed) {
        const rvDot = state.pos.x * state.vel.x + state.pos.z * state.vel.z;
        const ex = ((vNow2 - GM / rNow) * state.pos.x - rvDot * state.vel.x) / GM;
        const ez = ((vNow2 - GM / rNow) * state.pos.z - rvDot * state.vel.z) / GM;
        const eMag = Math.hypot(ex, ez);
        if (eMag >= 0.05 && eMag < 0.99) {
          const aSemi = -GM / (2 * epsNow);
          const ux = ex / eMag, uz = ez / eMag;
          const rPeri = aSemi * (1 - eMag);
          const rAph = aSemi * (1 + eMag);
          const periP = cam.project(ux * rPeri, 0, uz * rPeri, cx, cy, 1);
          const aphP = cam.project(-ux * rAph, 0, -uz * rAph, cx, cy, 1);
          const drawApsis = (pt, col, lbl) => {
            if (pt.sx < 14 || pt.sx > w - 14 || pt.sy < 20 || pt.sy > h - 14) return;
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(pt.sx, pt.sy, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(lbl, pt.sx, pt.sy - 10);
          };
          drawApsis(periP, '#fbbf24', 'Periélio');
          drawApsis(aphP, '#a78bfa', 'Afélio');
        }
      }

      // Depth-sort Sun & Planet cleanly
      const { pScr, vScr } = getHandles();
      const bodies = [
        {
          z: sunP.z,
          draw: () => {
            const corona = ctx.createRadialGradient(sunP.sx, sunP.sy, 8, sunP.sx, sunP.sy, starR * 2.4 * sunP.scale);
            corona.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
            corona.addColorStop(0.45, 'rgba(245, 158, 11, 0.3)');
            corona.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = corona;
            ctx.beginPath();
            ctx.arc(sunP.sx, sunP.sy, starR * 2.4 * sunP.scale, 0, Math.PI * 2);
            ctx.fill();
            drawSphere3D(ctx, sunP.sx, sunP.sy, starR * sunP.scale, '#ffffff', '#fbbf24', '#b45309', 'Sol');
          },
        },
        {
          z: pScr.z,
          draw: () => {
            if (state.showVectors) {
              // Velocity vector v (green) + touch-friendly draggable slingshot handle
              drawArrow(ctx, pScr.sx, pScr.sy, vScr.sx, vScr.sy, '#34d399', 2.5);
              drawHandle(ctx, vScr.sx, vScr.sy, state.dragging === 'vel', '#34d399', 8);

              // Gravitational Force Fg toward Sun (red)
              const dx = sunP.sx - pScr.sx, dy = sunP.sy - pScr.sy;
              const d = Math.hypot(dx, dy) || 1;
              const fLen = Math.min(72, Math.max(18, 9000 / Math.max(80, Math.hypot(state.pos.x, state.pos.z))));
              drawArrow(ctx, pScr.sx, pScr.sy, pScr.sx + (dx / d) * fLen, pScr.sy + (dy / d) * fLen, '#f87171', 2.4);
            }
            drawSphere3D(ctx, pScr.sx, pScr.sy, 11 * pScr.scale, '#bae6fd', '#0ea5e9', '#1e3a8a', '');
          },
        },
      ];
      bodies.sort((a, b) => a.z - b.z);
      for (const b of bodies) b.draw();

      // Draw front half of orbit (in front of the Sun!)
      drawTrailHalf(true);
      // Re-draw planet on top if planet is in front of Sun
      if (pScr.z >= sunP.z) {
        bodies.find((b) => b.z === pScr.z)?.draw();
      }

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Gravitação Universal 3D — Arraste o fundo p/ girar • Puxe a ponta verde v para lançar!', cx, 28);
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
