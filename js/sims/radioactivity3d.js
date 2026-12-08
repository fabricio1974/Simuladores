import { addSlider, addSelect, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';
import { createCamera3D, drawSphere3D, depthAlpha } from '../engine3d.js';

const ISOTOPES = {
  I131: { name: 'Iodo-131 (¹³¹I → ¹³¹Xe)', halfLifeLabel: '8,0 dias', emission: 'β⁻', parentCol: '#a855f7', childCol: '#475569', rayCol: '#38bdf8' },
  C14:  { name: 'Carbono-14 (¹⁴C → ¹⁴N)', halfLifeLabel: '5.730 anos', emission: 'β⁻', parentCol: '#f97316', childCol: '#475569', rayCol: '#38bdf8' },
  Ra226:{ name: 'Rádio-226 (²²⁶Ra → ²²²Rn)', halfLifeLabel: '1.600 anos', emission: 'α', parentCol: '#ef4444', childCol: '#475569', rayCol: '#fbbf24' },
  Co60: { name: 'Cobalto-60 (⁶⁰Co → ⁶⁰Ni)', halfLifeLabel: '5,27 anos', emission: 'β⁻ + γ', parentCol: '#22c55e', childCol: '#475569', rayCol: '#c084fc' },
};

export const radioactivity3dSim = {
  id: 'radioactivity-3d',
  year: 3,
  yearLabel: '3º Ano • Física Nuclear',
  cap: 'Cap. 20 — Radioatividade, Meia-Vida e Blindagem 3D',
  title: 'Radioatividade, Meia-Vida e Blindagem 3D',
  desc: 'Observe um bloco 3D rotacionável de 125 núcleos radioativos decaindo em tempo real ou arraste placas de Papel, Alumínio e Chumbo diante de feixes α, β⁻ e γ!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'decay3d', // 'decay3d' | 'shield'
      isotopeKey: 'I131',
      speed: 1.0, // half-lives per 6 seconds
      playing: true,
      elapsedHalfLives: 0,
      nuclei: [],
      emitted3D: [],
      history: [],
      showHalfLifeLines: true,
      // Mode B: Shielding & Deflection
      plates: [
        { id: 'paper', label: 'Papel', x: 265, y: 240, w: 18, h: 170, color: '#e2e8f0', blocks: ['alpha'] },
        { id: 'alum', label: 'Alumínio', x: 370, y: 240, w: 24, h: 170, color: '#94a3b8', blocks: ['alpha', 'beta'] },
        { id: 'lead', label: 'Chumbo (Pb)', x: 485, y: 240, w: 34, h: 170, color: '#475569', blocks: ['alpha', 'beta', 'gamma'] },
      ],
      draggingPlate: null,
      dragOffset: { x: 0, y: 0 },
      deflectField: false,
      rays: [],
      spawnTimer: 0,
      geigerCounts: 0,
      geigerRate: 0,
    };

    const cam = createCamera3D(canvas, {
      rotX: 0.34,
      rotY: 0.55,
      autoSpin: 0.22,
      focal: 680,
      canDrag: () => state.mode === 'decay3d',
    });

    function resetSample() {
      state.nuclei = [];
      state.emitted3D = [];
      state.elapsedHalfLives = 0;
      const step = 36;
      for (let ix = -2; ix <= 2; ix++) {
        for (let iy = -2; iy <= 2; iy++) {
          for (let iz = -2; iz <= 2; iz++) {
            state.nuclei.push({
              x: ix * step,
              y: iy * step,
              z: iz * step,
              decayed: false,
              flash: 0,
            });
          }
        }
      }
      state.history = [{ t: 0, n: state.nuclei.length }];
    }
    resetSample();

    function decayOne(nuc) {
      if (nuc.decayed) return;
      nuc.decayed = true;
      nuc.flash = 1.0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 150;
      state.emitted3D.push({
        x: nuc.x, y: nuc.y, z: nuc.z,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.sin(phi) * Math.sin(theta) * speed,
        vz: Math.cos(phi) * speed,
        life: 1.0,
        color: ISOTOPES[state.isotopeKey].rayCol,
      });
    }

    // Actions
    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn primary';
    resetBtn.textContent = '↻ Nova Amostra (125)';
    resetBtn.onclick = resetSample;

    const stepHalfBtn = document.createElement('button');
    stepHalfBtn.className = 'btn';
    stepHalfBtn.textContent = '+1 Meia-Vida (T½)';
    stepHalfBtn.onclick = () => {
      if (state.mode !== 'decay3d') {
        state.mode = 'decay3d';
        modeGrp.setActive('decay3d');
      }
      state.elapsedHalfLives += 1.0;
      for (const n of state.nuclei) {
        if (!n.decayed && Math.random() < 0.5) decayOne(n);
      }
      const rem = state.nuclei.filter((n) => !n.decayed).length;
      state.history.push({ t: state.elapsedHalfLives, n: rem });
    };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    const resetPlates = () => {
      const defaults = { paper: 265, alum: 370, lead: 485 };
      for (const pl of state.plates) {
        pl.x = defaults[pl.id];
        pl.y = 240;
      }
    };

    const resetPlatesBtn = document.createElement('button');
    resetPlatesBtn.className = 'btn';
    resetPlatesBtn.textContent = '↺ Resetar Placas';
    resetPlatesBtn.onclick = () => {
      state.mode = 'shield';
      modeGrp.setActive('shield');
      resetPlates();
    };

    actionsEl.append(resetBtn, stepHalfBtn, resetPlatesBtn, pauseBtn);

    // Controls
    const modeGrp = addButtonGroup(controlsEl, {
      label: 'Experimento Nuclear',
      columns: 2,
      value: state.mode,
      options: [
        { value: 'decay3d', label: 'Meia-Vida 3D' },
        { value: 'shield', label: 'Blindagem α, β, γ' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addSelect(controlsEl, {
      label: 'Isótopo Radioativo',
      value: state.isotopeKey,
      options: Object.entries(ISOTOPES).map(([k, v]) => ({ value: k, label: `${v.name} • T½=${v.halfLifeLabel}` })),
      onChange: (k) => { state.isotopeKey = k; resetSample(); },
    });

    addSlider(controlsEl, {
      label: 'Velocidade do Tempo',
      min: 0.2, max: 3.0, step: 0.2, value: state.speed, unit: '×',
      onChange: (v) => { state.speed = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Linhas de meia-vida (50%, 25%, 12,5%)',
      checked: state.showHalfLifeLines,
      onChange: (v) => { state.showHalfLifeLines = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Ativar Campo Elétrico (Desvio α, β⁻, γ)',
      checked: state.deflectField,
      onChange: (v) => { state.deflectField = v; },
    });

    addFormulaBox(controlsEl, [
      'N(t) = N₀ · (1/2)^(t / T½)',
      'α (+2e): barrada pelo Papel',
      'β⁻ (−e): barrada pelo Alumínio',
      'γ (0): atenuada pelo Chumbo (Pb)'
    ]);

    // Canvas interaction: drag shielding plates in Mode B, click nucleus to force decay in Mode A
    let lastProjectedNuclei = [];
    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'shield') {
        for (let i = state.plates.length - 1; i >= 0; i--) {
          const pl = state.plates[i];
          if (mx >= pl.x - 10 && mx <= pl.x + pl.w + 10 && my >= pl.y - pl.h / 2 - 12 && my <= pl.y + pl.h / 2 + 12) {
            state.draggingPlate = pl;
            state.dragOffset = { x: pl.x - mx, y: pl.y - my };
            return;
          }
        }
      }
    };

    const onMove = (e) => {
      if (!state.draggingPlate) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      state.draggingPlate.x = Math.max(165, Math.min(640, mx + state.dragOffset.x));
      state.draggingPlate.y = Math.max(95, Math.min(canvas.height - 95, my + state.dragOffset.y));
    };

    const onUp = (e) => {
      if (state.draggingPlate) {
        state.draggingPlate = null;
        return;
      }
      if (state.mode === 'decay3d' && e.target === canvas && cam.movedDist < 6) {
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
        const my = (e.clientY - rect.top) * (canvas.height / rect.height);
        for (let i = lastProjectedNuclei.length - 1; i >= 0; i--) {
          const item = lastProjectedNuclei[i];
          if (!item.n.decayed && Math.hypot(mx - item.p.sx, my - item.p.sy) < 14) {
            decayOne(item.n);
            return;
          }
        }
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      if (state.mode === 'decay3d') {
        cam.update(dt, state.playing);
        if (state.playing && state.elapsedHalfLives < 5.0) {
          const dHalf = (dt * state.speed) / 5.5;
          state.elapsedHalfLives += dHalf;
          // Exact Poisson decay probability per step: p = 1 - 2^(-dHalf)
          const prob = 1 - Math.pow(0.5, dHalf);
          for (const n of state.nuclei) {
            if (!n.decayed && Math.random() < prob) decayOne(n);
            if (n.flash > 0) n.flash = Math.max(0, n.flash - dt * 2.5);
          }
          const rem = state.nuclei.filter((n) => !n.decayed).length;
          const last = state.history[state.history.length - 1];
          if (!last || state.elapsedHalfLives - last.t > 0.06) {
            state.history.push({ t: state.elapsedHalfLives, n: rem });
          }
        }
        for (let i = state.emitted3D.length - 1; i >= 0; i--) {
          const em = state.emitted3D[i];
          em.x += em.vx * dt;
          em.y += em.vy * dt;
          em.z += em.vz * dt;
          em.life -= dt * 1.1;
          if (em.life <= 0) state.emitted3D.splice(i, 1);
        }

        const rem = state.nuclei.filter((n) => !n.decayed).length;
        const iso = ISOTOPES[state.isotopeKey];
        setTelemetry(telemetryEl, [
          ['Isótopo', iso.name],
          ['Emissão', iso.emission],
          ['Tempo', `${state.elapsedHalfLives.toFixed(2)} T½`],
          ['Restantes (N)', `${rem} / 125 (${((rem / 125) * 100).toFixed(0)}%)`],
          ['Teórico', `${(125 * Math.pow(0.5, state.elapsedHalfLives)).toFixed(1)}`],
        ]);
      } else {
        // Mode B: Shielding & Deflection
        state.spawnTimer += dt * 14;
        const types = [
          { kind: 'alpha', label: 'α', color: '#fbbf24', r: 5.5, qOverM: 0.45, yOff: -34 },
          { kind: 'beta',  label: 'β⁻', color: '#38bdf8', r: 3.8, qOverM: -1.65, yOff: 0 },
          { kind: 'gamma', label: 'γ', color: '#c084fc', r: 3.5, qOverM: 0, yOff: 34 },
        ];
        while (state.spawnTimer >= 1) {
          state.spawnTimer -= 1;
          const spec = types[Math.floor(Math.random() * 3)];
          state.rays.push({
            ...spec,
            x: 112,
            y: 240 + (state.deflectField ? 0 : spec.yOff) + (Math.random() - 0.5) * 8,
            vx: 270,
            vy: 0,
            testedPlates: new Set(),
          });
        }

        let hits = 0;
        for (let i = state.rays.length - 1; i >= 0; i--) {
          const r = state.rays[i];
          // Electric field deflection region (x in 170..590)
          if (state.deflectField && r.x > 170 && r.x < 590) {
            r.vy += r.qOverM * 165 * dt;
          }
          r.x += r.vx * dt;
          r.y += r.vy * dt;

          // Check collision with draggable shielding plates (tested ONCE per ray per plate!)
          let blocked = false;
          for (const pl of state.plates) {
            if (r.x >= pl.x && r.x <= pl.x + pl.w && r.y >= pl.y - pl.h / 2 && r.y <= pl.y + pl.h / 2) {
              if (!r.testedPlates.has(pl.id)) {
                r.testedPlates.add(pl.id);
                if (pl.blocks.includes(r.kind)) {
                  if (r.kind !== 'gamma' || Math.random() < 0.78) {
                    blocked = true;
                    break;
                  }
                }
              }
            }
          }
          if (blocked) {
            state.rays.splice(i, 1);
            continue;
          }
          // Geiger counter detector on right (x >= 705)
          if (r.x >= 705 && r.y >= 115 && r.y <= 365) {
            hits++;
            state.rays.splice(i, 1);
          } else if (r.x > canvas.width + 10 || r.y < 10 || r.y > canvas.height - 10) {
            state.rays.splice(i, 1);
          }
        }
        const instRate = hits / Math.max(0.01, dt);
        state.geigerRate += (instRate - state.geigerRate) * Math.min(1, dt * 4);

        setTelemetry(telemetryEl, [
          ['Feixes', 'α (+2e) • β⁻ (−e) • γ (0)'],
          ['Contador Geiger', `${Math.round(state.geigerRate * 12)} CPM`],
          ['Campo E', state.deflectField ? 'Ligado (desvio por carga/massa)' : 'Desligado'],
          ['Interação', 'Arraste Papel, Alumínio e Chumbo para dentro/fora do feixe!'],
        ]);
      }
    }

    function drawDecay3D(w, h) {
      const cx = 250, cy = h / 2 + 12;
      const iso = ISOTOPES[state.isotopeKey];

      const bg = ctx.createRadialGradient(cx, cy, 15, cx, cy, 380);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#050811');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle 3D bounding cube wireframe (±88) split into back & front edges
      const cs = 88;
      const cubeCorners = [
        [-cs, -cs, -cs], [cs, -cs, -cs], [cs, cs, -cs], [-cs, cs, -cs],
        [-cs, -cs, cs],  [cs, -cs, cs],  [cs, cs, cs],  [-cs, cs, cs],
      ].map(([x, y, z]) => cam.project(x, y, z, cx, cy, 1.0));
      const cubeEdges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      const drawCubeHalf = (front) => {
        ctx.save();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        for (const [i, j] of cubeEdges) {
          const zMid = (cubeCorners[i].z + cubeCorners[j].z) * 0.5;
          if (front ? zMid < 0 : zMid >= 0) continue;
          ctx.globalAlpha = depthAlpha(zMid, 160, 0.12, 0.42);
          ctx.beginPath();
          ctx.moveTo(cubeCorners[i].sx, cubeCorners[i].sy);
          ctx.lineTo(cubeCorners[j].sx, cubeCorners[j].sy);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawCubeHalf(false);

      // Project & depth-sort 125 nuclei + emitted particles
      const drawList = [];
      lastProjectedNuclei = [];
      for (const n of state.nuclei) {
        const p = cam.project(n.x, n.y, n.z, cx, cy, 1.0);
        const item = { type: 'nuc', z: p.z, p, n };
        drawList.push(item);
        lastProjectedNuclei.push(item);
      }
      for (const em of state.emitted3D) {
        const p = cam.project(em.x, em.y, em.z, cx, cy, 1.0);
        drawList.push({ type: 'em', z: p.z, p, em });
      }
      drawList.sort((a, b) => a.z - b.z);
      lastProjectedNuclei.sort((a, b) => a.z - b.z);

      for (const it of drawList) {
        if (it.type === 'nuc') {
          const { n, p } = it;
          const r = (n.decayed ? 7.5 : 10.5) * p.scale;
          if (!n.decayed) {
            drawSphere3D(ctx, p.sx, p.sy, r, '#ffffff', iso.parentCol, '#1e1b4b', '');
          } else {
            drawSphere3D(ctx, p.sx, p.sy, r, '#cbd5e1', '#475569', '#0f172a', '');
            if (n.flash > 0.05) {
              ctx.strokeStyle = `rgba(254, 240, 138, ${n.flash})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, r + (1 - n.flash) * 18, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        } else {
          const { em, p } = it;
          ctx.save();
          ctx.globalAlpha = em.life;
          drawSphere3D(ctx, p.sx, p.sy, 4.5 * p.scale, '#ffffff', em.color, '#0f172a', '');
          ctx.restore();
        }
      }
      drawCubeHalf(true);

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Amostra 3D (125 núcleos) — Arraste para girar • Clique p/ decair', cx, 32);

      // Right side: Live N(t) vs t/T1/2 Chart
      const gx = 485, gy = 65, gw = 330, gh = 360;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Curva de Decaimento N(t) × T½', gx + 14, gy + 26);

      const axX = gx + 42, axY = gy + gh - 42;
      const plotW = gw - 62, plotH = gh - 92;

      // Grid & 50% / 25% / 12.5% half-life guide lines (horizontal + vertical)
      if (state.showHalfLifeLines) {
        const guides = [
          { frac: 0.5, t: 1 },
          { frac: 0.25, t: 2 },
          { frac: 0.125, t: 3 },
        ];
        for (const g of guides) {
          const y = axY - g.frac * plotH;
          const x = axX + (g.t / 5) * plotW;
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(axX, y); ctx.lineTo(axX + plotW, y);
          ctx.moveTo(x, axY); ctx.lineTo(x, y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`${Math.round(g.frac * 100)}%`, axX - 5, y + 4);
        }
      }

      // Axes
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(axX, gy + 45); ctx.lineTo(axX, axY); ctx.lineTo(axX + plotW, axY);
      ctx.stroke();

      for (let t = 0; t <= 5; t++) {
        const x = axX + (t / 5) * plotW;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${t}T½`, x, axY + 17);
      }

      // Theoretical dashed curve N0 * (1/2)^t
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let s = 0; s <= 50; s++) {
        const t = (s / 50) * 5;
        const x = axX + (t / 5) * plotW;
        const y = axY - Math.pow(0.5, t) * plotH;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Live stochastic experimental curve
      if (state.history.length > 1) {
        ctx.strokeStyle = iso.parentCol;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        state.history.forEach((pt, idx) => {
          const x = axX + (Math.min(5, pt.t) / 5) * plotW;
          const y = axY - (pt.n / 125) * plotH;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }

      // Top-right legend card clear of the decay curve
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(gx + gw - 196, gy + 44, 184, 42, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fbbf24'; ctx.fillText('--- Teórica: N₀·(½)^(t/T½)', gx + gw - 18, gy + 61);
      ctx.fillStyle = iso.parentCol; ctx.fillText('— Amostra 3D (Estoc.)', gx + gw - 18, gy + 78);
    }

    function drawShieldMode(w, h) {
      drawGrid(ctx, w, h, 40);

      // Deflection Plates (if E field enabled)
      if (state.deflectField) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.fillRect(170, 26, 420, 16);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.fillRect(170, h - 42, 420, 16);
        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 12px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('+ + + + + +  PLACA POSITIVA (+ )  + + + + + +', 380, 38);
        ctx.fillStyle = '#bae6fd';
        ctx.fillText('− − − − − −  PLACA NEGATIVA (−)  − − − − − −', 380, h - 30);
      }

      // Radioactive Lead Source Box on left
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(35, 190, 76, 100, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 26px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('☢', 73, 248);
      ctx.fillStyle = '#e8eefc';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText('Fonte α,β,γ', 73, 308);

      // Draggable Shielding Plates
      for (const pl of state.plates) {
        ctx.fillStyle = pl.color;
        ctx.strokeStyle = state.draggingPlate === pl ? '#38bdf8' : '#e2e8f0';
        ctx.lineWidth = state.draggingPlate === pl ? 3 : 1.5;
        ctx.beginPath();
        ctx.roundRect(pl.x, pl.y - pl.h / 2, pl.w, pl.h, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e8eefc';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pl.label, pl.x + pl.w / 2, pl.y - pl.h / 2 - 10);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText('(arraste)', pl.x + pl.w / 2, pl.y + pl.h / 2 + 16);
      }

      // Radiation Particles (gamma as EM wave packet, alpha/beta as glowing particles)
      for (const r of state.rays) {
        if (r.kind === 'gamma') {
          ctx.save();
          ctx.strokeStyle = r.color;
          ctx.shadowColor = r.color;
          ctx.shadowBlur = 8;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let dx = -12; dx <= 12; dx += 2) {
            const wy = Math.sin((r.x + dx) * 0.45) * 4.5;
            if (dx === -12) ctx.moveTo(r.x + dx, r.y + wy);
            else ctx.lineTo(r.x + dx, r.y + wy);
          }
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = r.color;
          ctx.shadowColor = r.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      // Geiger Counter on right
      ctx.fillStyle = '#121930';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(705, 130, 112, 220, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GEIGER', 761, 158);
      ctx.fillStyle = '#070b16';
      ctx.fillRect(717, 172, 88, 42);
      ctx.fillStyle = state.geigerRate > 5 ? '#fbbf24' : '#34d399';
      ctx.font = 'bold 18px JetBrains Mono, monospace';
      ctx.fillText(`${Math.round(state.geigerRate * 12)}`, 761, 198);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('CPM', 761, 228);

      // Beam legend
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24'; ctx.fillText('● α (+2e)', 714, 275);
      ctx.fillStyle = '#38bdf8'; ctx.fillText('● β⁻ (−e)', 714, 298);
      ctx.fillStyle = '#c084fc'; ctx.fillText('● γ (fóton)', 714, 321);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (state.mode === 'decay3d') drawDecay3D(canvas.width, canvas.height);
      else drawShieldMode(canvas.width, canvas.height);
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
