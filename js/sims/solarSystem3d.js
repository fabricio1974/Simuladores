import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry } from '../ui.js';
import { createCamera3D, drawSphere3D, createSpaceSky3D, drawSpaceSky3D } from '../engine3d.js';

export const solarSystem3dSim = {
  id: 'solar-system-3d',
  year: 4,
  yearLabel: 'Astronomia • Sistema Solar 3D',
  cap: 'Astronomia — Órbitas Planetárias, Estações do Ano e Eclipses',
  title: 'Sistema Solar 3D, Estações do Ano e Eclipses',
  desc: 'Gire o Sistema Solar em 3D com velocidades keplerianas, entenda por que existem Estações do Ano (inclinação de 23,5°) e simule Fases da Lua e Eclipses Solar/Lunar.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const PLANETS = [
      { name: 'Mercúrio', r: 42, size: 4.0, period: 0.24, vOrb: 47.4, light: '#e2e8f0', main: '#94a3b8', dark: '#334155', au: 0.39, e: 0.20, inc: 0.06 },
      { name: 'Vênus', r: 62, size: 5.8, period: 0.62, vOrb: 35.0, light: '#fef08a', main: '#eab308', dark: '#854d0e', au: 0.72, e: 0.01, inc: 0.03 },
      { name: 'Terra', r: 86, size: 6.6, period: 1.0, vOrb: 29.8, light: '#7dd3fc', main: '#2563eb', dark: '#1e3a8a', au: 1.00, e: 0.02, inc: 0, hasMoon: true },
      { name: 'Marte', r: 112, size: 5.2, period: 1.88, vOrb: 24.1, light: '#fca5a5', main: '#dc2626', dark: '#7f1d1d', au: 1.52, e: 0.09, inc: 0.02 },
      { name: 'Júpiter', r: 152, size: 12.2, period: 11.86, vOrb: 13.1, light: '#fed7aa', main: '#d97706', dark: '#78350f', au: 5.20, e: 0.05, inc: 0.02 },
      { name: 'Saturno', r: 188, size: 10.4, period: 29.46, vOrb: 9.7, light: '#fef3c7', main: '#ca8a04', dark: '#713f12', au: 9.58, e: 0.06, inc: 0.04, rings: true },
      { name: 'Urano', r: 220, size: 7.8, period: 84.0, vOrb: 6.8, light: '#a5f3fc', main: '#06b6d4', dark: '#155e75', au: 19.2, e: 0.05, inc: 0.01 },
      { name: 'Netuno', r: 250, size: 7.6, period: 164.8, vOrb: 5.4, light: '#93c5fd', main: '#2563eb', dark: '#1e1b4b', au: 30.1, e: 0.01, inc: 0.03 },
      { name: 'Plutão', r: 282, size: 3.6, period: 248.0, vOrb: 4.7, light: '#e2e8f0', main: '#a8a29e', dark: '#44403c', au: 39.5, e: 0.25, inc: 0.29 },
    ];
    const asteroids = Array.from({ length: 95 }, () => ({
      r: 124 + Math.random() * 14,
      ang: Math.random() * Math.PI * 2,
      y: (Math.random() - 0.5) * 6,
    }));
    const sky3d = createSpaceSky3D(260);

    const state = {
      mode: 'solar', // 'solar' | 'seasons' | 'eclipses'
      playing: true,
      speed: 1.0,
      simYears: 0,
      focusPlanet: 2, // Terra default
      showHabitable: true,
      // Seasons
      orbitDeg: 0, // 0 = Dez (Solstício Verão Sul), 90 = Mar, 180 = Jun, 270 = Set
      tiltDeg: 23.5,
      // Eclipses
      moonDeg: 0, // 0 = Lua Nova (Eclipse Solar), 180 = Lua Cheia (Eclipse Lunar)
    };

    const cam = createCamera3D(canvas, { rotX: 0.55, rotY: 0.35, autoSpin: 0.08, canDrag: () => state.mode === 'solar' });

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };
    actionsEl.append(btnPlay);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Cena Astronômica',
      value: state.mode,
      columns: 3,
      options: [
        { value: 'solar', label: 'Sistema Solar' },
        { value: 'seasons', label: 'Estações' },
        { value: 'eclipses', label: 'Lua & Eclipses' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'solar') {
        addSlider(dynWrap, { label: 'Velocidade do Tempo', min: 0.1, max: 4.0, step: 0.1, value: state.speed, format: (v) => `${v.toFixed(1)} anos/s`, onChange: (v) => { state.speed = v; } });
        addButtonGroup(dynWrap, {
          label: 'Destacar Planeta',
          value: String(state.focusPlanet),
          columns: 4,
          options: PLANETS.map((p, idx) => ({ value: String(idx), label: p.name.slice(0, 4) })),
          onChange: (v) => { state.focusPlanet = Number(v); },
        });
        addCheckbox(dynWrap, { label: 'Mostrar Zona Habitável (Água Líquida)', checked: state.showHabitable, onChange: (v) => { state.showHabitable = v; } });
        addFormulaBox(dynWrap, [
          '3ª Lei de Kepler: T² / a³ = constante',
          'Planetas internos orbitam muito mais rápido que os externos!',
          'Arraste na tela para girar o plano da eclíptica em 3D.',
        ]);
      } else if (state.mode === 'seasons') {
        addSlider(dynWrap, { label: 'Posição na Órbita (Mês)', min: 0, max: 360, step: 1, value: Math.round(state.orbitDeg), unit: '°', onChange: (v) => { state.orbitDeg = v; state.playing = false; syncPlay(); } });
        addSlider(dynWrap, { label: 'Inclinação Axial da Terra', min: 0, max: 45, step: 0.5, value: state.tiltDeg, unit: '°', onChange: (v) => { state.tiltDeg = v; } });
        addFormulaBox(dynWrap, [
          'As estações NÃO dependem da distância ao Sol, mas da inclinação de 23,5°!',
          'Se a inclinação fosse 0°, não haveria estações do ano.',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Posição da Lua na Órbita', min: 0, max: 360, step: 1, value: Math.round(state.moonDeg), unit: '°', onChange: (v) => { state.moonDeg = v; state.playing = false; syncPlay(); } });
        addButtonGroup(dynWrap, {
          label: 'Alinhamentos',
          value: '',
          columns: 2,
          options: [
            { value: '180', label: '🌑 Eclipse Solar' },
            { value: '0', label: '🌕 Eclipse Lunar' },
            { value: '90', label: '🌗 Quarto Minguante' },
            { value: '270', label: '🌓 Quarto Crescente' },
          ],
          onChange: (v) => { state.moonDeg = Number(v); state.playing = false; syncPlay(); },
        });
        addFormulaBox(dynWrap, [
          'Eclipse Solar: Sol → Lua → Terra (Lua Nova)',
          'Eclipse Lunar: Sol → Terra → Lua (Lua Cheia na sombra da Terra)',
        ]);
      }
    }
    buildControls();

    // Background stars
    const stars = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.4, a: 0.25 + Math.random() * 0.65 }));

    return {
      update(dt) {
        if (state.mode === 'solar') {
          cam.update(dt, state.playing);
          if (state.playing) state.simYears += dt * state.speed * 0.35;
        } else if (state.mode === 'seasons' && state.playing) {
          state.orbitDeg = (state.orbitDeg + dt * 28) % 360;
        } else if (state.mode === 'eclipses' && state.playing) {
          state.moonDeg = (state.moonDeg + dt * 36) % 360;
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.52;
        if (state.mode === 'solar') {
          drawSpaceSky3D(ctx, cam, sky3d, cx, cy, W, H);
        } else {
          for (const s of stars) {
            ctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (state.mode === 'solar') {
          const sunP = cam.project(0, 0, 0, cx, cy, 1);

          // Helper for eccentric inclined planet position
          const planetPos = (pl, ang) => {
            const x0 = Math.cos(ang) * pl.r - pl.r * (pl.e || 0) * 0.65;
            const z0 = Math.sin(ang) * pl.r * Math.sqrt(1 - (pl.e || 0) * (pl.e || 0) * 0.5);
            const y0 = Math.sin(ang) * pl.r * Math.sin(pl.inc || 0);
            return { x: x0, y: y0, z: z0 };
          };

          // Helper to draw back or front half of all orbits (true Z-sorting vs Sun!)
          const drawOrbitsHalf = (front) => {
            PLANETS.forEach((pl, idx) => {
              const focused = idx === state.focusPlanet;
              ctx.strokeStyle = focused ? 'rgba(56, 189, 248, 0.78)' : front ? 'rgba(148, 163, 184, 0.28)' : 'rgba(148, 163, 184, 0.16)';
              ctx.lineWidth = focused ? 2 : 1.1;
              const segs = 60;
              let prev = null;
              for (let i = 0; i <= segs; i++) {
                const a = (i / segs) * Math.PI * 2;
                const pos = planetPos(pl, a);
                const p = cam.project(pos.x, pos.y, pos.z, cx, cy, 1);
                if (prev) {
                  const midZ = (prev.z + p.z) * 0.5;
                  if ((front && midZ >= sunP.z) || (!front && midZ < sunP.z)) {
                    ctx.beginPath(); ctx.moveTo(prev.sx, prev.sy); ctx.lineTo(p.sx, p.sy); ctx.stroke();
                  }
                }
                prev = p;
              }
            });
          };

          // Habitable Zone 3D ring (around Earth's orbit r=86)
          if (state.showHabitable) {
            ctx.save();
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
            ctx.lineWidth = 16;
            ctx.beginPath();
            for (let i = 0; i <= 56; i++) {
              const a = (i / 56) * Math.PI * 2;
              const p = cam.project(Math.cos(a) * 86, 0, Math.sin(a) * 86, cx, cy, 1);
              if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Back half of orbits (behind Sun)
          drawOrbitsHalf(false);

          // Asteroid belt between Mars & Jupiter
          ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
          for (const ast of asteroids) {
            const a = ast.ang + state.simYears * 0.45;
            const p = cam.project(Math.cos(a) * ast.r, ast.y, Math.sin(a) * ast.r, cx, cy, 1);
            ctx.fillRect(p.sx, p.sy, 1.8, 1.8);
          }

          // Depth sort Sun + Planets + Earth's Moon + Halley's Comet
          const bodies = [{ type: 'sun', p: sunP }];
          for (const pl of PLANETS) {
            const ang = (state.simYears / pl.period) * Math.PI * 2;
            const pos = planetPos(pl, ang);
            const p = cam.project(pos.x, pos.y, pos.z, cx, cy, 1);
            bodies.push({ type: 'planet', pl, pos, p });
            if (pl.hasMoon) {
              const mAng = state.simYears * 13.3 * Math.PI * 2;
              const mp = cam.project(pos.x + Math.cos(mAng) * 14, pos.y, pos.z + Math.sin(mAng) * 14, cx, cy, 1);
              bodies.push({ type: 'moon', p: mp });
            }
          }
          // Halley's Comet (eccentric orbit with tail pointing away from Sun!)
          const cAng = (state.simYears / 6.5) * Math.PI * 2;
          const cx3 = Math.cos(cAng) * 195 - 145;
          const cz3 = Math.sin(cAng) * 95;
          const cy3 = Math.sin(cAng) * 32;
          const cp = cam.project(cx3, cy3, cz3, cx, cy, 1);
          bodies.push({ type: 'comet', pos: { x: cx3, y: cy3, z: cz3 }, p: cp });

          bodies.sort((a, b) => a.p.z - b.p.z);

          let sunDrawn = false;
          for (const b of bodies) {
            if (!sunDrawn && b.p.z > sunP.z) {
              drawOrbitsHalf(true);
              sunDrawn = true;
            }
            if (b.type === 'sun') {
              ctx.save();
              ctx.shadowColor = '#facc15';
              ctx.shadowBlur = 35;
              drawSphere3D(ctx, b.p.sx, b.p.sy, 20 * b.p.scale, '#fef9c3', '#facc15', '#ea580c');
              ctx.restore();
            } else if (b.type === 'moon') {
              drawSphere3D(ctx, b.p.sx, b.p.sy, 2.2 * b.p.scale, '#f8fafc', '#cbd5e1', '#475569');
            } else if (b.type === 'comet') {
              // Tail away from Sun (0,0,0)
              const d = Math.hypot(b.pos.x, b.pos.y, b.pos.z) || 1;
              const tailEnd = cam.project(b.pos.x + (b.pos.x / d) * 34, b.pos.y + (b.pos.y / d) * 34, b.pos.z + (b.pos.z / d) * 34, cx, cy, 1);
              ctx.save();
              const tg = ctx.createLinearGradient(b.p.sx, b.p.sy, tailEnd.sx, tailEnd.sy);
              tg.addColorStop(0, 'rgba(125, 211, 252, 0.85)');
              tg.addColorStop(1, 'rgba(125, 211, 252, 0)');
              ctx.strokeStyle = tg; ctx.lineWidth = 4 * b.p.scale; ctx.lineCap = 'round';
              ctx.beginPath(); ctx.moveTo(b.p.sx, b.p.sy); ctx.lineTo(tailEnd.sx, tailEnd.sy); ctx.stroke();
              ctx.restore();
              drawSphere3D(ctx, b.p.sx, b.p.sy, 3.2 * b.p.scale, '#ffffff', '#7dd3fc', '#0369a1');
              ctx.fillStyle = '#7dd3fc'; ctx.font = '9px Inter, sans-serif'; ctx.textAlign = 'center';
              ctx.fillText('Cometa', b.p.sx, b.p.sy - 8);
            } else {
              const r = b.pl.size * b.p.scale;
              if (b.pl.rings) {
                ctx.save();
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
                ctx.lineWidth = 3 * b.p.scale;
                ctx.beginPath();
                ctx.ellipse(b.p.sx, b.p.sy, r * 2.1, r * 0.65, -0.25, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
              drawSphere3D(ctx, b.p.sx, b.p.sy, r, b.pl.light, b.pl.main, b.pl.dark);
              ctx.fillStyle = '#cbd5e1';
              ctx.font = '10px Inter, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(b.pl.name, b.p.sx, b.p.sy - r - 6);
            }
          }
          if (!sunDrawn) drawOrbitsHalf(true);

          const fp = PLANETS[state.focusPlanet] || PLANETS[2];
          setTelemetry(telemetryEl, [
            ['Planeta em Foco', `${fp.name} (${fp.au} UA)`],
            ['Período Orbital', `${fp.period} anos`],
            ['Vel. Orbital Média', `${fp.vOrb} km/s`],
            ['Tempo Simulado', `${state.simYears.toFixed(2)} anos`],
          ]);
        } else if (state.mode === 'seasons') {
          // Elliptical orbit view
          const rx = 260, ry = 115;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Sun at center
          ctx.save();
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 40;
          drawSphere3D(ctx, cx, cy, 34, '#fef9c3', '#facc15', '#ea580c');
          ctx.restore();

          // Earth position
          const rad = (state.orbitDeg * Math.PI) / 180;
          const ex = cx + Math.cos(rad) * rx;
          const ey = cy + Math.sin(rad) * ry;
          const tiltRad = (state.tiltDeg * Math.PI) / 180;

          // Sunlight rays to Earth
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy); ctx.lineTo(ex, ey);
          ctx.stroke();

          // Earth sphere
          drawSphere3D(ctx, ex, ey, 22, '#7dd3fc', '#2563eb', '#1e3a8a');

          // Earth tilted rotation axis (always points in same inertial direction!)
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ex - Math.sin(tiltRad) * 38, ey - Math.cos(tiltRad) * 38);
          ctx.lineTo(ex + Math.sin(tiltRad) * 38, ey + Math.cos(tiltRad) * 38);
          ctx.stroke();

          // Equator line
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(ex - Math.cos(tiltRad) * 22, ey + Math.sin(tiltRad) * 22);
          ctx.lineTo(ex + Math.cos(tiltRad) * 22, ey - Math.sin(tiltRad) * 22);
          ctx.stroke();

          // Season determination (0° = right -> North tilted away = Verão no Sul / Inverno no Norte)
          const d = ((state.orbitDeg % 360) + 360) % 360;
          let sul = 'Verão', norte = 'Inverno', mes = 'Dezembro (Solstício)';
          if (d >= 45 && d < 135) { sul = 'Outono'; norte = 'Primavera'; mes = 'Março (Equinócio)'; }
          else if (d >= 135 && d < 225) { sul = 'Inverno'; norte = 'Verão'; mes = 'Junho (Solstício)'; }
          else if (d >= 225 && d < 315) { sul = 'Primavera'; norte = 'Outono'; mes = 'Setembro (Equinócio)'; }

          if (state.tiltDeg < 1) { sul = 'Sem estações'; norte = 'Sem estações'; }

          // Zoomed Solar Incidence Inset (top-right)
          const ix = W - 116, iy = 88, ir = 32;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.beginPath(); ctx.roundRect(ix - 74, iy - 54, 148, 114, 10); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#cbd5e1'; ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Incidência Solar', ix, iy - 39);
          // Parallel sunbeams from left
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)'; ctx.lineWidth = 1.6;
          [-18, 0, 18].forEach((dy) => {
            ctx.beginPath(); ctx.moveTo(ix - 64, iy + 6 + dy); ctx.lineTo(ix - ir - 2, iy + 6 + dy); ctx.stroke();
          });
          // Zoomed Earth + day/night terminator + tilted axis
          drawSphere3D(ctx, ix + 6, iy + 6, ir, '#7dd3fc', '#2563eb', '#1e3a8a');
          ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
          ctx.beginPath(); ctx.arc(ix + 6, iy + 6, ir, -Math.PI / 2, Math.PI / 2); ctx.fill();
          const effTilt = tiltRad * Math.cos(rad);
          ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ix + 6 - Math.sin(effTilt) * 40, iy + 6 - Math.cos(effTilt) * 40);
          ctx.lineTo(ix + 6 + Math.sin(effTilt) * 40, iy + 6 + Math.cos(effTilt) * 40);
          ctx.stroke();

          setTelemetry(telemetryEl, [
            ['Época do Ano', mes],
            ['Hemisfério Sul (Brasil)', sul],
            ['Hemisfério Norte', norte],
            ['Inclinação Axial', `${state.tiltDeg.toFixed(1)}°`],
          ]);
        } else {
          // Moon Phases & Eclipses
          // Sun light coming from LEFT
          ctx.save();
          const sunGrad = ctx.createRadialGradient(40, cy, 10, 40, cy, 140);
          sunGrad.addColorStop(0, '#fef08a');
          sunGrad.addColorStop(0.5, '#f59e0b');
          sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = sunGrad;
          ctx.beginPath();
          ctx.arc(40, cy, 140, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          const earthX = W * 0.56, earthY = cy, orbitR = 160;
          // Earth shadow cone (umbra to the right)
          ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
          ctx.beginPath();
          ctx.moveTo(earthX, earthY - 30);
          ctx.lineTo(W - 20, earthY - 12);
          ctx.lineTo(W - 20, earthY + 12);
          ctx.lineTo(earthX, earthY + 30);
          ctx.closePath();
          ctx.fill();

          // Moon orbit
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(earthX, earthY, orbitR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Moon position (0° = right = Full Moon / Lunar Eclipse; 180° = left = New Moon / Solar Eclipse)
          const rad = (state.moonDeg * Math.PI) / 180;
          const mx = earthX + Math.cos(rad) * orbitR;
          const my = earthY + Math.sin(rad) * orbitR;

          const isLunarEclipse = Math.abs(((state.moonDeg + 180) % 360) - 180) < 10;
          const isSolarEclipse = Math.abs(state.moonDeg - 180) < 10;

          // Moon shadow if near solar eclipse
          if (isSolarEclipse) {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
            ctx.beginPath();
            ctx.moveTo(mx, my - 11);
            ctx.lineTo(earthX - 24, earthY - 4);
            ctx.lineTo(earthX - 24, earthY + 4);
            ctx.lineTo(mx, my + 11);
            ctx.closePath();
            ctx.fill();
          }

          // Earth
          drawSphere3D(ctx, earthX, earthY, 30, '#7dd3fc', '#2563eb', '#0f172a');
          // Moon (reddish during lunar eclipse!)
          if (isLunarEclipse) {
            drawSphere3D(ctx, mx, my, 12, '#fca5a5', '#b91c1c', '#450a0a');
          } else {
            drawSphere3D(ctx, mx, my, 12, '#f8fafc', '#cbd5e1', '#334155');
          }

          // Phase preview inset (top right)
          const px = W - 110, py = 95, pr = 36;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.beginPath(); ctx.roundRect(px - 62, py - 56, 124, 118, 10); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#cbd5e1'; ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Vista da Terra', px, py - 42);

          // Lit fraction
          const illum = (1 + Math.cos(rad)) / 2; // 1 at 0° (Full), 0 at 180° (New)
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(px, py + 4, pr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = isLunarEclipse ? '#b91c1c' : '#f1f5f9';
          ctx.beginPath();
          ctx.arc(px, py + 4, pr, -Math.PI / 2, Math.PI / 2, Math.sin(rad) > 0);
          ctx.ellipse(px, py + 4, Math.abs(Math.cos(rad)) * pr, pr, 0, Math.PI / 2, -Math.PI / 2, Math.cos(rad) > 0);
          ctx.fill();

          const phaseName = isSolarEclipse ? '🌑 ECLIPSE SOLAR!' : isLunarEclipse ? '🔴 ECLIPSE LUNAR!' : illum > 0.85 ? '🌕 Lua Cheia' : illum < 0.15 ? '🌑 Lua Nova' : Math.sin(rad) < 0 ? '🌓 Quarto Crescente' : '🌗 Quarto Minguante';
          setTelemetry(telemetryEl, [
            ['Fase / Evento', phaseName],
            ['Face Iluminada', `${Math.round(illum * 100)}%`],
            ['Ângulo Orbital', `${Math.round(state.moonDeg)}°`],
          ]);
        }
      },
      destroy() {
        cam.destroy();
      },
    };
  },
};
