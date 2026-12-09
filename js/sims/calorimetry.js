import { addSlider, addButtonGroup, addSelect, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';
import { drawGraduatedAxes } from '../charts.js';

const METALS = {
  cu: { name: 'Cobre', c: 0.092, k: 400, col: '#ea580c' },
  al: { name: 'Alumínio', c: 0.215, k: 237, col: '#94a3b8' },
  fe: { name: 'Ferro', c: 0.110, k: 80, col: '#64748b' },
  pb: { name: 'Chumbo', c: 0.030, k: 35, col: '#475569' },
  glass: { name: 'Vidro', c: 0.200, k: 1.0, col: '#38bdf8' },
  wood: { name: 'Madeira', c: 0.420, k: 0.15, col: '#a16207' },
};

export const calorimetrySim = {
  id: 'calorimetry',
  year: 2,
  yearLabel: '2º Ano • Calorimetria',
  cap: 'Caps. 4 a 7 — Curva de Aquecimento, Calorímetro e Propagação',
  title: 'Calorimetria: Gráficos Graduados e Propagação do Calor',
  desc: 'Acompanhe curvas T×Q e o equilíbrio térmico com gráficos graduados, ou selecione individualmente Condução, Convecção ou Irradiação trocando materiais e meios.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;

    const state = {
      mode: 'calorimeter', // 'curve' | 'calorimeter' | 'propagation'
      propType: 'conduction', // 'conduction' | 'convection' | 'radiation'
      // Curve
      waterMass: 100, // g
      powerCalS: 45,
      qTotal: 0,
      // Calorimeter
      metalKey: 'cu',
      mBlock: 200, // g
      tBlock0: 120,
      mWater: 200, // g
      tWater0: 10,
      tEqSim: 0,
      // Propagation
      barMat: 'cu',
      barLen: 0.8,
      tHot: 100,
      tCold: 10,
      convFluid: 'water', // 'water' | 'air' | 'oil'
      radEmiss: 0.95, // 0.95 black matte vs 0.08 mirror
      playing: true,
      phase: 0,
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Reiniciar';
    btnReset.onclick = () => { state.qTotal = 0; state.tEqSim = 0; };
    actionsEl.append(btnPlay, btnReset);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Experimento de Calorimetria',
      value: state.mode,
      columns: 3,
      options: [
        { value: 'curve', label: '1. Curva T×Q' },
        { value: 'calorimeter', label: '2. Calorímetro' },
        { value: 'propagation', label: '3. Propagação' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'curve') {
        addSlider(dynWrap, { label: 'Massa de Água (m)', min: 50, max: 300, step: 25, value: state.waterMass, unit: ' g', onChange: (v) => { state.waterMass = v; state.qTotal = 0; } });
        addSlider(dynWrap, { label: 'Potência da Fonte', min: 15, max: 120, step: 5, value: state.powerCalS, unit: ' cal/s', onChange: (v) => { state.powerCalS = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'Q_{\\text{sensível}} = m \\cdot c \\cdot \\Delta T \\quad|\\quad Q_{\\text{latente}} = m \\cdot L' },
          { tex: 'L_{\\text{fusão}} = 80\\,\\text{cal/g} \\quad|\\quad L_{\\text{vap}} = 540\\,\\text{cal/g}' },
        ]);
      } else if (state.mode === 'calorimeter') {
        addSelect(dynWrap, {
          label: 'Metal do Bloco',
          value: state.metalKey,
          options: ['cu', 'al', 'fe', 'pb'].map((k) => ({ value: k, label: `${METALS[k].name} (c = ${METALS[k].c} cal/g°C)` })),
          onChange: (v) => { state.metalKey = v; state.tEqSim = 0; },
        });
        addSlider(dynWrap, { label: 'Temp. Inicial Bloco (T_b)', min: 30, max: 200, step: 5, value: state.tBlock0, unit: ' °C', onChange: (v) => { state.tBlock0 = v; state.tEqSim = 0; } });
        addSlider(dynWrap, { label: 'Massa Bloco (m_b)', min: 50, max: 500, step: 25, value: state.mBlock, unit: ' g', onChange: (v) => { state.mBlock = v; state.tEqSim = 0; } });
        addSlider(dynWrap, { label: 'Temp. Inicial Água (T_a)', min: 0, max: 60, step: 2, value: state.tWater0, unit: ' °C', onChange: (v) => { state.tWater0 = v; state.tEqSim = 0; } });
        addFormulaBox(dynWrap, [
          { tex: '\\Sigma Q = 0 \\Rightarrow m_b c_b (T_{\\text{eq}} - T_b) + m_a c_a (T_{\\text{eq}} - T_a) = 0' },
        ]);
      } else {
        // ONLY propagation controls shown here!
        addButtonGroup(dynWrap, {
          label: 'Mecanismo de Propagação',
          value: state.propType,
          columns: 3,
          options: [
            { value: 'conduction', label: '1. Condução' },
            { value: 'convection', label: '2. Convecção' },
            { value: 'radiation', label: '3. Irradiação' },
          ],
          onChange: (v) => { state.propType = v; buildControls(); },
        });
        if (state.propType === 'conduction') {
          addSelect(dynWrap, {
            label: 'Material da Barra (k)',
            value: state.barMat,
            options: Object.entries(METALS).map(([k, m]) => ({ value: k, label: `${m.name} (k = ${m.k} W/m·K)` })),
            onChange: (v) => { state.barMat = v; },
          });
          addSlider(dynWrap, { label: 'Comprimento da Barra (L)', min: 0.2, max: 2.0, step: 0.1, value: state.barLen, unit: ' m', onChange: (v) => { state.barLen = v; } });
          addSlider(dynWrap, { label: 'Fonte Quente (T₁)', min: 40, max: 200, step: 10, value: state.tHot, unit: ' °C', onChange: (v) => { state.tHot = v; } });
          addFormulaBox(dynWrap, [
            { tex: '\\Phi = \\frac{k \\cdot A \\cdot \\Delta T}{L} \\quad \\text{(Lei de Fourier)}' },
          ]);
        } else if (state.propType === 'convection') {
          addButtonGroup(dynWrap, {
            label: 'Fluido / Meio',
            value: state.convFluid,
            columns: 3,
            options: [{ value: 'water', label: 'Água' }, { value: 'air', label: 'Ar' }, { value: 'oil', label: 'Óleo' }],
            onChange: (v) => { state.convFluid = v; },
          });
          addSlider(dynWrap, { label: 'Temperatura da Chama', min: 40, max: 180, step: 10, value: state.tHot, unit: ' °C', onChange: (v) => { state.tHot = v; } });
          addFormulaBox(dynWrap, [
            'Fluido quente fica menos denso e SOBE; fluido frio mais denso DESCE (correntes de convecção).',
          ]);
        } else {
          addButtonGroup(dynWrap, {
            label: 'Superfície Receptora (ε)',
            value: String(state.radEmiss),
            columns: 3,
            options: [
              { value: '0.95', label: 'Preto (ε=0,95)' },
              { value: '0.50', label: 'Cinza (ε=0,50)' },
              { value: '0.08', label: 'Espelho (ε=0,08)' },
            ],
            onChange: (v) => { state.radEmiss = Number(v); },
          });
          addSlider(dynWrap, { label: 'Temperatura Emissor', min: 300, max: 1200, step: 50, value: Math.max(300, state.tHot * 6), unit: ' K', onChange: (v) => { state.tHot = v / 6; } });
          addFormulaBox(dynWrap, [
            { tex: 'P = \\varepsilon \\cdot \\sigma \\cdot A \\cdot T^4 \\quad \\text{(Stefan-Boltzmann)}' },
            'Ondas Infravermelhas se propagam até no VÁCUO! Superfícies espelhadas refletem a radiação.',
          ]);
        }
      }
    }
    buildControls();

    // Temperature from Q for ice starting at -20°C
    function tempFromQ(Q, m) {
      const q1 = m * 0.5 * 20; // -20 -> 0
      const q2 = q1 + m * 80;  // melting
      const q3 = q2 + m * 1.0 * 100; // 0 -> 100
      const q4 = q3 + m * 540; // boiling
      if (Q < q1) return -20 + Q / (m * 0.5);
      if (Q < q2) return 0;
      if (Q < q3) return (Q - q2) / m;
      if (Q < q4) return 100;
      return 100 + (Q - q4) / (m * 0.48);
    }

    return {
      update(dt) {
        if (!state.playing) return;
        state.phase += dt;
        if (state.mode === 'curve') {
          const maxQ = state.waterMass * 760;
          state.qTotal += state.powerCalS * dt * 18;
          if (state.qTotal > maxQ) state.qTotal = 0;
        } else if (state.mode === 'calorimeter') {
          state.tEqSim = Math.min(20, state.tEqSim + dt * 2.8);
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 38);

        if (state.mode === 'curve') {
          const m = state.waterMass;
          const maxQ = m * 760; // cal
          const { px, py } = drawGraduatedAxes(ctx, {
            x: 34, y: 34, w: W - 68, h: H - 72,
            xLabel: 'Calor Fornecido Q (kcal)', yLabel: 'Temperatura T (°C)',
            xMin: 0, xMax: maxQ / 1000, yMin: -30, yMax: 140,
            xTicks: 6, yTicks: 6,
          });
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
          ctx.beginPath();
          for (let i = 0; i <= 140; i++) {
            const q = (i / 140) * maxQ;
            const sx = px(q / 1000), sy = py(tempFromQ(q, m));
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          const curT = tempFromQ(state.qTotal, m);
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath(); ctx.arc(px(state.qTotal / 1000), py(curT), 7, 0, Math.PI * 2); ctx.fill();

          const phase = curT < 0 ? 'Sólido (Gelo)' : curT === 0 ? 'Fusão (Gelo + Água)' : curT < 100 ? 'Líquido (Água)' : curT === 100 ? 'Vaporização' : 'Vapor';
          setTelemetry(telemetryEl, [
            ['Calor Q', `${(state.qTotal / 1000).toFixed(1)} kcal`],
            ['Temperatura T', `${curT.toFixed(1)} °C`],
            ['Estado Físico', phase],
          ]);
        } else if (state.mode === 'calorimeter') {
          const met = METALS[state.metalKey];
          const tEq = (state.mBlock * met.c * state.tBlock0 + state.mWater * 1.0 * state.tWater0) / (state.mBlock * met.c + state.mWater * 1.0);
          const frac = 1 - Math.exp(-state.tEqSim * 0.25);
          const curTb = state.tBlock0 + (tEq - state.tBlock0) * frac;
          const curTw = state.tWater0 + (tEq - state.tWater0) * frac;

          // Calorimeter box on left
          const bx = 42, by = 145, bw = 210, bh = 215;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(14, 165, 233, 0.45)';
          ctx.fillRect(bx + 12, by + 36, bw - 24, bh - 48);
          ctx.fillStyle = met.col; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(bx + 68, by + 118, 74, 62, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(met.name.slice(0, 6), bx + 105, by + 144);
          ctx.fillText(`${curTb.toFixed(1)}°C`, bx + 105, by + 162);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText(`Água (${state.mWater}g): ${curTw.toFixed(1)} °C`, bx + bw / 2, by + bh + 24);

          // GRADUATED Equilibrium Convergence Graph on right!
          const yMaxG = Math.ceil(Math.max(state.tBlock0, state.tWater0) / 20) * 20 + 10;
          const { px, py } = drawGraduatedAxes(ctx, {
            x: 280, y: 42, w: W - 306, h: H - 84,
            xLabel: 'Tempo (s)', yLabel: 'Temperatura (°C) — Bloco [vermelho] • Água [ciano]',
            xMin: 0, xMax: 20, yMin: 0, yMax: yMaxG,
            xTicks: 5, yTicks: 5,
          });
          // Equilibrium dashed line
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.6)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(px(0), py(tEq)); ctx.lineTo(px(20), py(tEq)); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#34d399'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'right';
          ctx.fillText(`T_eq = ${tEq.toFixed(1)} °C`, px(19.6), py(tEq) - 8);

          // Plot both curves up to tEqSim
          const plotCurve = (t0, col) => {
            ctx.strokeStyle = col; ctx.lineWidth = 2.8; ctx.beginPath();
            for (let i = 0; i <= 80; i++) {
              const tt = (i / 80) * state.tEqSim;
              const val = t0 + (tEq - t0) * (1 - Math.exp(-tt * 0.25));
              if (i === 0) ctx.moveTo(px(tt), py(val)); else ctx.lineTo(px(tt), py(val));
            }
            ctx.stroke();
          };
          plotCurve(state.tBlock0, '#f87171');
          plotCurve(state.tWater0, '#38bdf8');

          setTelemetry(telemetryEl, [
            ['T_equilíbrio', `${tEq.toFixed(2)} °C`],
            ['Bloco atual', `${curTb.toFixed(1)} °C`],
            ['Água atual', `${curTw.toFixed(1)} °C`],
            ['Calor trocado |Q|', `${Math.abs(state.mWater * (tEq - state.tWater0)).toFixed(0)} cal`],
          ]);
        } else {
          // FOCUSED HEAT PROPAGATION (1 mechanism at a time!)
          if (state.propType === 'conduction') {
            const met = METALS[state.barMat];
            const barW = 200 + state.barLen * 170;
            const x0 = (W - barW) / 2, y0 = H * 0.45;
            const phi = (met.k * 0.001 * (state.tHot - state.tCold)) / state.barLen;

            // Hot & Cold reservoirs
            ctx.fillStyle = 'rgba(220, 38, 38, 0.35)'; ctx.strokeStyle = '#f87171'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(x0 - 95, y0 - 55, 95, 110, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(14, 165, 233, 0.35)'; ctx.strokeStyle = '#38bdf8';
            ctx.beginPath(); ctx.roundRect(x0 + barW, y0 - 55, 95, 110, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 14px JetBrains Mono, monospace'; ctx.textAlign = 'center';
            ctx.fillText(`${state.tHot}°C`, x0 - 48, y0 + 5);
            ctx.fillText(`${state.tCold}°C`, x0 + barW + 48, y0 + 5);

            // Gradient conducting bar
            const gBar = ctx.createLinearGradient(x0, 0, x0 + barW, 0);
            gBar.addColorStop(0, '#ef4444'); gBar.addColorStop(0.5, '#f59e0b'); gBar.addColorStop(1, '#38bdf8');
            ctx.fillStyle = gBar;
            ctx.fillRect(x0, y0 - 24, barW, 48);

            // Vibrating atoms inside bar (hotter = bigger faster vibration!)
            for (let i = 0; i < 12; i++) {
              const f = i / 11;
              const ax = x0 + 18 + f * (barW - 36);
              const amp = (1 - f) * 8 + 1.5;
              const vib = Math.sin(state.phase * (14 - f * 8) + i * 1.3) * amp;
              ctx.fillStyle = '#ffffff';
              ctx.beginPath(); ctx.arc(ax, y0 + vib, 4.5, 0, Math.PI * 2); ctx.fill();
            }

            setTelemetry(telemetryEl, [
              ['Mecanismo', 'Condução (vibração atômica)'],
              ['Material', `${met.name} (k = ${met.k} W/m·K)`],
              ['Fluxo de Calor Φ', `${phi.toFixed(2)} W`],
            ]);
          } else if (state.propType === 'convection') {
            // Full-screen Convection Cell Tank
            const tx = W * 0.22, ty = 78, tw = W * 0.56, th = 310;
            const flCol = state.convFluid === 'water' ? 'rgba(14, 165, 233, 0.22)' : state.convFluid === 'oil' ? 'rgba(234, 179, 8, 0.22)' : 'rgba(148, 163, 184, 0.14)';
            ctx.fillStyle = flCol; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(tx, ty, tw, th, 12); ctx.fill(); ctx.stroke();

            // Flame under center
            ctx.fillStyle = '#f97316'; ctx.font = '28px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🔥🔥🔥', W * 0.5, ty + th + 34);

            // Two convection loops (left CCW, right CW)
            const spd = (state.convFluid === 'air' ? 2.0 : state.convFluid === 'water' ? 1.3 : 0.7) * (state.tHot / 100);
            for (const side of [-1, 1]) {
              const loopCx = W * 0.5 + side * (tw * 0.24);
              const loopCy = ty + th * 0.5;
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.ellipse(loopCx, loopCy, tw * 0.19, th * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
              for (let k = 0; k < 10; k++) {
                const a = (k / 10) * Math.PI * 2 + state.phase * spd * side;
                const px = loopCx + Math.cos(a) * (tw * 0.19);
                const py = loopCy + Math.sin(a) * (th * 0.36);
                const nearCenter = Math.abs(px - W * 0.5) < tw * 0.18;
                ctx.fillStyle = nearCenter ? '#f43f5e' : '#38bdf8';
                ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
              }
            }
            setTelemetry(telemetryEl, [
              ['Mecanismo', 'Convecção (diferença de densidade)'],
              ['Fluido', state.convFluid === 'water' ? 'Água' : state.convFluid === 'air' ? 'Ar' : 'Óleo'],
              ['Regra Física', 'Quente sobe (menos denso) • Frio desce (mais denso)'],
            ]);
          } else {
            // Full-screen Radiation across Vacuum
            const T = Math.max(300, state.tHot * 6);
            const sx = 165, rx = W - 185, cy = H * 0.5;
            // Hot emitter
            ctx.save(); ctx.shadowColor = '#f97316'; ctx.shadowBlur = 35;
            ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(sx, cy, 46, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
            ctx.fillText(`${Math.round(T)} K`, sx, cy + 4);

            // Vacuum IR waves
            for (const dy of [-55, 0, 55]) {
              ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.6; ctx.beginPath();
              for (let x = sx + 58; x <= rx - 58; x += 6) {
                const y = cy + dy + Math.sin(x * 0.08 - state.phase * 8) * 10;
                if (x === sx + 58) ctx.moveTo(x, y); else ctx.lineTo(x, y);
              }
              ctx.stroke();
            }

            // Receiver surface (black absorbs, mirror reflects!)
            const rCol = state.radEmiss > 0.7 ? '#0f172a' : state.radEmiss > 0.3 ? '#64748b' : '#e2e8f0';
            ctx.fillStyle = rCol; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(rx - 28, cy - 85, 56, 170, 10); ctx.fill(); ctx.stroke();
            const pAbs = state.radEmiss * 5.67e-8 * Math.pow(T, 4);

            setTelemetry(telemetryEl, [
              ['Mecanismo', 'Irradiação (Ondas IV no Vácuo)'],
              ['Emissividade ε', `${state.radEmiss.toFixed(2)} (${Math.round(state.radEmiss * 100)}% absorvido)`],
              ['Potência Absorvida', `${(pAbs / 1000).toFixed(2)} kW/m²`],
            ]);
          }
        }
      },
      destroy() {},
    };
  },
};
