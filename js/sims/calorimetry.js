import { addSlider, addSelect, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';

const BLOCK_METALS = {
  Al: { name: 'Alumínio (c = 0,22 cal/g°C)', c: 0.22, col: '#94a3b8', stroke: '#e2e8f0' },
  Fe: { name: 'Ferro (c = 0,11 cal/g°C)',    c: 0.11, col: '#475569', stroke: '#94a3b8' },
  Cu: { name: 'Cobre (c = 0,092 cal/g°C)',   c: 0.092, col: '#d97745', stroke: '#fdba74' },
  Au: { name: 'Ouro (c = 0,031 cal/g°C)',    c: 0.031, col: '#eab308', stroke: '#fef08a' },
  Pb: { name: 'Chumbo (c = 0,030 cal/g°C)',  c: 0.030, col: '#64748b', stroke: '#cbd5e1' },
};

const COND_MATERIALS = {
  Cu:    { name: 'Cobre (k = 400 W/m·K)',    k: 400,  col: '#d97745' },
  Al:    { name: 'Alumínio (k = 237 W/m·K)', k: 237,  col: '#94a3b8' },
  Fe:    { name: 'Ferro (k = 80 W/m·K)',     k: 80,   col: '#64748b' },
  Glass: { name: 'Vidro (k = 1,0 W/m·K)',    k: 1.0,  col: '#38bdf8' },
  Wood:  { name: 'Madeira (k = 0,15 W/m·K)', k: 0.15, col: '#a16207' },
};

// Exact 5-segment heating curve of 1g of H2O from -20°C to +130°C (in cal/g)
// Q1: -20..0 (ice, c=0.5) = 10 cal/g
// Q2: melt at 0°C (Lf=80) = 80 cal/g (cum 90)
// Q3: 0..100 (water, c=1.0) = 100 cal/g (cum 190)
// Q4: boil at 100°C (Lv=540) = 540 cal/g (cum 730)
// Q5: 100..130 (steam, c=0.48) = 14.4 cal/g (cum 744.4)
const Q_MAX_PER_G = 744.4;

function evalWaterPhase(qPerG) {
  const q = Math.max(0, Math.min(Q_MAX_PER_G, qPerG));
  if (q <= 10) {
    return { T: -20 + q / 0.5, phase: 'Gelo (Sólido)', iceFrac: 1, liqFrac: 0, vapFrac: 0, kind: 'Calor Sensível (Q = mcΔθ)' };
  }
  if (q <= 90) {
    const f = (q - 10) / 80;
    return { T: 0, phase: `Fusão (${Math.round(f * 100)}% líquido)`, iceFrac: 1 - f, liqFrac: f, vapFrac: 0, kind: 'Calor Latente (Q = m·Lf)' };
  }
  if (q <= 190) {
    return { T: q - 90, phase: 'Água Líquida', iceFrac: 0, liqFrac: 1, vapFrac: 0, kind: 'Calor Sensível (Q = mcΔθ)' };
  }
  if (q <= 730) {
    const f = (q - 190) / 540;
    return { T: 100, phase: `Ebulição (${Math.round(f * 100)}% vapor)`, iceFrac: 0, liqFrac: 1 - f, vapFrac: f, kind: 'Calor Latente (Q = m·Lv)' };
  }
  return { T: 100 + (q - 730) / 0.48, phase: 'Vapor Superaquecido', iceFrac: 0, liqFrac: 0, vapFrac: 1, kind: 'Calor Sensível (Q = mcΔθ)' };
}

export const calorimetrySim = {
  id: 'calorimetry',
  year: 2,
  yearLabel: '2º Ano • Calorimetria',
  cap: 'Caps. 4 a 7 — Calorimetria, Propagação do Calor e Mudanças de Fase',
  title: 'Calorimetria: Curva, Calorímetro e Propagação',
  desc: 'Explore a Curva de Aquecimento da Água, mergulhe o bloco no Calorímetro (∑Q = 0) ou arraste a barra condutora no modo Propagação (Lei de Fourier, Convecção e Irradiação)!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'curve', // 'curve' | 'mixer' | 'transfer'
      // Mode 1: Heating Curve
      massH2O: 100,  // grams
      qPerG: 45,     // current heat added per gram (0..744.4 cal/g)
      powerRate: 45, // cal/g per second when heating
      heating: false,
      // Mode 2: Interactive Calorimeter Mixer
      metalKey: 'Cu',
      mBlock: 200,   // g
      tBlock0: 250,  // °C
      mWater: 200,   // g
      tWater0: 20,   // °C
      blockX: 195,
      blockY: 112,
      submerged: false,
      curTBlock: 250,
      curTWater: 20,
      mixHistory: [],
      // Mode 3: Heat Transfer (Cap. 6 — Fourier Conduction, Convection, Radiation)
      condMat: 'Cu',
      barL: 0.50,    // meters (0.20..1.00)
      barAreaM2: 0.001, // 10 cm^2
      tHot: 100,     // °C
      tCold: 0,      // °C
      useJoules: false,
      dragging: null, // 'curve' | 'block' | 'barL' | null
      t: 0,
    };

    const curveBox = { x: 350, y: 55, w: 465, h: 365 };
    const calTank = { x: 95, y: 215, w: 200, h: 190 };

    const resetMixer = () => {
      state.blockX = 195;
      state.blockY = 112;
      state.submerged = false;
      state.curTBlock = state.tBlock0;
      state.curTWater = state.tWater0;
      state.mixHistory = [{ tb: state.tBlock0, tw: state.tWater0 }];
    };

    const heatBtn = document.createElement('button');
    heatBtn.className = 'btn primary';
    heatBtn.textContent = '🔥 Aquecer Água';
    heatBtn.onclick = () => {
      if (state.mode !== 'curve') {
        state.mode = 'curve';
        modeGrp.setActive('curve');
      }
      if (state.qPerG >= Q_MAX_PER_G - 1) state.qPerG = 0;
      state.heating = !state.heating;
      heatBtn.textContent = state.heating ? '⏸ Pausar Fogareiro' : '🔥 Aquecer Água';
    };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn';
    resetBtn.textContent = '↻ Reiniciar';
    resetBtn.onclick = () => {
      state.qPerG = 0;
      state.heating = false;
      heatBtn.textContent = '🔥 Aquecer Água';
      resetMixer();
    };
    actionsEl.append(heatBtn, resetBtn);

    const modeGrp = addButtonGroup(controlsEl, {
      label: 'Experimento de Calorimetria',
      columns: 3,
      value: state.mode,
      options: [
        { value: 'curve', label: '1. Curva T×Q' },
        { value: 'mixer', label: '2. Calorímetro' },
        { value: 'transfer', label: '3. Propagação' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addSlider(controlsEl, {
      label: 'Massa de Água (Curva)',
      min: 50, max: 500, step: 50, value: state.massH2O, unit: ' g',
      onChange: (v) => { state.massH2O = v; },
    });

    addSlider(controlsEl, {
      label: 'Potência do Fogareiro',
      min: 15, max: 120, step: 5, value: state.powerRate, unit: ' cal/s',
      onChange: (v) => { state.powerRate = v; },
    });

    addSelect(controlsEl, {
      label: 'Metal do Bloco (Calorímetro)',
      value: state.metalKey,
      options: Object.entries(BLOCK_METALS).map(([k, m]) => ({ value: k, label: m.name })),
      onChange: (k) => { state.metalKey = k; resetMixer(); },
    });

    addSlider(controlsEl, {
      label: 'Temp. Inicial Bloco (T_b)',
      min: 60, max: 400, step: 10, value: state.tBlock0, unit: ' °C',
      onChange: (v) => { state.tBlock0 = v; resetMixer(); },
    });

    addSlider(controlsEl, {
      label: 'Massa do Bloco (m_b)',
      min: 50, max: 500, step: 50, value: state.mBlock, unit: ' g',
      onChange: (v) => { state.mBlock = v; resetMixer(); },
    });

    addSlider(controlsEl, {
      label: 'Temp. Inicial Água (T_água)',
      min: 5, max: 60, step: 1, value: state.tWater0, unit: ' °C',
      onChange: (v) => { state.tWater0 = v; resetMixer(); },
    });

    addCheckbox(controlsEl, {
      label: 'Exibir energia em Joules (kJ / J)',
      checked: state.useJoules,
      onChange: (v) => { state.useJoules = v; },
    });

    addSelect(controlsEl, {
      label: 'Material da Barra (Condução — Cap. 6)',
      value: state.condMat,
      options: Object.entries(COND_MATERIALS).map(([k, m]) => ({ value: k, label: m.name })),
      onChange: (k) => { state.condMat = k; },
    });

    const barLSlider = addSlider(controlsEl, {
      label: 'Comprimento da Barra (L)',
      min: 0.2, max: 1.0, step: 0.05, value: state.barL, unit: ' m',
      onChange: (v) => { state.barL = v; },
    });

    addFormulaBox(controlsEl, [
      'Sensível: Q = m · c · Δθ  |  Latente: Q = m · L',
      'Trocas: Q_cedido + Q_recebido = 0',
      'Fourier (Condução): Φ = k · A · Δθ / L'
    ]);

    resetMixer();

    const updateCurveFromX = (mx) => {
      const axX = curveBox.x + 48;
      const plotW = curveBox.w - 66;
      const frac = Math.max(0, Math.min(1, (mx - axX) / plotW));
      state.qPerG = frac * Q_MAX_PER_G;
    };

    const hotRightX = 140;
    const getColdLeftX = () => hotRightX + state.barL * 430;

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'curve') {
        if (mx >= curveBox.x && mx <= curveBox.x + curveBox.w && my >= curveBox.y && my <= curveBox.y + curveBox.h) {
          state.dragging = 'curve';
          state.heating = false;
          heatBtn.textContent = '🔥 Aquecer Água';
          updateCurveFromX(mx);
        }
      } else if (state.mode === 'mixer') {
        if (Math.abs(mx - state.blockX) < 38 && Math.abs(my - state.blockY) < 34) {
          state.dragging = 'block';
        }
      } else if (state.mode === 'transfer') {
        const cxCold = getColdLeftX();
        if (mx >= cxCold - 16 && mx <= cxCold + 96 && my >= 72 && my <= 215) {
          state.dragging = 'barL';
        }
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (state.dragging === 'curve') {
        updateCurveFromX(mx);
      } else if (state.dragging === 'block') {
        state.blockX = Math.max(125, Math.min(265, mx));
        state.blockY = Math.max(75, Math.min(365, my));
        if (state.blockY > calTank.y + 42) state.submerged = true;
      } else if (state.dragging === 'barL') {
        const newL = Math.round(Math.max(0.2, Math.min(1.0, (mx - hotRightX - 38) / 430)) * 20) / 20;
        state.barL = newL;
        barLSlider.setDisplayValue(newL);
      }
    };

    const onUp = () => {
      if (state.dragging === 'block' && state.submerged) {
        // Settle cleanly inside the calorimeter water
        state.blockX = calTank.x + calTank.w / 2;
        state.blockY = calTank.y + calTank.h - 42;
      }
      state.dragging = null;
    };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      state.t += dt;
      if (state.mode === 'curve') {
        if (state.heating) {
          state.qPerG += state.powerRate * dt;
          if (state.qPerG >= Q_MAX_PER_G) {
            state.qPerG = Q_MAX_PER_G;
            state.heating = false;
            heatBtn.textContent = '🔥 Aquecer Água';
          }
        }
        const ph = evalWaterPhase(state.qPerG);
        const qCal = state.qPerG * state.massH2O;
        const qStr = state.useJoules ? `${((qCal * 4.186) / 1000).toFixed(1)} kJ` : `${(qCal / 1000).toFixed(1)} kcal`;
        setTelemetry(telemetryEl, [
          ['Temperatura', `${ph.T.toFixed(1)} °C`],
          ['Calor Total Q', qStr],
          ['Estado', ph.phase],
          ['Processo', ph.kind],
        ]);
      } else if (state.mode === 'mixer') {
        const met = BLOCK_METALS[state.metalKey];
        const cB = state.mBlock * met.c;
        const cW = state.mWater * 1.0;
        const rawTEq = (cB * state.tBlock0 + cW * state.tWater0) / (cB + cW);
        const boiled = rawTEq >= 100;
        const tEq = Math.min(100, rawTEq);

        if (state.submerged) {
          const rate = 1.6;
          state.curTBlock += (tEq - state.curTBlock) * Math.min(1, dt * rate);
          state.curTWater += (tEq - state.curTWater) * Math.min(1, dt * rate);
          if (state.mixHistory.length < 220) {
            state.mixHistory.push({ tb: state.curTBlock, tw: state.curTWater });
          }
        }
        const qExchanged = cW * (state.curTWater - state.tWater0);
        const qExStr = state.useJoules ? `${((qExchanged * 4.186) / 1000).toFixed(2)} kJ` : `${(qExchanged / 1000).toFixed(2)} kcal`;
        setTelemetry(telemetryEl, [
          ['T_bloco', `${state.curTBlock.toFixed(1)} °C`],
          ['T_água', `${state.curTWater.toFixed(1)} °C`],
          ['T_equilíbrio', `${tEq.toFixed(1)} °C`],
          ['Q trocado', qExStr],
          ['Status', !state.submerged ? 'Arraste o bloco p/ água!' : boiled ? '♨️ Água entrou em ebulição (100 °C)!' : '∑Q = 0 (Troca de calor!)'],
        ]);
      } else {
        const mat = COND_MATERIALS[state.condMat];
        const dT = state.tHot - state.tCold;
        const phiW = (mat.k * state.barAreaM2 * dT) / state.barL; // Watts (J/s)
        setTelemetry(telemetryEl, [
          ['Material', mat.name.split(' (')[0]],
          ['Condutividade k', `${mat.k} W/(m·K)`],
          ['Comprimento L', `${state.barL.toFixed(2)} m (A = 10 cm²)`],
          ['Fluxo Φ (Fourier)', phiW >= 1 ? `${phiW.toFixed(1)} W` : `${phiW.toFixed(3)} W`],
          ['Tipo', mat.k >= 50 ? 'Condutor Térmico' : 'Isolante Térmico'],
        ]);
      }
    }

    function drawHeatingCurve(w, h) {
      const ph = evalWaterPhase(state.qPerG);

      // Left: Animated Beaker with Ice / Liquid / Boiling Bubbles / Steam!
      const bx = 85, by = 145, bw = 200, bh = 225;
      // Liquid level proportional to liquid fraction (or full solid ice)
      const liqH = 145 * Math.max(0, ph.liqFrac + ph.iceFrac * 0.92);
      if (liqH > 2) {
        const waterCol = ph.T > 70 ? 'rgba(248, 113, 113, 0.34)' : 'rgba(14, 165, 233, 0.36)';
        ctx.fillStyle = waterCol;
        ctx.fillRect(bx + 4, by + bh - liqH, bw - 8, liqH - 2);
      }

      // Ice Cubes shrinking proportionally to iceFrac!
      if (ph.iceFrac > 0.02) {
        const cubeSz = 30 * Math.cbrt(ph.iceFrac);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 4; i++) {
          const cx = bx + 32 + i * 42;
          const cy = by + bh - liqH + 6 + (i % 2) * 14 + Math.sin(state.t * 2 + i) * 3;
          ctx.beginPath(); ctx.roundRect(cx, cy, cubeSz, cubeSz, 5); ctx.fill(); ctx.stroke();
        }
      }

      // Boiling bubbles & rising steam when T >= 98°C
      if (ph.T >= 98) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 12; i++) {
          const rx = bx + 22 + ((i * 37) % (bw - 44));
          const ry = by + bh - 12 - ((state.t * 95 + i * 43) % Math.max(30, liqH));
          if (ph.liqFrac > 0.05) {
            ctx.beginPath(); ctx.arc(rx, ry, 4 + (i % 3), 0, Math.PI * 2); ctx.stroke();
          }
          // Rising steam wisps above beaker
          if (ph.vapFrac > 0.02) {
            const sy = by - ((state.t * 55 + i * 31) % 95);
            ctx.fillStyle = `rgba(226, 232, 240, ${0.18 * ph.vapFrac})`;
            ctx.beginPath(); ctx.arc(rx + Math.sin(state.t * 3 + i) * 10, sy, 12 + (i % 4) * 3, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // Beaker walls
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(bx, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by);
      ctx.stroke();

      // Burner flame underneath if heating
      if (state.heating) {
        for (let i = 0; i < 5; i++) {
          const fx = bx + 40 + i * 30;
          const fh = 18 + Math.sin(state.t * 16 + i) * 6;
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(fx - 9, by + bh + 28);
          ctx.quadraticCurveTo(fx, by + bh + 28 - fh * 1.5, fx + 9, by + bh + 28);
          ctx.fill();
        }
      }

      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 14px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${ph.T.toFixed(1)} °C`, bx + bw / 2, by + bh + 52);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(ph.phase, bx + bw / 2, by + bh + 70);

      // Right: Interactive Heating Curve T(°C) vs Q (cal/g)
      const cb = curveBox;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = state.dragging === 'curve' ? '#38bdf8' : '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(cb.x, cb.y, cb.w, cb.h, 10); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Curva de Aquecimento da Água — Arraste o ponto!', cb.x + 14, cb.y + 24);

      const axX = cb.x + 48, axY = cb.y + cb.h - 38;
      const plotW = cb.w - 66, plotH = cb.h - 82;
      const mapX = (q) => axX + (q / Q_MAX_PER_G) * plotW;
      const mapY = (T) => axY - ((T + 30) / 170) * plotH;

      // Reference 0°C and 100°C dashed lines
      for (const refT of [0, 100]) {
        const ry = mapY(refT);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(axX, ry); ctx.lineTo(axX + plotW, ry); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${refT}°C`, axX - 6, ry + 4);
      }

      // Axes
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(axX, cb.y + 40); ctx.lineTo(axX, axY); ctx.lineTo(axX + plotW, axY); ctx.stroke();

      // 5-segment exact piecewise heating curve
      const pts = [[0, -20], [10, 0], [90, 0], [190, 100], [730, 100], [744.4, 130]];
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      pts.forEach(([q, T], idx) => (idx === 0 ? ctx.moveTo(mapX(q), mapY(T)) : ctx.lineTo(mapX(q), mapY(T))));
      ctx.stroke();

      // Highlight Latent Heat Plateaus (clear of draggable handle!)
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Fusão (Latente)', mapX(10) + 4, mapY(0) + 20);
      ctx.textAlign = 'center';
      ctx.fillText(
        state.useJoules ? 'Ebulição (Lv = 2260 J/g)' : 'Ebulição (Lv = 540 cal/g)',
        mapX(460), mapY(100) - 16
      );

      // Draggable Operating Point with touch-friendly drawHandle
      const curX = mapX(state.qPerG), curY = mapY(ph.T);
      drawHandle(ctx, curX, curY, state.dragging === 'curve', '#fbbf24', 8);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(state.useJoules ? 'Calor fornecido Q (J/g)' : 'Calor fornecido Q (cal/g)', axX + plotW, axY + 22);
    }

    function drawCalorimeterMixer(w, h) {
      const met = BLOCK_METALS[state.metalKey];
      const ct = calTank;

      // Insulated Calorimeter Jacket
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(ct.x - 14, ct.y, ct.w + 28, ct.h + 14, 12); ctx.fill(); ctx.stroke();

      // Water inside calorimeter (color warms slightly with curTWater)
      const warm = Math.max(0, Math.min(1, (state.curTWater - 15) / 90));
      ctx.fillStyle = `rgba(${Math.round(14 + warm * 220)}, ${Math.round(165 - warm * 60)}, ${Math.round(233 - warm * 140)}, 0.44)`;
      ctx.fillRect(ct.x, ct.y + 38, ct.w, ct.h - 38);

      // Draggable Hot Metal Block
      const glow = Math.max(0, Math.min(1, (state.curTBlock - 40) / 300));
      ctx.fillStyle = met.col;
      ctx.strokeStyle = glow > 0.25 ? `rgba(248, 113, 113, ${0.4 + glow * 0.6})` : met.stroke;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(state.blockX - 32, state.blockY - 26, 64, 52, 8); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.metalKey, state.blockX, state.blockY - 4);
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText(`${state.curTBlock.toFixed(0)}°C`, state.blockX, state.blockY + 13);

      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillText(`Água (${state.mWater} g): ${state.curTWater.toFixed(1)} °C`, ct.x + ct.w / 2, ct.y + ct.h + 36);
      if (!state.submerged) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.fillText('↓ Arraste o bloco quente p/ dentro da água!', ct.x + ct.w / 2, 54);
      }

      // Right Side: Live Convergence Graph T_block(t) and T_water(t) -> T_eq!
      const gx = 355, gy = 55, gw = 460, gh = 365;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 10); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Convergência ao Equilíbrio Térmico (∑Q = 0)', gx + 14, gy + 24);

      const axX = gx + 48, axY = gy + gh - 38;
      const plotW = gw - 66, plotH = gh - 84;
      const maxT = Math.max(120, state.tBlock0 + 20);
      const mapY = (T) => axY - (Math.max(0, T) / maxT) * plotH;

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(axX, gy + 42); ctx.lineTo(axX, axY); ctx.lineTo(axX + plotW, axY); ctx.stroke();

      // Exact T_eq horizontal reference line (capped at 100°C boiling point)
      const cB = state.mBlock * met.c, cW = state.mWater * 1.0;
      const tEq = Math.min(100, (cB * state.tBlock0 + cW * state.tWater0) / (cB + cW));
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(axX, mapY(tEq)); ctx.lineTo(axX + plotW, mapY(tEq)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`T_eq = ${tEq.toFixed(1)} °C`, axX + plotW - 4, mapY(tEq) - 6);

      if (state.mixHistory.length > 1) {
        // Block curve (red)
        ctx.strokeStyle = '#f87171'; ctx.lineWidth = 2.5; ctx.beginPath();
        state.mixHistory.forEach((pt, idx) => {
          const x = axX + (idx / 220) * plotW;
          if (idx === 0) ctx.moveTo(x, mapY(pt.tb));
          else ctx.lineTo(x, mapY(pt.tb));
        });
        ctx.stroke();
        // Water curve (cyan)
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.beginPath();
        state.mixHistory.forEach((pt, idx) => {
          const x = axX + (idx / 220) * plotW;
          if (idx === 0) ctx.moveTo(x, mapY(pt.tw));
          else ctx.lineTo(x, mapY(pt.tw));
        });
        ctx.stroke();
      }

      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f87171'; ctx.fillText('— Bloco Metálico (cede calor)', gx + 54, gy + 54);
      ctx.fillStyle = '#38bdf8'; ctx.fillText('— Água (recebe calor)', gx + 54, gy + 70);
    }

    function drawHeatTransfer(w, h) {
      const mat = COND_MATERIALS[state.condMat];
      const dT = state.tHot - state.tCold;
      const phiW = (mat.k * state.barAreaM2 * dT) / state.barL;
      const coldX = getColdLeftX();
      const barY = 122, barH = 44;

      // Top Panel: Interactive Fourier Conduction Bridge
      ctx.fillStyle = 'rgba(18, 25, 48, 0.90)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(28, 22, w - 56, 232, 10); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Lei de Fourier (Condução): Φ = k·A·Δθ / L — Arraste a Fonte Fria para mudar L!', 44, 46);

      // Hot Reservoir (Left)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(52, 86, 88, 114, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('FONTE QUENTE', 96, 128);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px JetBrains Mono, monospace';
      ctx.fillText(`${state.tHot}°C`, 96, 152);

      // Conducting Bar with Live Hot->Cold Thermal Gradient
      const barGrad = ctx.createLinearGradient(hotRightX, 0, coldX, 0);
      barGrad.addColorStop(0, '#ef4444');
      barGrad.addColorStop(0.5, '#f59e0b');
      barGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = barGrad;
      ctx.strokeStyle = mat.col;
      ctx.lineWidth = 2.2;
      ctx.fillRect(hotRightX, barY, coldX - hotRightX, barH);
      ctx.strokeRect(hotRightX, barY, coldX - hotRightX, barH);

      // Animated thermal energy packets flowing proportionally to log10(1 + phiW)
      const pktSpeed = 16 + Math.log10(1 + phiW * 4) * 58;
      const pktCount = Math.max(3, Math.min(11, Math.round(2 + Math.log10(1 + phiW * 6) * 3)));
      const barPx = coldX - hotRightX;
      for (let i = 0; i < pktCount; i++) {
        const frac = ((state.t * (pktSpeed / Math.max(80, barPx)) + i / pktCount) % 1);
        const px = hotRightX + frac * barPx;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath(); ctx.arc(px, barY + barH / 2 + Math.sin(frac * 12 + i) * 7, 4.2, 0, Math.PI * 2); ctx.fill();
      }

      // Draggable Cold Reservoir (Right)
      ctx.fillStyle = state.dragging === 'barL' ? 'rgba(56, 189, 248, 0.36)' : 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = state.dragging === 'barL' ? '#fbbf24' : '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(coldX, 86, 88, 114, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bae6fd'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('FONTE FRIA', coldX + 44, 122);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px JetBrains Mono, monospace';
      ctx.fillText(`${state.tCold}°C`, coldX + 44, 146);
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText('↔ Arraste L', coldX + 44, 184);

      // Length dimension line below bar
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(hotRightX, 214); ctx.lineTo(coldX, 214); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText(`L = ${state.barL.toFixed(2)} m  •  ${mat.name.split(' (')[0]} (k = ${mat.k})`, (hotRightX + coldX) / 2, 234);

      // Flux Meter Badge (top-right inside Fourier panel, clean 10px clearance above cold block)
      const fluxTxt = phiW >= 1 ? `${phiW.toFixed(1)} W` : `${phiW.toFixed(3)} W`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = phiW >= 10 ? '#34d399' : '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(w - 196, 30, 152, 46, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('FLUXO DE CALOR Φ', w - 120, 46);
      ctx.fillStyle = phiW >= 10 ? '#34d399' : '#fbbf24'; ctx.font = 'bold 16px JetBrains Mono, monospace';
      ctx.fillText(fluxTxt, w - 120, 67);

      // Bottom 3 Mini-Panels: Condução vs. Convecção vs. Irradiação (Cap. 6)
      const cardY = 272, cardH = 204, gap = 16;
      const cardW = (w - 56 - gap * 2) / 3;
      const cards = [
        { title: '1. CONDUÇÃO (Sólidos)', sub: 'Contato direto • vibração atômica', accent: '#f97316' },
        { title: '2. CONVECÇÃO (Fluidos)', sub: 'Diferença de densidade (sobe/desce)', accent: '#38bdf8' },
        { title: '3. IRRADIAÇÃO (Vácuo)', sub: 'Ondas IV • não precisa de meio!', accent: '#fbbf24' },
      ];

      cards.forEach((c, idx) => {
        const cx0 = 28 + idx * (cardW + gap);
        ctx.fillStyle = 'rgba(18, 25, 48, 0.90)';
        ctx.strokeStyle = '#26335c';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(cx0, cardY, cardW, cardH, 10); ctx.fill(); ctx.stroke();

        ctx.fillStyle = c.accent; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(c.title, cx0 + cardW / 2, cardY + 22);
        ctx.fillStyle = '#94a3b8'; ctx.font = '10.5px Inter, sans-serif';
        ctx.fillText(c.sub, cx0 + cardW / 2, cardY + cardH - 14);

        const midX = cx0 + cardW / 2, midY = cardY + 108;
        if (idx === 0) {
          // Lattice atoms vibrating strongly on left (hot) -> gently on right (cold)
          for (let r = 0; r < 3; r++) {
            for (let col = 0; col < 6; col++) {
              const frac = col / 5;
              const amp = (1 - frac * 0.78) * 5.5;
              const ax = cx0 + 42 + col * ((cardW - 84) / 5) + Math.sin(state.t * 14 + col + r) * amp;
              const ay = cardY + 68 + r * 34 + Math.cos(state.t * 12 + col * 2) * amp * 0.7;
              ctx.fillStyle = `rgb(${Math.round(239 - frac * 180)}, ${Math.round(80 + frac * 105)}, ${Math.round(68 + frac * 175)})`;
              ctx.beginPath(); ctx.arc(ax, ay, 7.5, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else if (idx === 1) {
          // Fluid convection cell: rising red center arrows, sinking cyan side arrows
          ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(cx0 + 48, cardY + 48, cardW - 96, 108, 8); ctx.fill(); ctx.stroke();
          // Bottom flame
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(midX - 10, cardY + 170); ctx.quadraticCurveTo(midX, cardY + 148, midX + 10, cardY + 170); ctx.fill();
          // Animated convection loops (left & right cells)
          for (const side of [-1, 1]) {
            const lx = midX + side * 32, ly = cardY + 102;
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(lx, ly, 22, 34, 0, 0, Math.PI * 2); ctx.stroke();
            for (let p = 0; p < 4; p++) {
              const ang = state.t * 2.2 * side + (p * Math.PI) / 2;
              const px = lx + Math.cos(ang) * 22;
              const py = ly + Math.sin(ang) * 34;
              const hotSide = Math.abs(px - midX) < 32;
              ctx.fillStyle = hotSide ? '#f87171' : '#38bdf8';
              ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else {
          // Sun/Emitter on left -> sinusoidal IR waves crossing vacuum -> target planet/plate on right
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath(); ctx.arc(cx0 + 46, midY, 19, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(cx0 + cardW - 42, midY, 16, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2;
          for (const dy of [-22, 0, 22]) {
            ctx.beginPath();
            for (let i = 0; i <= 48; i++) {
              const f = i / 48;
              const wx = cx0 + 72 + f * (cardW - 138);
              const wy = midY + dy + Math.sin(f * Math.PI * 6 - state.t * 9) * 5;
              if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
            }
            ctx.stroke();
          }
          ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 9.5px JetBrains Mono, monospace';
          ctx.fillText('VÁCUO (Ondas IV)', midX, cardY + 58);
        }
      });
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      if (state.mode === 'curve') drawHeatingCurve(w, h);
      else if (state.mode === 'mixer') drawCalorimeterMixer(w, h);
      else drawHeatTransfer(w, h);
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
