import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawArrow } from '../ui.js';
import { createCamera3D, drawSphere3D } from '../engine3d.js';

export const cosmologyRedshiftSim = {
  id: 'cosmology-redshift',
  year: 4,
  yearLabel: 'Astronomia • Cosmologia 3D',
  cap: 'Astronomia — Expansão do Universo, Lei de Hubble e Redshift',
  title: 'Expansão do Universo (Hubble) e Redshift 3D',
  desc: 'Observe o espaço 3D se expandindo: escolha qualquer galáxia como observador para ver que todas se afastam com v = H₀·d (sem centro do universo) e meça o Redshift espectral.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      H0: 70, // km/s/Mpc
      model: 'lambda', // 'lambda' (accelerating) | 'const' | 'crunch'
      scaleFactor: 1.0, // a(t) from 0.4 to 2.4
      crunchDir: 1,
      observerIdx: 0,
      playing: true,
    };

    const cam = createCamera3D(canvas, { rotX: 0.35, rotY: 0.45, autoSpin: 0.14 });

    // 18 galaxies distributed in 3D comoving coordinates (Mpc)
    const galaxies = [{ name: 'Via Láctea', x: 0, y: 0, z: 0 }];
    const names = ['Andrômeda', 'Virgo A', 'Centaurus A', 'Sombrero', 'Whirlpool', 'Coma-1', 'Perseus-A', 'Hydra-A', 'Fornax', 'Triângulo', 'NGC-1300', 'Abell-370', 'GN-z11', 'MACS-0647', 'Leo-I', 'Sculptor', 'Hercules'];
    for (let i = 0; i < names.length; i++) {
      const th = (i * 2.39996);
      const r = 45 + (i / names.length) * 145;
      const y = ((i % 5) - 2) * 34;
      galaxies.push({ name: names[i], x: Math.cos(th) * r, y, z: Math.sin(th) * r });
    }

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Big Bang (a=0,4)';
    btnReset.onclick = () => { state.scaleFactor = 0.4; state.playing = true; syncPlay(); };
    actionsEl.append(btnPlay, btnReset);

    addButtonGroup(controlsEl, {
      label: 'Modelo Cosmológico',
      value: state.model,
      columns: 3,
      options: [
        { value: 'lambda', label: 'ΛCDM (Acel.)' },
        { value: 'const', label: 'Constante' },
        { value: 'crunch', label: 'Big Crunch' },
      ],
      onChange: (v) => { state.model = v; state.crunchDir = 1; },
    });
    addSlider(controlsEl, { label: 'Constante de Hubble (H₀)', min: 40, max: 100, step: 2, value: state.H0, unit: ' km/s/Mpc', onChange: (v) => { state.H0 = v; } });
    addSlider(controlsEl, { label: 'Fator de Escala a(t)', min: 0.4, max: 2.2, step: 0.05, value: state.scaleFactor, format: (v) => `${v.toFixed(2)}×`, onChange: (v) => { state.scaleFactor = v; state.playing = false; syncPlay(); } });
    addButtonGroup(controlsEl, {
      label: 'Galáxia Observadora',
      value: String(state.observerIdx),
      columns: 2,
      options: [
        { value: '0', label: 'Via Láctea' },
        { value: '4', label: 'Sombrero' },
        { value: '8', label: 'Hydra-A' },
        { value: '12', label: 'Abell-370' },
      ],
      onChange: (v) => { state.observerIdx = Number(v); },
    });
    addFormulaBox(controlsEl, [
      'Lei de Hubble-Lemaître: v = H₀ · d',
      'Redshift cosmológico: z = (λ_obs − λ₀) / λ₀ ≈ v / c',
      'Troque a galáxia observadora: TODAS parecem estar no "centro"!',
    ]);

    return {
      update(dt) {
        cam.update(dt, state.playing);
        if (state.playing) {
          const baseRate = dt * (state.H0 / 480);
          if (state.model === 'lambda') {
            state.scaleFactor += baseRate * (0.65 + state.scaleFactor * 0.75); // dark energy acceleration
            if (state.scaleFactor > 2.2) state.scaleFactor = 0.4;
          } else if (state.model === 'const') {
            state.scaleFactor += baseRate;
            if (state.scaleFactor > 2.2) state.scaleFactor = 0.4;
          } else {
            state.scaleFactor += baseRate * 1.15 * state.crunchDir;
            if (state.scaleFactor >= 1.95) state.crunchDir = -1;
            if (state.scaleFactor <= 0.4) state.crunchDir = 1;
          }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.43;
        const obs = galaxies[state.observerIdx];

        // Expanding 3D spatial grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.lineWidth = 1;
        const gStep = 65 * state.scaleFactor;
        for (let k = -2; k <= 2; k++) {
          const a1 = cam.project(-2 * gStep, 0, k * gStep, cx, cy, 1);
          const a2 = cam.project(2 * gStep, 0, k * gStep, cx, cy, 1);
          ctx.beginPath(); ctx.moveTo(a1.sx, a1.sy); ctx.lineTo(a2.sx, a2.sy); ctx.stroke();

          const b1 = cam.project(k * gStep, 0, -2 * gStep, cx, cy, 1);
          const b2 = cam.project(k * gStep, 0, 2 * gStep, cx, cy, 1);
          ctx.beginPath(); ctx.moveTo(b1.sx, b1.sy); ctx.lineTo(b2.sx, b2.sy); ctx.stroke();
        }

        // Compute galaxies relative to chosen observer
        const list = galaxies.map((g, idx) => {
          const rx = (g.x - obs.x) * state.scaleFactor;
          const ry = (g.y - obs.y) * state.scaleFactor;
          const rz = (g.z - obs.z) * state.scaleFactor;
          const distMpc = Math.hypot(rx, ry, rz) * 1.2;
          const vRec = state.H0 * distMpc; // km/s
          const zShift = vRec / 300000;
          const p = cam.project(rx, ry, rz, cx, cy, 1);
          return { g, idx, rx, ry, rz, distMpc, vRec, zShift, p };
        });

        list.sort((a, b) => a.p.z - b.p.z);

        let maxDistItem = list[0];
        for (const it of list) {
          if (it.distMpc > maxDistItem.distMpc) maxDistItem = it;
          const isObs = it.idx === state.observerIdx;
          const r = (isObs ? 10 : 6.5) * it.p.scale;

          // Recession velocity vector
          if (!isObs && it.distMpc > 10) {
            const pTip = cam.project(it.rx * 1.18, it.ry * 1.18, it.rz * 1.18, cx, cy, 1);
            drawArrow(ctx, it.p.sx, it.p.sy, pTip.sx, pTip.sy, it.zShift > 0.04 ? '#f43f5e' : '#fbbf24', 1.8);
          }

          if (isObs) {
            drawSphere3D(ctx, it.p.sx, it.p.sy, r, '#bbf7d0', '#34d399', '#065f46');
          } else {
            // Color shifts redder with larger redshift z!
            const red = it.zShift > 0.05;
            drawSphere3D(ctx, it.p.sx, it.p.sy, r, red ? '#fecaca' : '#e0f2fe', red ? '#f43f5e' : '#38bdf8', red ? '#881337' : '#1e3a8a');
          }

          if (isObs || it.idx % 3 === 0) {
            ctx.fillStyle = isObs ? '#34d399' : '#cbd5e1';
            ctx.font = '10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(isObs ? `${it.g.name} (Você)` : it.g.name, it.p.sx, it.p.sy - r - 5);
          }
        }

        // Redshift Spectral Comparison Bar at bottom
        const sx = 60, sy = H - 84, sw = W - 120, sh = 46;
        ctx.fillStyle = '#020617';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 8); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Espectro (Repouso em cima vs. Galáxia distante "${maxDistItem.g.name}" com Redshift z = ${maxDistItem.zShift.toFixed(3)} embaixo)`, sx, sy - 8);

        const restLines = [410, 434, 486, 656];
        const mapLam = (nm) => sx + ((nm - 380) / (820 - 380)) * sw;
        for (const nm of restLines) {
          // Rest line (top half)
          const x0 = mapLam(nm);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(x0, sy + 4); ctx.lineTo(x0, sy + sh / 2 - 2); ctx.stroke();

          // Redshifted line (bottom half)
          const xObs = mapLam(nm * (1 + maxDistItem.zShift * 2.2));
          if (xObs <= sx + sw - 4) {
            ctx.strokeStyle = '#f43f5e';
            ctx.beginPath(); ctx.moveTo(xObs, sy + sh / 2 + 2); ctx.lineTo(xObs, sy + sh - 4); ctx.stroke();
          }
        }

        // Stretched Photon Wave inset (top-left) showing lambda proportional to a(t)
        const wx = 22, wy = 22, ww = 186, wh = 76;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(wx, wy, ww, wh, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 10px Inter, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`Fóton no Espaço (λ ∝ a(t))`, wx + 8, wy + 15);
        const waveCol = state.scaleFactor < 0.8 ? '#818cf8' : state.scaleFactor < 1.25 ? '#38bdf8' : state.scaleFactor < 1.65 ? '#facc15' : '#f43f5e';
        ctx.strokeStyle = waveCol; ctx.lineWidth = 2.4;
        ctx.beginPath();
        const freq = 0.24 / Math.max(0.35, state.scaleFactor);
        for (let i = 0; i <= 150; i++) {
          const px = wx + 14 + (i / 150) * (ww - 28);
          const py = wy + 46 + Math.sin(i * freq) * 16;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Mini Hubble Law Plot (v vs d) in top-right corner
        const hx = W - 210, hy = 22, hw = 186, hh = 112;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(hx, hy, hw, hh, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 10px Inter, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`Lei de Hubble: v = H₀·d`, hx + 8, hy + 15);
        // Regression line
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(hx + 14, hy + hh - 16); ctx.lineTo(hx + hw - 12, hy + 26); ctx.stroke();
        // Plot galaxy points
        const maxD = Math.max(100, maxDistItem.distMpc * 1.05);
        for (const it of list) {
          if (it.idx === state.observerIdx) continue;
          const px = hx + 14 + (it.distMpc / maxD) * (hw - 26);
          const py = hy + hh - 16 - (it.distMpc / maxD) * (hh - 42);
          ctx.fillStyle = it.zShift > 0.05 ? '#f43f5e' : '#38bdf8';
          ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#94a3b8'; ctx.font = '9px JetBrains Mono, monospace'; ctx.textAlign = 'right';
        ctx.fillText('d (Mpc) →', hx + hw - 8, hy + hh - 5);

        const tHubbleGyr = 977.8 / state.H0; // ~13.97 Gyr at H0=70
        const tCMB = 2.725 / state.scaleFactor;
        const phaseLbl = state.model === 'crunch' && state.crunchDir < 0 ? 'Contração (Blueshift!)' : state.model === 'lambda' ? 'Acelerada (Energia Escura)' : 'Expansão Constante';
        setTelemetry(telemetryEl, [
          ['Modelo / Fase', phaseLbl],
          ['Observador', obs.name],
          ['Fator de Escala a(t)', `${state.scaleFactor.toFixed(2)}×`],
          ['Temp. CMB (2,73K/a)', `${tCMB.toFixed(2)} K`],
          ['Tempo de Hubble (1/H₀)', `${tHubbleGyr.toFixed(1)} bi anos`],
        ]);
      },
      destroy() {
        cam.destroy();
      },
    };
  },
};
