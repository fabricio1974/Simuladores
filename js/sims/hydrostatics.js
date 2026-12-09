import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';

export const hydrostaticsSim = {
  id: 'hydrostatics',
  year: 1,
  yearLabel: '1º Ano • Hidrostática',
  cap: 'Cap. 20 — Vasos Comunicantes, Stevin (Furos), Empuxo e Pascal',
  title: 'Hidrostática: Vasos Comunicantes, 3 Furos, Empuxo e Pascal',
  desc: 'Explore Vasos Comunicantes (Tubo em U com líquidos imiscíveis), Pressão por Profundidade (3 furos no recipiente), Empuxo de Arquimedes e Prensa Hidráulica de Pascal.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;

    const state = {
      mode: 'utube', // 'utube' | 'holes' | 'buoyancy' | 'pascal'
      // U-Tube (Vasos Comunicantes)
      rho1: 1000, // Water (kg/m3)
      rho2: 800,  // Oil (kg/m3)
      h2Cm: 20,   // Height of liquid 2 column (cm)
      // 3-Hole Tank
      tankWater: 90, // % full
      tankRho: 1000,
      // Buoyancy
      objRho: 650,
      liqRho: 1000,
      objVol: 0.02, // m3
      // Pascal
      f1: 50, r1: 4, r2: 14,
    };

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Experimento de Hidrostática',
      value: state.mode,
      columns: 2,
      options: [
        { value: 'utube', label: '🧪 Vasos Comunicantes' },
        { value: 'holes', label: '💧 Pressão (3 Furos)' },
        { value: 'buoyancy', label: '⛵ Empuxo' },
        { value: 'pascal', label: '⚙️ Prensa Pascal' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'utube') {
        addButtonGroup(dynWrap, {
          label: 'Par de Líquidos Imiscíveis',
          value: '',
          columns: 3,
          options: [
            { value: 'oil', label: 'Água + Óleo' },
            { value: 'alc', label: 'Água + Álcool' },
            { value: 'hg', label: 'Mercúrio + Água' },
          ],
          onChange: (p) => {
            if (p === 'oil') { state.rho1 = 1000; state.rho2 = 800; }
            else if (p === 'alc') { state.rho1 = 1000; state.rho2 = 790; }
            else { state.rho1 = 13600; state.rho2 = 1000; }
            buildControls();
          },
        });
        addSlider(dynWrap, { label: 'Densidade Líquido 1 (azul)', min: 800, max: 13600, step: 100, value: state.rho1, unit: ' kg/m³', onChange: (v) => { state.rho1 = v; } });
        addSlider(dynWrap, { label: 'Densidade Líquido 2 (amarelo)', min: 600, max: 2000, step: 20, value: state.rho2, unit: ' kg/m³', onChange: (v) => { state.rho2 = v; } });
        addSlider(dynWrap, { label: 'Coluna Líquido 2 (h₂)', min: 8, max: 30, step: 1, value: state.h2Cm, unit: ' cm', onChange: (v) => { state.h2Cm = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'P_A = P_B \\Rightarrow d_1 \\cdot h_1 = d_2 \\cdot h_2' },
          { tex: 'h_1 = \\frac{d_2}{d_1} \\cdot h_2' },
        ]);
      } else if (state.mode === 'holes') {
        addSlider(dynWrap, { label: 'Nível do Líquido', min: 45, max: 100, step: 5, value: state.tankWater, unit: '%', onChange: (v) => { state.tankWater = v; } });
        addSlider(dynWrap, { label: 'Densidade (d)', min: 700, max: 1400, step: 50, value: state.tankRho, unit: ' kg/m³', onChange: (v) => { state.tankRho = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'P = P_{\\text{atm}} + d \\cdot g \\cdot h \\quad \\text{(Lei de Stevin)}' },
          { tex: 'v_{\\text{jato}} = \\sqrt{2 g h}' },
          'Quanto maior a profundidade h, maior a pressão e mais longe o jato alcança!',
        ]);
      } else if (state.mode === 'buoyancy') {
        addSlider(dynWrap, { label: 'Densidade do Bloco', min: 200, max: 2500, step: 50, value: state.objRho, unit: ' kg/m³', onChange: (v) => { state.objRho = v; } });
        addSlider(dynWrap, { label: 'Densidade do Líquido', min: 700, max: 1500, step: 50, value: state.liqRho, unit: ' kg/m³', onChange: (v) => { state.liqRho = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'E = d_{\\text{liq}} \\cdot V_{\\text{sub}} \\cdot g' },
          { tex: '\\text{Flutua se } d_{\\text{obj}} < d_{\\text{liq}} \\quad (f_{\\text{sub}} = d_{\\text{obj}}/d_{\\text{liq}})' },
        ]);
      } else {
        addSlider(dynWrap, { label: 'Força F₁ (êmbolo menor)', min: 10, max: 200, step: 10, value: state.f1, unit: ' N', onChange: (v) => { state.f1 = v; } });
        addSlider(dynWrap, { label: 'Raio menor (r₁)', min: 2, max: 8, step: 1, value: state.r1, unit: ' cm', onChange: (v) => { state.r1 = v; } });
        addSlider(dynWrap, { label: 'Raio maior (r₂)', min: 8, max: 24, step: 1, value: state.r2, unit: ' cm', onChange: (v) => { state.r2 = v; } });
        addFormulaBox(dynWrap, [
          { tex: '\\frac{F_1}{A_1} = \\frac{F_2}{A_2} \\Rightarrow F_2 = F_1 \\left(\\frac{r_2}{r_1}\\right)^2' },
        ]);
      }
    }
    buildControls();

    return {
      update() {},
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 38);

        if (state.mode === 'utube') {
          // Communicating Vessels (U-Tube with immiscible liquids — matching reference!)
          const h1Cm = Math.min(34, (state.rho2 / state.rho1) * state.h2Cm);
          const pxPerCm = 8.2;
          const baseY = H - 72;
          const zeroY = baseY - 68; // interface level y = 0
          const leftX = W * 0.34, rightX = W * 0.66, tubeW = 36;

          // U-Tube glass background
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(leftX - tubeW / 2, 62); ctx.lineTo(leftX - tubeW / 2, baseY);
          ctx.lineTo(rightX + tubeW / 2, baseY); ctx.lineTo(rightX + tubeW / 2, 62);
          ctx.moveTo(leftX + tubeW / 2, 62); ctx.lineTo(leftX + tubeW / 2, baseY - tubeW);
          ctx.lineTo(rightX - tubeW / 2, baseY - tubeW); ctx.lineTo(rightX - tubeW / 2, 62);
          ctx.stroke();

          // Liquid 1 (Water/Mercury - blue) filling bottom + left up to h1 + right up to zeroY
          const h1Px = h1Cm * pxPerCm;
          const h2Px = state.h2Cm * pxPerCm;
          ctx.fillStyle = state.rho1 > 5000 ? '#94a3b8' : '#0ea5e9';
          // Bottom bar
          ctx.fillRect(leftX - tubeW / 2 + 2, baseY - tubeW + 2, (rightX - leftX) + tubeW - 4, tubeW - 4);
          // Left column
          ctx.fillRect(leftX - tubeW / 2 + 2, zeroY - h1Px, tubeW - 4, (baseY - tubeW + 2) - (zeroY - h1Px));
          // Right stub below interface
          ctx.fillRect(rightX - tubeW / 2 + 2, zeroY, tubeW - 4, (baseY - tubeW + 2) - zeroY);

          // Liquid 2 (Oil/Alcohol - yellow) on right arm above interface
          ctx.fillStyle = '#facc15';
          ctx.fillRect(rightX - tubeW / 2 + 2, zeroY - h2Px, tubeW - 4, h2Px);

          // Reference level dashed line y = 0
          ctx.strokeStyle = '#34d399'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(leftX - 85, zeroY); ctx.lineTo(rightX + 85, zeroY); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#34d399'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'right';
          ctx.fillText('y = 0 (P_A = P_B)', leftX - 92, zeroY + 4);

          // Height dimension brackets h1 (left) and h2 (right)
          const drawDim = (x, yTop, yBot, lbl, col) => {
            ctx.strokeStyle = col; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x, yBot);
            ctx.moveTo(x - 6, yTop); ctx.lineTo(x + 6, yTop);
            ctx.moveTo(x - 6, yBot); ctx.lineTo(x + 6, yBot); ctx.stroke();
            ctx.fillStyle = col; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
            ctx.fillText(lbl, x, (yTop + yBot) / 2 - 8);
          };
          drawDim(leftX - 54, zeroY - h1Px, zeroY, `h₁=${h1Cm.toFixed(1)}cm`, '#38bdf8');
          drawDim(rightX + 58, zeroY - h2Px, zeroY, `h₂=${state.h2Cm.toFixed(1)}cm`, '#facc15');

          setTelemetry(telemetryEl, [
            ['h₁ (Líquido 1)', `${h1Cm.toFixed(2)} cm`],
            ['h₂ (Líquido 2)', `${state.h2Cm.toFixed(1)} cm`],
            ['Pressão interface', `${((state.rho2 * 9.8 * state.h2Cm * 0.01)).toFixed(0)} Pa`],
            ['Razão d₂/d₁', `${(state.rho2 / state.rho1).toFixed(3)}`],
          ]);
        } else if (state.mode === 'holes') {
          // 3-Hole Hydrostatic Pressure Tank (matching reference!)
          const tx = 145, tw = 165, baseY = H - 62, th = 355;
          const waterH = (state.tankWater / 100) * (th - 22);
          const waterTop = baseY - waterH;

          // Depth arrow on far left
          drawArrow(ctx, 78, baseY - th + 30, 78, baseY - 20, '#f43f5e', 4);
          ctx.save(); ctx.translate(58, baseY - th / 2); ctx.rotate(-Math.PI / 2);
          ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('A pressão aumenta com a profundidade', 0, 0);
          ctx.restore();

          // Water column
          const wGrad = ctx.createLinearGradient(0, waterTop, 0, baseY);
          wGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
          wGrad.addColorStop(1, 'rgba(3, 105, 161, 0.85)');
          ctx.fillStyle = wGrad;
          ctx.fillRect(tx, waterTop, tw, waterH);

          // Glass cylinder walls
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3.5;
          ctx.strokeRect(tx, baseY - th, tw, th);

          ctx.fillStyle = '#e0f2fe'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Baixa pressão', tx + tw / 2, waterTop + 28);
          ctx.fillText('Alta pressão', tx + tw / 2, baseY - 22);

          // 3 holes at 25%, 52%, 78% from bottom
          const holes = [
            { yFrac: 0.72, lbl: 'Jato mais fraco', col: '#7dd3fc' },
            { yFrac: 0.48, lbl: 'Jato médio', col: '#38bdf8' },
            { yFrac: 0.22, lbl: 'Jato mais forte', col: '#0284c7' },
          ];
          const pxPerM = 48;
          const Pvals = [];
          holes.forEach((h) => {
            const hy = baseY - h.yFrac * th;
            const depthPx = hy - waterTop;
            ctx.fillStyle = '#0f172a'; ctx.fillRect(tx + tw - 2, hy - 5, 10, 10);
            if (depthPx > 4) {
              const depthM = depthPx / pxPerM;
              const yAboveFloorM = (baseY - hy) / pxPerM;
              const v = Math.sqrt(2 * 9.8 * depthM);
              const tFlight = Math.sqrt((2 * yAboveFloorM) / 9.8);
              const P = state.tankRho * 9.8 * depthM;
              Pvals.push(P);
              ctx.strokeStyle = h.col; ctx.lineWidth = 5; ctx.lineCap = 'round';
              ctx.beginPath();
              for (let i = 0; i <= 40; i++) {
                const ti = (i / 40) * tFlight;
                const sx = tx + tw + 8 + (v * ti) * pxPerM * 1.15;
                const sy = hy + (0.5 * 9.8 * ti * ti) * pxPerM;
                if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
              }
              ctx.stroke();
              const hitX = tx + tw + 8 + (v * tFlight) * pxPerM * 1.15;
              ctx.fillStyle = h.col; ctx.font = 'bold 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
              ctx.fillText(`${(P / 1000).toFixed(1)} kPa`, Math.min(W - 40, hitX), baseY + 18);
            }
          });

          setTelemetry(telemetryEl, [
            ['Pressão Furo Superior', Pvals[0] ? `${(Pvals[0] / 1000).toFixed(2)} kPa` : 'Sem água'],
            ['Pressão Furo Médio', Pvals[1] ? `${(Pvals[1] / 1000).toFixed(2)} kPa` : 'Sem água'],
            ['Pressão Furo Inferior', Pvals[2] ? `${(Pvals[2] / 1000).toFixed(2)} kPa` : 'Sem água'],
            ['Densidade d', `${state.tankRho} kg/m³`],
          ]);
        } else if (state.mode === 'buoyancy') {
          const tx = W * 0.25, tw = W * 0.5, baseY = H - 55, waterTop = 165;
          ctx.fillStyle = 'rgba(14, 165, 233, 0.36)';
          ctx.fillRect(tx, waterTop, tw, baseY - waterTop);
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
          ctx.strokeRect(tx, 95, tw, baseY - 95);

          const subFrac = Math.min(1, state.objRho / state.liqRho);
          const sinks = state.objRho > state.liqRho;
          const bH = 72;
          const by = sinks ? baseY - bH : waterTop - bH * (1 - subFrac);
          const bx = W * 0.5 - 42;
          ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(bx, by, 84, bH, 8); ctx.fill(); ctx.stroke();

          const P = state.objRho * state.objVol * 9.8;
          const E = state.liqRho * (state.objVol * subFrac) * 9.8;
          drawArrow(ctx, W * 0.5, by + bH / 2, W * 0.5, by + bH / 2 + Math.min(110, P * 0.35), '#f43f5e', 3);
          drawArrow(ctx, W * 0.5, by + bH / 2, W * 0.5, by + bH / 2 - Math.min(110, E * 0.35), '#34d399', 3);

          setTelemetry(telemetryEl, [
            ['Peso P', `${P.toFixed(1)} N`],
            ['Empuxo E', `${E.toFixed(1)} N`],
            ['Volume Submerso', `${Math.round(subFrac * 100)}%`],
            ['Situação', sinks ? 'Afunda (P > E)' : 'Flutua em Equilíbrio (E = P)'],
          ]);
        } else {
          // Pascal Hydraulic Press
          const ratio = (state.r2 / state.r1) ** 2;
          const f2 = state.f1 * ratio;
          const baseY = H - 70;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
          ctx.fillRect(190, baseY - 60, 440, 60);
          ctx.fillRect(190, 220, state.r1 * 12, baseY - 220);
          ctx.fillRect(630 - state.r2 * 10, 220, state.r2 * 10, baseY - 220);
          drawArrow(ctx, 190 + state.r1 * 6, 155, 190 + state.r1 * 6, 215, '#f59e0b', 3.5);
          drawArrow(ctx, 630 - state.r2 * 5, 220, 630 - state.r2 * 5, 125, '#34d399', 4);
          ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(`F₁ = ${state.f1} N`, 190 + state.r1 * 6, 145);
          ctx.fillText(`F₂ = ${f2.toFixed(0)} N`, 630 - state.r2 * 5, 112);

          setTelemetry(telemetryEl, [
            ['Força Aplicada F₁', `${state.f1} N`],
            ['Força Resultante F₂', `${f2.toFixed(1)} N`],
            ['Multiplicação (A₂/A₁)', `${ratio.toFixed(1)}×`],
          ]);
        }
      },
      destroy() {},
    };
  },
};
