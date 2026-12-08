import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';

const STAGE_NAMES_ENGINE = [
  'A→B: Expansão Isotérmica (absorve Q_Q)',
  'B→C: Expansão Adiabática (Q=0, esfria)',
  'C→D: Compressão Isotérmica (rejeita Q_F)',
  'D→A: Compressão Adiabática (Q=0, aquece)',
];

const STAGE_NAMES_FRIDGE = [
  'A→D: Expansão Adiabática (esfria)',
  'D→C: Expansão Isotérmica (retira Q_F)',
  'C→B: Compressão Adiabática (aquece)',
  'B→A: Compressão Isotérmica (rejeita Q_Q)',
];

export const heatEngineSim = {
  id: 'heat-engine',
  year: 2,
  yearLabel: '2º Ano • Termodinâmica',
  cap: 'Cap. 9 — 2ª Lei da Termodinâmica e Ciclo de Carnot',
  title: 'Máquinas Térmicas, Ciclo de Carnot e Refrigerador',
  desc: 'Arraste os reservatórios Quente (T_Q) e Frio (T_F) ou clique no diagrama P×V de Carnot para acompanhar o rendimento máximo η = 1 − T_F/T_Q e o modo Refrigerador!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'engine', // 'engine' | 'fridge'
      TQ: 800,        // Kelvin (400..1200)
      TF: 300,        // Kelvin (150..550, always <= TQ - 50)
      carnotFrac: 100,// % of Carnot efficiency (20..100%)
      qInput: 1000,   // J per cycle
      playing: true,
      cycleU: 0,      // 0..4 continuous cycle parameter (0..1 AB, 1..2 BC, 2..3 CD, 3..4 DA)
      wheelAngle: 0,
      flowPhase: 0,
      logVolume: false,
      dragging: null, // 'TQ' | 'TF' | null
    };

    const hotBox = { x: 42, y: 48, w: 265, h: 66 };
    const coldBox = { x: 42, y: 378, w: 265, h: 66 };
    const pvBox = { x: 358, y: 48, w: 455, h: 396 };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn primary';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };
    actionsEl.appendChild(pauseBtn);

    addButtonGroup(controlsEl, {
      label: 'Operação Termodinâmica',
      columns: 2,
      value: state.mode,
      options: [
        { value: 'engine', label: '⚙️ Motor (Horário)' },
        { value: 'fridge', label: '❄️ Refrigerador' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    const tqSlider = addSlider(controlsEl, {
      label: 'Fonte Quente (T_Q)',
      min: 400, max: 1200, step: 10, value: state.TQ, unit: ' K',
      onChange: (v) => {
        state.TQ = Math.max(state.TF + 50, v);
        tqSlider.setDisplayValue(state.TQ);
      },
    });

    const tfSlider = addSlider(controlsEl, {
      label: 'Fonte Fria (T_F)',
      min: 150, max: 550, step: 10, value: state.TF, unit: ' K',
      onChange: (v) => {
        state.TF = Math.min(state.TQ - 50, v);
        tfSlider.setDisplayValue(state.TF);
      },
    });

    addSlider(controlsEl, {
      label: 'Eficiência Real (% de Carnot)',
      min: 25, max: 100, step: 5, value: state.carnotFrac, unit: '%',
      onChange: (v) => { state.carnotFrac = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Escala logarítmica em V (P×V)',
      checked: state.logVolume,
      onChange: (v) => { state.logVolume = v; },
    });

    addFormulaBox(controlsEl, [
      'η_Carnot = 1 − (T_F / T_Q)  < 100%',
      'Motor: τ = Q_Q − Q_F   |   η = τ / Q_Q',
      'Refrigerador: COP = Q_F / τ ≤ T_F/(T_Q−T_F)'
    ]);

    // Build exact 4-branch Carnot P×V vertices (gamma = 5/3 -> T*V^(2/3) = const)
    function computeCarnotBranches() {
      const Va = 3.0;
      const Vb = 6.2;
      const ratioAd = Math.pow(state.TQ / state.TF, 1.5);
      const Vc = Vb * ratioAd;
      const Vd = Va * ratioAd;
      const nR = 0.082; // normalized P = nR*T/V

      const branch = (v1, v2, fnP, steps = 28) => {
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const f = i / steps;
          const v = v1 * Math.pow(v2 / v1, f);
          pts.push({ V: v, P: fnP(v) });
        }
        return pts;
      };

      const Pa = (nR * state.TQ) / Va;
      const Pb = (nR * state.TQ) / Vb;
      const Pc = (nR * state.TF) / Vc;
      const Pd = (nR * state.TF) / Vd;

      const ab = branch(Va, Vb, (v) => (nR * state.TQ) / v);
      const bc = branch(Vb, Vc, (v) => Pb * Math.pow(Vb / v, 5 / 3));
      const cd = branch(Vc, Vd, (v) => (nR * state.TF) / v);
      const da = branch(Vd, Va, (v) => Pd * Math.pow(Vd / v, 5 / 3));

      return {
        branches: [ab, bc, cd, da],
        verts: [
          { lbl: 'A', V: Va, P: Pa },
          { lbl: 'B', V: Vb, P: Pb },
          { lbl: 'C', V: Vc, P: Pc },
          { lbl: 'D', V: Vd, P: Pd },
        ],
        minV: Va * 0.82,
        maxV: Vc * 1.12,
        maxP: Pa * 1.12,
      };
    }

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (mx >= hotBox.x && mx <= hotBox.x + hotBox.w && my >= hotBox.y && my <= hotBox.y + hotBox.h) {
        state.dragging = 'TQ';
        updateReservoirDrag(mx);
      } else if (mx >= coldBox.x && mx <= coldBox.x + coldBox.w && my >= coldBox.y && my <= coldBox.y + coldBox.h) {
        state.dragging = 'TF';
        updateReservoirDrag(mx);
      } else if (mx >= pvBox.x && mx <= pvBox.x + pvBox.w && my >= pvBox.y && my <= pvBox.y + pvBox.h) {
        // Click inside P×V jumps to next Carnot stage for classroom walkthrough!
        state.cycleU = (Math.floor(state.cycleU) + 1) % 4;
      }
    };

    const updateReservoirDrag = (mx) => {
      const frac = Math.max(0, Math.min(1, (mx - hotBox.x) / hotBox.w));
      if (state.dragging === 'TQ') {
        state.TQ = Math.max(state.TF + 50, Math.round((400 + frac * 800) / 10) * 10);
        tqSlider.setDisplayValue(state.TQ);
      } else if (state.dragging === 'TF') {
        state.TF = Math.min(state.TQ - 50, Math.round((150 + frac * 400) / 10) * 10);
        tfSlider.setDisplayValue(state.TF);
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      updateReservoirDrag((e.clientX - rect.left) * (canvas.width / rect.width));
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      const etaCarnot = 1 - state.TF / state.TQ;
      const etaReal = etaCarnot * (state.carnotFrac / 100);

      if (state.playing) {
        const speed = 0.55 + etaReal * 0.75;
        state.cycleU = (state.cycleU + dt * speed) % 4;
        state.wheelAngle += dt * (state.mode === 'engine' ? 2.5 + etaReal * 5.5 : -3.5);
        state.flowPhase = (state.flowPhase + dt * (0.7 + etaReal * 0.6)) % 1;
      }

      const stageIdx = Math.floor(state.cycleU) % 4;
      if (state.mode === 'engine') {
        const QQ = state.qInput;
        const W = QQ * etaReal;
        const QF = QQ - W;
        setTelemetry(telemetryEl, [
          ['T_Q / T_F', `${state.TQ}K / ${state.TF}K`],
          ['η Carnot / Real', `${(etaCarnot * 100).toFixed(1)}% / ${(etaReal * 100).toFixed(1)}%`],
          ['Q_Q / Q_F', `${QQ.toFixed(0)}J / ${QF.toFixed(0)}J`],
          ['Trabalho τ', `${W.toFixed(0)} J`],
          ['Etapa', STAGE_NAMES_ENGINE[stageIdx].split(':')[0]],
        ]);
      } else {
        const copMax = state.TF / (state.TQ - state.TF);
        const copReal = copMax * (state.carnotFrac / 100);
        const W = 250; // electrical compressor input
        const QF = W * copReal;
        const QQ = QF + W;
        setTelemetry(telemetryEl, [
          ['T_F / T_Q', `${state.TF}K / ${state.TQ}K`],
          ['COP Máx / Real', `${copMax.toFixed(2)} / ${copReal.toFixed(2)}`],
          ['Q_F retirado', `${QF.toFixed(0)} J`],
          ['Trabalho τ', `${W} J`],
          ['Q_Q rejeitado', `${QQ.toFixed(0)} J`],
        ]);
      }
    }

    function drawSankeyMachine() {
      const isEng = state.mode === 'engine';
      const etaReal = (1 - state.TF / state.TQ) * (state.carnotFrac / 100);

      // Hot Reservoir Box (draggable!)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(hotBox.x, hotBox.y, hotBox.w, hotBox.h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fecaca';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🔥 Fonte Quente: T_Q = ${state.TQ} K`, hotBox.x + hotBox.w / 2, hotBox.y + 28);
      ctx.fillStyle = '#fca5a5';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('← Arraste p/ variar T_Q →', hotBox.x + hotBox.w / 2, hotBox.y + 49);

      // Cold Reservoir Box (draggable!)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(coldBox.x, coldBox.y, coldBox.w, coldBox.h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.fillText(`❄️ Fonte Fria: T_F = ${state.TF} K`, coldBox.x + coldBox.w / 2, coldBox.y + 28);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('← Arraste p/ variar T_F →', coldBox.x + coldBox.w / 2, coldBox.y + 49);

      // Proportional Sankey Arrows connecting Hot -> Wheel -> Cold + Work side arrow
      const cx = hotBox.x + hotBox.w / 2 - 22;
      const cy = 246;
      const copReal = (state.TF / (state.TQ - state.TF)) * (state.carnotFrac / 100);
      const qHotW = 11;
      const wWidth = isEng ? Math.max(3, 11 * etaReal) : Math.max(3, 11 * (1 / (1 + copReal)));
      const qColdW = isEng ? Math.max(3, 11 * (1 - etaReal)) : Math.max(3, 11 * (copReal / (1 + copReal)));

      const drawFlowDots = (x1, y1, x2, y2, col, count = 3) => {
        ctx.fillStyle = col;
        for (let i = 0; i < count; i++) {
          const f = (state.flowPhase + i / count) % 1;
          const px = x1 + (x2 - x1) * f;
          const py = y1 + (y2 - y1) * f;
          ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
        }
      };

      if (isEng) {
        drawArrow(ctx, cx, hotBox.y + hotBox.h + 6, cx, cy - 52, '#ef4444', qHotW);
        drawArrow(ctx, cx, cy + 52, cx, coldBox.y - 6, '#38bdf8', qColdW);
        drawArrow(ctx, cx + 52, cy, cx + 132, cy, '#34d399', wWidth);
        drawFlowDots(cx, hotBox.y + hotBox.h + 10, cx, cy - 54, '#fef2f2', 3);
        drawFlowDots(cx, cy + 54, cx, coldBox.y - 10, '#e0f2fe', 3);
        drawFlowDots(cx + 54, cy, cx + 128, cy, '#d1fae5', 3);
      } else {
        drawArrow(ctx, cx, cy - 52, cx, hotBox.y + hotBox.h + 6, '#ef4444', qHotW);
        drawArrow(ctx, cx, coldBox.y - 6, cx, cy + 52, '#38bdf8', qColdW);
        drawArrow(ctx, cx + 132, cy, cx + 52, cy, '#fbbf24', wWidth);
        drawFlowDots(cx, cy - 54, cx, hotBox.y + hotBox.h + 10, '#fef2f2', 3);
        drawFlowDots(cx, coldBox.y - 10, cx, cy + 54, '#e0f2fe', 3);
        drawFlowDots(cx + 128, cy, cx + 54, cy, '#fef3c7', 3);
      }

      // Labels on arrows
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fca5a5'; ctx.fillText('Q_Q', cx + 14, 154);
      ctx.fillStyle = '#7dd3fc'; ctx.fillText('Q_F', cx + 14, 344);
      ctx.fillStyle = isEng ? '#34d399' : '#fbbf24';
      ctx.fillText(isEng ? 'τ (útil)' : 'τ (motor)', cx + 68, cy - 14);

      // Spinning Flywheel / Engine Core
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#121930';
      ctx.strokeStyle = isEng ? '#34d399' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.rotate(state.wheelAngle);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 38, Math.sin(a) * 38); ctx.stroke();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function drawCarnotPV() {
      const pb = pvBox;
      const isEng = state.mode === 'engine';
      const carnot = computeCarnotBranches();

      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(pb.x, pb.y, pb.w, pb.h, 10); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(isEng ? 'Ciclo de Carnot P × V (Clique p/ avançar etapa)' : 'Ciclo Invertido (Refrigerador de Carnot)', pb.x + 14, pb.y + 24);

      const axX = pb.x + 44, axY = pb.y + pb.h - 46;
      const plotW = pb.w - 64, plotH = pb.h - 96;
      const logMin = Math.log10(carnot.minV);
      const logSpan = Math.max(0.1, Math.log10(carnot.maxV) - logMin);
      const mapX = (v) => state.logVolume
        ? axX + ((Math.log10(Math.max(carnot.minV, v)) - logMin) / logSpan) * plotW
        : axX + (v / carnot.maxV) * plotW;
      const mapY = (p) => axY - (p / carnot.maxP) * plotH;

      // Axes
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(axX, pb.y + 42); ctx.lineTo(axX, axY); ctx.lineTo(axX + plotW, axY); ctx.stroke();

      // Shaded Enclosed Area = Net Cycle Work τ!
      ctx.fillStyle = isEng ? 'rgba(52, 211, 153, 0.16)' : 'rgba(251, 191, 36, 0.15)';
      ctx.beginPath();
      carnot.branches.forEach((pts, bIdx) => {
        pts.forEach((pt, i) => {
          const x = mapX(pt.V), y = mapY(pt.P);
          if (bIdx === 0 && i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
      });
      ctx.closePath();
      ctx.fill();

      // Axis labels (P, V) and work area label centered on mapped 4 vertices
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left'; ctx.fillText('P (atm)', axX + 6, pb.y + 52);
      ctx.textAlign = 'right'; ctx.fillText(state.logVolume ? 'log V (L)' : 'V (L)', axX + plotW, axY + 18);
      const avgX = carnot.verts.reduce((acc, v) => acc + mapX(v.V), 0) / 4;
      const avgY = carnot.verts.reduce((acc, v) => acc + mapY(v.P), 0) / 4;
      ctx.fillStyle = isEng ? '#34d399' : '#fbbf24';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('τ = área', avgX, avgY);

      // Draw all 4 Carnot Branches with distinct colors!
      const bColors = ['#ef4444', '#fbbf24', '#38bdf8', '#a855f7'];
      const activeStage = Math.floor(state.cycleU) % 4;
      const activeBranchIdx = isEng ? activeStage : [3, 2, 1, 0][activeStage];

      carnot.branches.forEach((pts, idx) => {
        ctx.strokeStyle = bColors[idx];
        ctx.lineWidth = idx === activeBranchIdx ? 4.2 : 2.2;
        ctx.beginPath();
        pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(mapX(pt.V), mapY(pt.P)) : ctx.lineTo(mapX(pt.V), mapY(pt.P))));
        ctx.stroke();
      });

      // Vertices A, B, C, D
      for (const v of carnot.verts) {
        const vx = mapX(v.V), vy = mapY(v.P);
        ctx.fillStyle = '#e8eefc';
        ctx.beginPath(); ctx.arc(vx, vy, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(v.lbl, vx + (v.lbl === 'A' || v.lbl === 'D' ? -12 : 12), vy - 6);
      }

      // Moving Glowing Point tracing the cycle!
      const subFrac = state.cycleU - Math.floor(state.cycleU);
      const ptsActive = carnot.branches[activeBranchIdx];
      const idxFloat = (isEng ? subFrac : 1 - subFrac) * (ptsActive.length - 1);
      const ptNow = ptsActive[Math.round(idxFloat)];
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = bColors[activeBranchIdx];
      ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(mapX(ptNow.V), mapY(ptNow.P), 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // Active stage subtitle inside bottom of PV box
      const stageTxt = isEng ? STAGE_NAMES_ENGINE[activeStage] : STAGE_NAMES_FRIDGE[activeStage];
      ctx.fillStyle = bColors[activeBranchIdx];
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(stageTxt, pb.x + pb.w / 2, pb.y + pb.h - 14);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      drawSankeyMachine();
      drawCarnotPV();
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
