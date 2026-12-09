import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawArrow } from '../ui.js';
import { createCamera3D, drawSphere3D } from '../engine3d.js';

export const projectileSim = {
  id: 'projectile',
  year: 1,
  yearLabel: '1º Ano • Mecânica 3D',
  cap: 'Cap. 9 — Lançamento Oblíquo 3D, Planos Cartesianos e Futebol',
  title: 'Lançamento Oblíquo 3D (XY/YZ/ZX) e Futebol',
  desc: 'Visualize lançamentos oblíquos em 3D cartesiano com visão livre ou ortogonal (XY, YZ, ZX) e teste cobranças de falta no futebol com barreira, travessão e efeito curva (Magnus)!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;

    const state = {
      scenario: 'freekick', // 'freekick' | 'cartesian'
      view: 'free', // 'free' | 'xy' | 'yz' | 'zx'
      v0: 21, // m/s
      elevDeg: 26, // elevation angle in XY
      azimDeg: 6, // lateral aim in XZ
      spinZ: -3.2, // Magnus lateral acceleration (m/s^2)
      g: 9.8,
      playing: true,
      t: 0,
      pos: { x: 0, y: 0.2, z: 0 },
      vel: { x: 0, y: 0, z: 0 },
      trail: [],
      status: 'Pronto para chutar!',
    };

    const cam = createCamera3D(canvas, { rotX: 0.32, rotY: -0.45, autoSpin: 0, focal: 740 });

    function applyViewPreset(v) {
      state.view = v;
      cam.velX = 0; cam.velY = 0;
      if (v === 'free') { cam.rotX = 0.30; cam.rotY = -0.48; }
      else if (v === 'xy') { cam.rotX = 0; cam.rotY = 0; }
      else if (v === 'yz') { cam.rotX = 0; cam.rotY = Math.PI / 2; }
      else if (v === 'zx') { cam.rotX = 1.45; cam.rotY = 0; }
    }

    function launch() {
      const el = (state.elevDeg * Math.PI) / 180;
      const az = (state.azimDeg * Math.PI) / 180;
      state.t = 0;
      state.pos = { x: 0, y: 0.22, z: 0 };
      state.vel = {
        x: state.v0 * Math.cos(el) * Math.cos(az),
        y: state.v0 * Math.sin(el),
        z: state.v0 * Math.cos(el) * Math.sin(az),
      };
      state.trail = [{ ...state.pos }];
      state.status = 'Em voo...';
      state.playing = true;
      syncPlay();
    }

    const btnLaunch = document.createElement('button');
    btnLaunch.className = 'btn btn-primary';
    btnLaunch.textContent = '⚽ Lançar / Chutar';
    btnLaunch.onclick = launch;

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };
    actionsEl.append(btnLaunch, btnPlay);

    addButtonGroup(controlsEl, {
      label: 'Câmera / Plano Cartesiano',
      value: state.view,
      columns: 4,
      options: [
        { value: 'free', label: '🌐 3D' },
        { value: 'xy', label: 'XY' },
        { value: 'yz', label: 'YZ' },
        { value: 'zx', label: 'ZX' },
      ],
      onChange: applyViewPreset,
    });
    addButtonGroup(controlsEl, {
      label: 'Cenário',
      value: state.scenario,
      columns: 2,
      options: [
        { value: 'freekick', label: '⚽ Falta (Futebol)' },
        { value: 'cartesian', label: '📐 Cartesiano 3D' },
      ],
      onChange: (v) => { state.scenario = v; launch(); },
    });
    addSlider(controlsEl, { label: 'Velocidade Inicial (v₀)', min: 10, max: 35, step: 0.5, value: state.v0, unit: ' m/s', onChange: (v) => { state.v0 = v; launch(); } });
    addSlider(controlsEl, { label: 'Ângulo de Elevação (θ)', min: 5, max: 75, step: 1, value: state.elevDeg, unit: '°', onChange: (v) => { state.elevDeg = v; launch(); } });
    addSlider(controlsEl, { label: 'Mira Lateral (plano ZX)', min: -20, max: 20, step: 1, value: state.azimDeg, unit: '°', onChange: (v) => { state.azimDeg = v; launch(); } });
    addSlider(controlsEl, { label: 'Efeito Curva / Magnus (a_z)', min: -6, max: 6, step: 0.2, value: state.spinZ, unit: ' m/s²', onChange: (v) => { state.spinZ = v; launch(); } });
    addFormulaBox(controlsEl, [
      { tex: 'x(t) = v_{0x} t \\quad|\\quad y(t) = v_{0y} t - \\tfrac{1}{2} g t^2' },
      { tex: 'z(t) = v_{0z} t + \\tfrac{1}{2} a_{\\text{Magnus}} t^2' },
      { tex: 'A = \\frac{v_0^2 \\sin(2\\theta)}{g} \\quad|\\quad H_{\\max} = \\frac{v_{0y}^2}{2g}' },
    ]);

    launch();

    // Map world meters (x: 0..26, y: 0..12, z: -8..8) to centered 3D coords for engine3d
    const to3D = (wx, wy, wz) => ({
      x: (wx - 11.5) * 18,
      y: -(wy - 2.5) * 18,
      z: wz * 18,
    });

    const drawSeg3D = (a, b, col, lw = 1.4, cx, cy) => {
      const p1 = cam.project(a.x, a.y, a.z, cx, cy, 1);
      const p2 = cam.project(b.x, b.y, b.z, cx, cy, 1);
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(p1.sx, p1.sy); ctx.lineTo(p2.sx, p2.sy); ctx.stroke();
    };

    return {
      update(dt) {
        cam.update(dt, false);
        if (!state.playing) return;
        if (state.status !== 'Em voo...') return;

        const sub = 4, sdt = dt / sub;
        for (let i = 0; i < sub; i++) {
          state.t += sdt;
          state.vel.y -= state.g * sdt;
          state.vel.z += state.spinZ * sdt;
          state.pos.x += state.vel.x * sdt;
          state.pos.y += state.vel.y * sdt;
          state.pos.z += state.vel.z * sdt;

          if (state.scenario === 'freekick') {
            // Wall at x = 9.15 m, height 1.85 m, z in [-1.4, 1.4]
            if (Math.abs(state.pos.x - 9.15) < 0.25 && state.pos.y < 1.85 && Math.abs(state.pos.z) < 1.5) {
              state.status = '🧱 Bateu na Barreira!';
              break;
            }
            // Goal line at x = 22 m (width 7.32m -> z in [-3.66, 3.66], height 2.44m)
            if (state.pos.x >= 22.0) {
              if (state.pos.y >= 0 && state.pos.y <= 2.44 && Math.abs(state.pos.z) <= 3.66) {
                state.status = '⚽ GOLAÇO!!';
              } else {
                state.status = '❌ Para fora do gol!';
              }
              break;
            }
          }
          if (state.pos.y <= 0.1) {
            state.pos.y = 0.1;
            state.status = `Solo em x = ${state.pos.x.toFixed(1)} m`;
            break;
          }
          if (state.pos.x > 32) { state.status = 'Fora da área'; break; }
        }
        state.trail.push({ ...state.pos });
        if (state.trail.length > 260) state.trail.shift();
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.54;

        // Ground Cartesian grid (XZ plane, y = 0)
        for (let x = 0; x <= 24; x += 4) {
          drawSeg3D(to3D(x, 0, -6), to3D(x, 0, 6), state.scenario === 'freekick' ? 'rgba(34, 197, 94, 0.22)' : 'rgba(148, 163, 184, 0.18)', 1, cx, cy);
        }
        for (let z = -6; z <= 6; z += 2) {
          drawSeg3D(to3D(0, 0, z), to3D(24, 0, z), state.scenario === 'freekick' ? 'rgba(34, 197, 94, 0.22)' : 'rgba(148, 163, 184, 0.18)', 1, cx, cy);
        }

        // Cartesian X, Y, Z Axes at origin
        const o0 = cam.project(...Object.values(to3D(0, 0, 0)), cx, cy, 1);
        const pxX = cam.project(...Object.values(to3D(6, 0, 0)), cx, cy, 1);
        const pxY = cam.project(...Object.values(to3D(0, 6, 0)), cx, cy, 1);
        const pxZ = cam.project(...Object.values(to3D(0, 0, 5)), cx, cy, 1);
        drawArrow(ctx, o0.sx, o0.sy, pxX.sx, pxX.sy, '#f87171', 2.4);
        drawArrow(ctx, o0.sx, o0.sy, pxY.sx, pxY.sy, '#4ade80', 2.4);
        drawArrow(ctx, o0.sx, o0.sy, pxZ.sx, pxZ.sy, '#60a5fa', 2.4);
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.fillStyle = '#f87171'; ctx.fillText('+X (m)', pxX.sx + 6, pxX.sy);
        ctx.fillStyle = '#4ade80'; ctx.fillText('+Y (m)', pxY.sx + 6, pxY.sy);
        ctx.fillStyle = '#60a5fa'; ctx.fillText('+Z (m)', pxZ.sx + 6, pxZ.sy);

        // Soccer Goal & Wall (in freekick mode)
        if (state.scenario === 'freekick') {
          // Goal posts at x = 22m, z = ±3.66m, h = 2.44m
          drawSeg3D(to3D(22, 0, -3.66), to3D(22, 2.44, -3.66), '#f8fafc', 3.5, cx, cy);
          drawSeg3D(to3D(22, 0, 3.66), to3D(22, 2.44, 3.66), '#f8fafc', 3.5, cx, cy);
          drawSeg3D(to3D(22, 2.44, -3.66), to3D(22, 2.44, 3.66), '#f8fafc', 3.5, cx, cy);
          // Wall at x = 9.15m (4 defenders)
          for (let z = -1.2; z <= 1.25; z += 0.8) {
            drawSeg3D(to3D(9.15, 0, z), to3D(9.15, 1.85, z), '#f59e0b', 6, cx, cy);
          }
        }

        // Ground shadow projection (ZX shadow!)
        if (state.trail.length > 1) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4;
          ctx.beginPath();
          state.trail.forEach((pt, i) => {
            const p = cam.project(...Object.values(to3D(pt.x, 0, pt.z)), cx, cy, 1);
            if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
          });
          ctx.stroke();
          ctx.setLineDash([]);

          // Actual 3D Trajectory
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
          ctx.beginPath();
          state.trail.forEach((pt, i) => {
            const p = cam.project(...Object.values(to3D(pt.x, pt.y, pt.z)), cx, cy, 1);
            if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
          });
          ctx.stroke();
        }

        // Ball
        const bp = cam.project(...Object.values(to3D(state.pos.x, state.pos.y, state.pos.z)), cx, cy, 1);
        drawSphere3D(ctx, bp.sx, bp.sy, 8 * bp.scale, '#ffffff', state.scenario === 'freekick' ? '#e2e8f0' : '#38bdf8', '#1e293b');

        ctx.fillStyle = state.status.includes('GOLAÇO') ? '#34d399' : '#e2e8f0';
        ctx.font = 'bold 14px Space Grotesk, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(state.status, W * 0.5, 30);

        const maxY = state.trail.reduce((m, p) => Math.max(m, p.y), 0);
        setTelemetry(telemetryEl, [
          ['Posição (x, y, z)', `(${state.pos.x.toFixed(1)}, ${state.pos.y.toFixed(1)}, ${state.pos.z.toFixed(1)}) m`],
          ['Altura Máx. y', `${maxY.toFixed(2)} m`],
          ['Tempo de Voo t', `${state.t.toFixed(2)} s`],
          ['Resultado', state.status],
        ]);
      },
      destroy() {
        cam.destroy();
      },
    };
  },
};
