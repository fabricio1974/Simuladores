import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry } from '../ui.js';
import { createCamera3D, drawSphere3D } from '../engine3d.js';

export const nuclearReactions3dSim = {
  id: 'nuclear-fission-fusion-3d',
  year: 3,
  yearLabel: '3º Ano • Física Nuclear 3D',
  cap: 'Cap. 20 — Fissão (Reação em Cadeia), Reator e Fusão Estelar',
  title: 'Fissão Nuclear (Reator) e Fusão Estelar 3D',
  desc: 'Dispare nêutrons em núcleos de Urânio-235 e controle a reação em cadeia com hastes de Cádmio, ou aqueça o plasma de Deutério + Trítio para vencer a barreira de Coulomb.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'fission', // 'fission' | 'fusion'
      controlRods: 40, // 0..100 % inserted
      enrichment: 75, // % U-235 vs U-238
      moderator: true, // Heavy water D2O slows neutrons for high fission cross-section
      plasmaTemp: 150, // millions of K (fusion)
      playing: true,
      nuclei: [],
      neutrons: [],
      flashes: [],
      fissionCount: 0,
      energyMeV: 0,
      // Fusion animation
      fusPhase: 0,
      fused: false,
    };

    const cam = createCamera3D(canvas, { rotX: 0.32, rotY: 0.42, autoSpin: 0.14 });

    function initReactor() {
      state.nuclei = [];
      state.neutrons = [];
      state.flashes = [];
      state.fissionCount = 0;
      state.energyMeV = 0;
      // 3x3x3 lattice of Uranium nuclei
      const spacing = 74;
      for (let ix = -1; ix <= 1; ix++) {
        for (let iy = -1; iy <= 1; iy++) {
          for (let iz = -1; iz <= 1; iz++) {
            const is235 = Math.random() * 100 < state.enrichment;
            state.nuclei.push({
              x: ix * spacing, y: iy * spacing, z: iz * spacing,
              is235,
              intact: true,
            });
          }
        }
      }
      fireNeutron();
    }

    function fireNeutron() {
      state.neutrons.push({
        x: -195, y: (Math.random() - 0.5) * 40, z: (Math.random() - 0.5) * 40,
        vx: 155, vy: (Math.random() - 0.5) * 20, vz: (Math.random() - 0.5) * 20,
        life: 6,
      });
    }

    initReactor();

    const btnFire = document.createElement('button');
    btnFire.className = 'btn btn-primary';
    const syncFire = () => { btnFire.textContent = state.mode === 'fission' ? '⚡ Disparar Nêutron' : '🔥 Colidir D + T'; };
    syncFire();
    btnFire.onclick = () => {
      if (state.mode === 'fission') fireNeutron();
      else { state.fusPhase = 0; state.fused = false; }
    };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Reiniciar';
    btnReset.onclick = () => {
      if (state.mode === 'fission') initReactor();
      else { state.fusPhase = 0; state.fused = false; }
    };
    actionsEl.append(btnFire, btnReset);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Reação Nuclear',
      value: state.mode,
      columns: 2,
      options: [{ value: 'fission', label: 'Fissão (U-235)' }, { value: 'fusion', label: 'Fusão (D + T)' }],
      onChange: (v) => {
        state.mode = v;
        state.fusPhase = 0;
        state.fused = false;
        syncFire();
        buildControls();
      },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'fission') {
        addSlider(dynWrap, { label: 'Hastes de Controle (Cádmio)', min: 0, max: 100, step: 5, value: state.controlRods, unit: '%', onChange: (v) => { state.controlRods = v; } });
        addSlider(dynWrap, { label: 'Enriquecimento U-235', min: 20, max: 100, step: 5, value: state.enrichment, unit: '%', onChange: (v) => { state.enrichment = v; initReactor(); } });
        addCheckbox(dynWrap, { label: 'Moderador (Água Pesada D₂O)', checked: state.moderator, onChange: (v) => { state.moderator = v; } });
        addFormulaBox(dynWrap, [
          'n + ²³⁵U → ¹⁴¹Ba + ⁹²Kr + 3 n + 200 MeV',
          'Defeito de massa: E = Δm · c²',
          'Hastes de Cádmio/Boro absorvem nêutrons controlando k!',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Temperatura do Plasma', min: 20, max: 250, step: 10, value: state.plasmaTemp, unit: ' MK', onChange: (v) => { state.plasmaTemp = v; state.fusPhase = 0; state.fused = false; } });
        addFormulaBox(dynWrap, [
          '²H (Deutério) + ³H (Trítio) → ⁴He + n + 17,6 MeV',
          'Requer T ≥ 100 milhões de K para vencer a repulsão eletrostática!',
        ]);
      }
    }
    buildControls();

    return {
      update(dt) {
        cam.update(dt, state.playing);
        if (!state.playing) return;

        if (state.mode === 'fission') {
          const rodAbsorbY = -120 + (state.controlRods / 100) * 240; // rods descend from -120 down to +120
          for (let i = state.neutrons.length - 1; i >= 0; i--) {
            const n = state.neutrons[i];
            n.x += n.vx * dt;
            n.y += n.vy * dt;
            n.z += n.vz * dt;
            n.life -= dt;

            // Control rod absorption planes at x = -37 and x = +37
            if ((Math.abs(n.x + 37) < 7 || Math.abs(n.x - 37) < 7) && n.y < rodAbsorbY) {
              state.neutrons.splice(i, 1);
              continue;
            }

            // Check hit with intact U-235 nuclei
            let hit = false;
            for (const nuc of state.nuclei) {
              if (!nuc.intact) continue;
              if (Math.hypot(n.x - nuc.x, n.y - nuc.y, n.z - nuc.z) < 22) {
                hit = true;
                if (nuc.is235 && (state.moderator || Math.random() < 0.22)) {
                  nuc.intact = false;
                  state.fissionCount++;
                  state.energyMeV += 200;
                  state.flashes.push({ x: nuc.x, y: nuc.y, z: nuc.z, t: 0.65 });
                  // Emit 3 fast/moderated neutrons
                  for (let k = 0; k < 3; k++) {
                    if (state.neutrons.length < 48) {
                      const th = Math.random() * Math.PI * 2;
                      const ph = (Math.random() - 0.5) * Math.PI;
                      const spd = 145;
                      state.neutrons.push({
                        x: nuc.x, y: nuc.y, z: nuc.z,
                        vx: Math.cos(th) * Math.cos(ph) * spd,
                        vy: Math.sin(ph) * spd,
                        vz: Math.sin(th) * Math.cos(ph) * spd,
                        life: 4.5,
                      });
                    }
                  }
                }
                break;
              }
            }
            if (hit || n.life <= 0 || Math.hypot(n.x, n.y, n.z) > 260) {
              state.neutrons.splice(i, 1);
            }
          }
          for (let i = state.flashes.length - 1; i >= 0; i--) {
            state.flashes[i].t -= dt;
            if (state.flashes[i].t <= 0) state.flashes.splice(i, 1);
          }
        } else {
          // Fusion cycle
          state.fusPhase += dt * (0.45 + state.plasmaTemp / 260);
          if (state.fusPhase > 2.4) { state.fusPhase = 0; state.fused = false; }
          if (state.fusPhase >= 1.0 && state.plasmaTemp >= 100) state.fused = true;
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.52;

        if (state.mode === 'fission') {
          // Control rods
          const rodBotY = -120 + (state.controlRods / 100) * 240;
          [-37, 37].forEach((rx) => {
            const pT = cam.project(rx, -135, 0, cx, cy, 1);
            const pB = cam.project(rx, rodBotY, 0, cx, cy, 1);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pT.sx, pT.sy); ctx.lineTo(pB.sx, pB.sy);
            ctx.stroke();
          });

          // Depth-sorted nuclei + neutrons
          const items = [];
          for (const nuc of state.nuclei) {
            if (!nuc.intact) continue;
            const p = cam.project(nuc.x, nuc.y, nuc.z, cx, cy, 1);
            items.push({ z: p.z, type: 'nuc', p, is235: nuc.is235 });
          }
          for (const n of state.neutrons) {
            const p = cam.project(n.x, n.y, n.z, cx, cy, 1);
            items.push({ z: p.z, type: 'n', p });
          }
          items.sort((a, b) => a.z - b.z);

          for (const it of items) {
            if (it.type === 'nuc') {
              const r = 16 * it.p.scale;
              if (it.is235) drawSphere3D(ctx, it.p.sx, it.p.sy, r, '#86efac', '#22c55e', '#14532d', 'U');
              else drawSphere3D(ctx, it.p.sx, it.p.sy, r * 0.9, '#cbd5e1', '#64748b', '#1e293b', '238');
            } else {
              drawSphere3D(ctx, it.p.sx, it.p.sy, 5.5 * it.p.scale, '#fef08a', '#facc15', '#a16207');
            }
          }

          // Fission energy flashes
          for (const fl of state.flashes) {
            const p = cam.project(fl.x, fl.y, fl.z, cx, cy, 1);
            ctx.save();
            ctx.globalAlpha = Math.max(0, fl.t / 0.65);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, (1 - fl.t / 0.65) * 48, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          const intact235 = state.nuclei.filter((n) => n.intact && n.is235).length;
          const modMult = state.moderator ? 1.0 : 0.25;
          const kFactor = Math.max(0.1, (state.enrichment / 60) * (1 - state.controlRods / 115) * 1.45 * modMult);
          const kRegime = kFactor < 0.92 ? 'Subcrítico (desacelera)' : kFactor <= 1.08 ? 'Crítico (estável ✓)' : 'Supercrítico (acelera!)';
          const kCol = kFactor < 0.92 ? '#38bdf8' : kFactor <= 1.08 ? '#34d399' : '#f43f5e';

          const thermalMW = Math.round(state.neutrons.length * 42 * kFactor);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.strokeStyle = kCol;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(20, 20, 250, 56, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = kCol;
          ctx.font = 'bold 12px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`k ≈ ${kFactor.toFixed(2)} • ${kRegime}`, 30, 42);
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.fillText(`Potência Térmica: ${thermalMW} MW`, 30, 62);

          setTelemetry(telemetryEl, [
            ['Fator k (Criticidade)', `${kFactor.toFixed(2)} (${kRegime})`],
            ['Fissões ocorridas', `${state.fissionCount}`],
            ['Energia liberada', `${state.energyMeV} MeV`],
            ['Nêutrons livres', `${state.neutrons.length}`],
            ['U-235 restantes', `${intact235}`],
          ]);
        } else {
          // Fusion D + T -> He-4 + n
          const canFuse = state.plasmaTemp >= 100;
          if (!state.fused) {
            const approach = state.fusPhase <= 1.0 ? 1 - state.fusPhase : (state.fusPhase - 1.0);
            const minSep = canFuse ? 0 : 42;
            const d = minSep + approach * 160;
            const pD = cam.project(-d, 0, 0, cx, cy, 1);
            const pT = cam.project(d, 0, 0, cx, cy, 1);
            drawSphere3D(ctx, pD.sx, pD.sy, 22 * pD.scale, '#7dd3fc', '#0284c7', '#0c4a6e', '²H');
            drawSphere3D(ctx, pT.sx, pT.sy, 26 * pT.scale, '#c4b5fd', '#7c3aed', '#3b0764', '³H');
          } else {
            const sep = (state.fusPhase - 1.0) * 140;
            const pHe = cam.project(-sep * 0.45, -sep * 0.15, 0, cx, cy, 1);
            const pN = cam.project(sep * 1.4, sep * 0.25, 0, cx, cy, 1);
            // Flash at center
            const fAlpha = Math.max(0, 1 - (state.fusPhase - 1.0) * 1.8);
            if (fAlpha > 0) {
              ctx.save();
              ctx.globalAlpha = fAlpha;
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(cx, cy, 65 * (1 - fAlpha * 0.5), 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            drawSphere3D(ctx, pHe.sx, pHe.sy, 28 * pHe.scale, '#86efac', '#16a34a', '#14532d', '⁴He');
            drawSphere3D(ctx, pN.sx, pN.sy, 11 * pN.scale, '#fef08a', '#facc15', '#a16207', 'n');
          }

          ctx.fillStyle = canFuse ? '#34d399' : '#f43f5e';
          ctx.font = 'bold 14px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(canFuse ? '✓ Barreira de Coulomb vencida — Fusão nuclear ativa (+17,6 MeV)!' : '✗ Temperatura insuficiente (< 100 MK) — Repulsão eletrostática impede a fusão!', cx, 56);

          setTelemetry(telemetryEl, [
            ['Temperatura Plasma', `${state.plasmaTemp} milhões K`],
            ['Barreira de Coulomb', canFuse ? 'Vencida ✓' : 'Repulsão elétrica ✗'],
            ['Energia por fusão', canFuse ? '17,6 MeV' : '0 MeV'],
            ['Reação', '²H + ³H → ⁴He + n'],
          ]);
        }
      },
      destroy() {
        cam.destroy();
      },
    };
  },
};
