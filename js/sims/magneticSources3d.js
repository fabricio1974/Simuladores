import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow } from '../ui.js';
import { createCamera3D, drawSphere3D } from '../engine3d.js';

export const magneticSources3dSim = {
  id: 'magnetic-sources-3d',
  year: 3,
  yearLabel: '3º Ano • Eletromagnetismo 3D',
  cap: 'Cap. 13 — Fontes de Campo Magnético (Oersted, Espira e Solenoide)',
  title: 'Fontes de Campo Magnético 3D (Oersted & Solenoide)',
  desc: 'Gire em 3D para visualizar o campo magnético B gerado por fio reto, espira circular, solenoide com núcleo de ferro e dois fios paralelos (Regra da Mão Direita).',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'wire', // 'wire' | 'loop' | 'solenoid' | 'parallel'
      current: 5.0, // A (can be negative to reverse)
      probeCm: 5, // cm from wire
      turns: 8,
      ironCore: false,
      sameDir: true, // for parallel wires
      playing: true,
      phase: 0,
    };

    const cam = createCamera3D(canvas, { rotX: 0.42, rotY: 0.55, autoSpin: 0.22 });

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnInv = document.createElement('button');
    btnInv.className = 'btn';
    btnInv.textContent = '⇄ Inverter Corrente';
    btnInv.onclick = () => { state.current = -state.current; buildControls(); };
    actionsEl.append(btnPlay, btnInv);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Condutor 3D',
      value: state.mode,
      columns: 2,
      options: [
        { value: 'wire', label: 'Fio Reto (Oersted)' },
        { value: 'loop', label: 'Espira Circular' },
        { value: 'solenoid', label: 'Solenoide 3D' },
        { value: 'parallel', label: '2 Fios Paralelos' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      addSlider(dynWrap, { label: 'Corrente Elétrica (i)', min: -12, max: 12, step: 0.5, value: state.current, unit: ' A', onChange: (v) => { state.current = v; } });
      if (state.mode === 'wire') {
        addSlider(dynWrap, { label: 'Distância da Bússola (r)', min: 2, max: 20, step: 1, value: state.probeCm, unit: ' cm', onChange: (v) => { state.probeCm = v; } });
      }
      if (state.mode === 'solenoid') {
        addSlider(dynWrap, { label: 'Nº de Espiras (N)', min: 4, max: 14, step: 1, value: state.turns, onChange: (v) => { state.turns = v; } });
        addCheckbox(dynWrap, { label: 'Inserir Núcleo de Ferro (Eletroímã)', checked: state.ironCore, onChange: (v) => { state.ironCore = v; } });
      }
      if (state.mode === 'parallel') {
        addCheckbox(dynWrap, { label: 'Correntes no mesmo sentido (Atração)', checked: state.sameDir, onChange: (v) => { state.sameDir = v; } });
      }
      addFormulaBox(dynWrap, [
        'Fio reto: B = μ₀·i / (2π·r)',
        'Espira (centro): B = μ₀·i / (2R)',
        'Solenoide: B = μ₀·(N/L)·i  (Regra da Mão Direita!)',
      ]);
    }
    buildControls();

    const mu0 = 4 * Math.PI * 1e-7;

    function draw3DCircle(cx, cy, r, yPos, color, dirSign) {
      const segs = 36;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const p = cam.project(Math.cos(a) * r, yPos, Math.sin(a) * r, cx, cy, 1);
        if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();

      // Animated arrow on circle
      if (Math.abs(state.current) > 0.2) {
        const a = (state.phase * dirSign) % (Math.PI * 2);
        const a2 = a + 0.18 * dirSign;
        const p1 = cam.project(Math.cos(a) * r, yPos, Math.sin(a) * r, cx, cy, 1);
        const p2 = cam.project(Math.cos(a2) * r, yPos, Math.sin(a2) * r, cx, cy, 1);
        drawArrow(ctx, p1.sx, p1.sy, p2.sx, p2.sy, '#38bdf8', 2.6);
      }
    }

    function drawCompass3D(cx, cy, x, y, z, bx, by, bz) {
      const p0 = cam.project(x, y, z, cx, cy, 1);
      const len = Math.hypot(bx, by, bz) || 1;
      const ux = (bx / len) * 24, uy = (by / len) * 24, uz = (bz / len) * 24;
      const pN = cam.project(x + ux, y + uy, z + uz, cx, cy, 1);
      const pS = cam.project(x - ux, y - uy, z - uz, cx, cy, 1);
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p0.sx, p0.sy, 20 * p0.scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(pN.sx, pN.sy); ctx.stroke();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(pS.sx, pS.sy); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 9px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('Bússola', p0.sx, p0.sy + 28 * p0.scale);
      ctx.restore();
    }

    return {
      update(dt) {
        cam.update(dt, state.playing);
        if (state.playing) state.phase += dt * Math.max(0.5, Math.abs(state.current) * 0.35);
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.52;
        const iAbs = Math.abs(state.current);
        const dir = state.current >= 0 ? 1 : -1;

        if (state.mode === 'wire') {
          // Vertical wire along Y
          const pTop = cam.project(0, -180, 0, cx, cy, 1);
          const pBot = cam.project(0, 180, 0, cx, cy, 1);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(pTop.sx, pTop.sy); ctx.lineTo(pBot.sx, pBot.sy);
          ctx.stroke();

          // Current arrow
          if (iAbs > 0.2) {
            const pA = cam.project(0, dir > 0 ? 70 : -70, 0, cx, cy, 1);
            const pB = cam.project(0, dir > 0 ? -70 : 70, 0, cx, cy, 1);
            drawArrow(ctx, pA.sx, pA.sy, pB.sx, pB.sy, '#fef08a', 3.4);
          }

          // Concentric B field rings
          [-90, 0, 90].forEach((yOff) => {
            [55, 105, 155].forEach((rad) => {
              draw3DCircle(cx, cy, rad, yOff, 'rgba(56, 189, 248, 0.55)', dir);
            });
          });
          // Oersted 3D Compass next to wire at distance r
          const probePx = 38 + state.probeCm * 7.5;
          drawCompass3D(cx, cy, probePx, 0, 0, 0, 0, dir);

          const B = (mu0 * iAbs) / (2 * Math.PI * (state.probeCm * 0.01));
          setTelemetry(telemetryEl, [
            ['Corrente i', `${state.current.toFixed(1)} A`],
            ['Distância r', `${state.probeCm} cm`],
            [`B (a ${state.probeCm} cm)`, `${(B * 1e6).toFixed(1)} µT`],
            ['Sentido de B', dir > 0 ? 'Anti-horário (vista superior)' : 'Horário (vista superior)'],
          ]);
        } else if (state.mode === 'loop') {
          // Circular wire in XZ plane
          const R = 110;
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 5;
          ctx.beginPath();
          for (let i = 0; i <= 48; i++) {
            const a = (i / 48) * Math.PI * 2;
            const p = cam.project(Math.cos(a) * R, 0, Math.sin(a) * R, cx, cy, 1);
            if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
          }
          ctx.stroke();

          // Central B axis arrow
          if (iAbs > 0.2) {
            const p1 = cam.project(0, dir * 130, 0, cx, cy, 1);
            const p2 = cam.project(0, -dir * 130, 0, cx, cy, 1);
            drawArrow(ctx, p1.sx, p1.sy, p2.sx, p2.sy, '#38bdf8', 3.6);
          }

          // Dipole-like B loops around wire
          for (let k = 0; k < 6; k++) {
            const phi = (k / 6) * Math.PI * 2;
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            for (let s = 0; s <= 28; s++) {
              const t = (s / 28) * Math.PI * 2;
              const rr = R + Math.cos(t) * 52;
              const yy = Math.sin(t) * 75;
              const p = cam.project(Math.cos(phi) * rr, yy, Math.sin(phi) * rr, cx, cy, 1);
              if (s === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
            }
            ctx.stroke();
          }

          const B = (mu0 * iAbs) / (2 * 0.10);
          setTelemetry(telemetryEl, [
            ['Corrente i', `${state.current.toFixed(1)} A`],
            ['B no centro (R=10cm)', `${(B * 1e6).toFixed(1)} µT`],
            ['Polo Norte', dir > 0 ? 'Face Superior (+Y)' : 'Face Inferior (−Y)'],
          ]);
        } else if (state.mode === 'solenoid') {
          const L = 240, R = 68;
          // Iron core
          if (state.ironCore) {
            const pL = cam.project(-L * 0.55, 0, 0, cx, cy, 1);
            const pR = cam.project(L * 0.55, 0, 0, cx, cy, 1);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
            ctx.lineWidth = 36;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pL.sx, pL.sy); ctx.lineTo(pR.sx, pR.sy);
            ctx.stroke();
          }

          // Helix coil
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          const pts = state.turns * 18;
          for (let i = 0; i <= pts; i++) {
            const u = i / pts;
            const x = -L / 2 + u * L;
            const a = u * state.turns * Math.PI * 2;
            const p = cam.project(x, Math.cos(a) * R, Math.sin(a) * R, cx, cy, 1);
            if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
          }
          ctx.stroke();

          // Uniform internal B lines
          if (iAbs > 0.2) {
            [-28, 0, 28].forEach((off) => {
              const p1 = cam.project(-dir * 165, off, 0, cx, cy, 1);
              const p2 = cam.project(dir * 165, off, 0, cx, cy, 1);
              drawArrow(ctx, p1.sx, p1.sy, p2.sx, p2.sy, '#38bdf8', state.ironCore ? 3.4 : 2.2);
            });
          }
          drawCompass3D(cx, cy, 185, 0, 0, dir, 0, 0);

          // 3D North & South Pole Badges at solenoid ends
          if (iAbs > 0.2) {
            const pNorth = cam.project(dir * (L * 0.56), -45, 0, cx, cy, 1);
            const pSouth = cam.project(-dir * (L * 0.56), -45, 0, cx, cy, 1);
            ctx.fillStyle = '#f43f5e'; ctx.font = 'bold 16px Space Grotesk, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('N', pNorth.sx, pNorth.sy);
            ctx.fillStyle = '#38bdf8';
            ctx.fillText('S', pSouth.sx, pSouth.sy);
          }

          const mult = state.ironCore ? 200 : 1;
          const B = mult * mu0 * (state.turns / 0.20) * iAbs;
          setTelemetry(telemetryEl, [
            ['Espiras N', `${state.turns}`],
            ['Núcleo de Ferro', state.ironCore ? 'Sim (μ_r ≈ 200×)' : 'Ar (vácuo)'],
            ['Campo Interno B', B > 1e-3 ? `${(B * 1000).toFixed(2)} mT` : `${(B * 1e6).toFixed(1)} µT`],
            ['Polo Norte', dir > 0 ? 'Direita (+X)' : 'Esquerda (−X)'],
          ]);
        } else {
          // Two parallel wires
          const d = 110;
          const dir2 = state.sameDir ? dir : -dir;
          [-d / 2, d / 2].forEach((wx, idx) => {
            const pT = cam.project(wx, -165, 0, cx, cy, 1);
            const pB = cam.project(wx, 165, 0, cx, cy, 1);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 5.5;
            ctx.beginPath(); ctx.moveTo(pT.sx, pT.sy); ctx.lineTo(pB.sx, pB.sy); ctx.stroke();

            const curD = idx === 0 ? dir : dir2;
            if (iAbs > 0.2) {
              const p1 = cam.project(wx, curD * 60, 0, cx, cy, 1);
              const p2 = cam.project(wx, -curD * 60, 0, cx, cy, 1);
              drawArrow(ctx, p1.sx, p1.sy, p2.sx, p2.sy, '#fef08a', 3);

              // Magnetic force between wires
              const attract = state.sameDir;
              const fDir = idx === 0 ? (attract ? 1 : -1) : (attract ? -1 : 1);
              const pf1 = cam.project(wx, 0, 0, cx, cy, 1);
              const pf2 = cam.project(wx + fDir * 60, 0, 0, cx, cy, 1);
              drawArrow(ctx, pf1.sx, pf1.sy, pf2.sx, pf2.sy, attract ? '#34d399' : '#f43f5e', 3.4);
            }
          });

          const fPerM = (mu0 * iAbs * iAbs) / (2 * Math.PI * 0.10);
          setTelemetry(telemetryEl, [
            ['Interação', state.sameDir ? 'ATRAÇÃO (mesmo sentido)' : 'REPULSÃO (sentidos opostos)'],
            ['Força por metro F/L', `${(fPerM * 1e6).toFixed(2)} µN/m`],
            ['Corrente i₁ = i₂', `${iAbs.toFixed(1)} A`],
          ]);
        }
      },
      destroy() {
        cam.destroy();
      },
    };
  },
};
