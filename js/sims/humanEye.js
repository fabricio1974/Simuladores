import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';

const CONDITIONS = {
  normal: {
    label: 'Emétrope (Normal)',
    baseErrorDi: 0,     // diopters error at infinity
    maxAccomDi: 4.5,    // healthy crystalline accommodation (up to 22 cm)
    axialOffset: 0,     // visual eyeball elongation px
    rxNote: 'Sem necessidade de óculos (0,00 di).',
  },
  myopia: {
    label: 'Miopia (Globo Alongado)',
    baseErrorDi: +2.5,  // eye has +2.5 di excess convergence -> focuses BEFORE retina!
    maxAccomDi: 4.5,
    axialOffset: +22,
    rxNote: 'Corrigida com Lente Divergente (−2,50 di).',
  },
  hyperopia: {
    label: 'Hipermetropia (Globo Curto)',
    baseErrorDi: -2.5,  // eye lacks convergence -> focuses BEHIND retina!
    maxAccomDi: 4.5,    // young eye still has accommodation, distinct from presbyopia!
    axialOffset: -18,
    rxNote: 'Corrigida com Lente Convergente (+2,50 di).',
  },
  presbyopia: {
    label: 'Presbiopia (Vista Cansada)',
    baseErrorDi: 0,     // sharp at distance, loses near accommodation!
    maxAccomDi: 1.0,    // stiff crystalline lens
    axialOffset: 0,
    rxNote: 'Lente Convergente (+3,00 di) para leitura a 25 cm!',
  },
};

export const humanEyeSim = {
  id: 'human-eye',
  year: 2,
  yearLabel: '2º Ano • Óptica da Visão',
  cap: 'Cap. 15 — O Olho Humano e Anomalias da Visão',
  title: 'Olho Humano: Miopia, Hipermetropia, Presbiopia e Óculos',
  desc: 'Arraste o objeto de perto (25 cm — Leitura) até longe (∞ — Quadro), troque a anomalia visual e ajuste o grau dos óculos (em dioptrias) para trazer o foco exatamente à Retina!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      condKey: 'myopia',
      objDistNorm: 0.92, // 0 = 25 cm (4.0 di demand), 1 = infinity (0.0 di demand)
      lensDi: 0.0,       // corrective spectacle lens power (-6.0 to +6.0 di)
      draggingObj: false,
    };

    const eyeLensX = 435;
    const eyeCy = 250;
    const glassesX = 368;
    const objMinX = 60, objMaxX = 285; // 60 = far (infinity), 285 = near (25 cm)

    // Compute exact vergence demand (diopters), eye accommodation, and retinal defocus error!
    function solveOptics() {
      const cond = CONDITIONS[state.condKey];
      const demandDi = (1 - state.objDistNorm) * 4.0; // 0 di at infinity, 4.0 di at 25 cm
      // Net vergence error before accommodation (positive = focuses BEFORE retina; negative = BEHIND)
      const rawError = cond.baseErrorDi + state.lensDi - demandDi;
      // Crystalline lens can ONLY add positive accommodation [0..maxAccomDi] to pull a behind-retina focus forward!
      let accom = 0;
      if (rawError < 0) {
        accom = Math.min(cond.maxAccomDi, -rawError);
      }
      const netDefocusDi = rawError + accom; // 0 = PERFECT focus on retina!
      const retinaX = eyeLensX + 148 + cond.axialOffset;
      // Map defocus in diopters to focal point X relative to retina
      const focusX = retinaX - netDefocusDi * 14.5;
      const sharpness = Math.max(0, Math.min(100, 100 - Math.abs(netDefocusDi) * 32));
      const idealDi = -(cond.baseErrorDi - Math.max(0, demandDi - cond.maxAccomDi));
      return { cond, demandDi, accom, netDefocusDi, retinaX, focusX, sharpness, idealDi };
    }

    const rxBtn = document.createElement('button');
    rxBtn.className = 'btn primary';
    rxBtn.textContent = '✨ Receitar Lente Ideal';
    rxBtn.onclick = () => {
      const { idealDi } = solveOptics();
      const snapped = Math.round(Math.max(-6, Math.min(6, idealDi)) * 4) / 4;
      state.lensDi = snapped;
      lensSlider.setDisplayValue(snapped);
    };

    const removeGlassesBtn = document.createElement('button');
    removeGlassesBtn.className = 'btn';
    removeGlassesBtn.textContent = 'Tirar Óculos (0 di)';
    removeGlassesBtn.onclick = () => {
      state.lensDi = 0;
      lensSlider.setDisplayValue(0);
    };

    actionsEl.append(rxBtn, removeGlassesBtn);

    addButtonGroup(controlsEl, {
      label: 'Condição Visual do Olho',
      columns: 2,
      value: state.condKey,
      options: [
        { value: 'normal', label: 'Normal (Emétrope)' },
        { value: 'myopia', label: 'Miopia (Longe)' },
        { value: 'hyperopia', label: 'Hipermetropia' },
        { value: 'presbyopia', label: 'Presbiopia (Perto)' },
      ],
      onChange: (k) => {
        state.condKey = k;
        if (k === 'presbyopia') {
          state.objDistNorm = 0.05; // Jump near (25cm) so presbyopia blur is immediately clear!
          distSlider.setDisplayValue(25);
        } else if (k === 'myopia') {
          state.objDistNorm = 0.95; // Jump far so myopia blur is immediately clear!
          distSlider.setDisplayValue(400);
        }
        state.lensDi = 0;
        lensSlider.setDisplayValue(0);
      },
    });

    const lensSlider = addSlider(controlsEl, {
      label: 'Grau dos Óculos (Vergência V)',
      min: -6.0, max: 6.0, step: 0.25, value: state.lensDi,
      format: (v) => `${v > 0 ? '+' : ''}${v.toFixed(2)} di`,
      onChange: (v) => { state.lensDi = v; },
    });

    const distSlider = addSlider(controlsEl, {
      label: 'Distância do Objeto',
      min: 25, max: 400, step: 5, value: 370,
      format: (v) => (v >= 380 ? 'Longe (∞)' : `${v} cm`),
      onChange: (v) => { state.objDistNorm = (v - 25) / 375; },
    });

    addFormulaBox(controlsEl, [
      'Miopia: foco ANTES da retina → Lente Divergente (−)',
      'Hipermetropia / Presbiopia: foco ATRÁS → Convergente (+)',
      'V = 1 / f  (em dioptrias = "grau" do óculos)'
    ]);

    const getObjX = () => objMaxX - state.objDistNorm * (objMaxX - objMinX);

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (mx >= 30 && mx <= 315 && Math.abs(my - eyeCy) < 120) {
        state.draggingObj = true;
        updateObjFromX(mx);
      }
    };

    const updateObjFromX = (mx) => {
      const clamped = Math.max(objMinX, Math.min(objMaxX, mx));
      state.objDistNorm = (objMaxX - clamped) / (objMaxX - objMinX);
      distSlider.setDisplayValue(Math.round(25 + state.objDistNorm * 375));
    };

    const onMove = (e) => {
      if (!state.draggingObj) return;
      const rect = canvas.getBoundingClientRect();
      updateObjFromX((e.clientX - rect.left) * (canvas.width / rect.width));
    };
    const onUp = () => { state.draggingObj = false; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update() {
      const s = solveOptics();
      const distCm = Math.round(25 + state.objDistNorm * 375);
      const focusDesc =
        Math.abs(s.netDefocusDi) < 0.2 ? '✅ NA RETINA (Nítido!)'
        : s.netDefocusDi > 0 ? '⚠️ ANTES da Retina'
        : '⚠️ ATRÁS da Retina';

      setTelemetry(telemetryEl, [
        ['Condição', s.cond.label.split(' ')[0]],
        ['Objeto', distCm >= 380 ? 'Longe (∞)' : `${distCm} cm`],
        ['Óculos', `${state.lensDi > 0 ? '+' : ''}${state.lensDi.toFixed(2)} di`],
        ['Posição do Foco', focusDesc],
        ['Nitidez', `${s.sharpness.toFixed(0)}%`],
      ]);
    }

    function drawGlassesLens() {
      if (Math.abs(state.lensDi) < 0.05) return;
      const isConv = state.lensDi > 0;
      const hHalf = 68;
      const curve = Math.min(18, Math.abs(state.lensDi) * 3.2);

      ctx.save();
      ctx.fillStyle = isConv ? 'rgba(52, 211, 153, 0.22)' : 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = isConv ? '#34d399' : '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (isConv) {
        ctx.moveTo(glassesX, eyeCy - hHalf);
        ctx.quadraticCurveTo(glassesX + curve, eyeCy, glassesX, eyeCy + hHalf);
        ctx.quadraticCurveTo(glassesX - curve, eyeCy, glassesX, eyeCy - hHalf);
      } else {
        ctx.moveTo(glassesX - 11, eyeCy - hHalf);
        ctx.lineTo(glassesX + 11, eyeCy - hHalf);
        ctx.quadraticCurveTo(glassesX + 11 - curve * 0.65, eyeCy, glassesX + 11, eyeCy + hHalf);
        ctx.lineTo(glassesX - 11, eyeCy + hHalf);
        ctx.quadraticCurveTo(glassesX - 11 + curve * 0.65, eyeCy, glassesX - 11, eyeCy - hHalf);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isConv ? '#34d399' : '#38bdf8';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isConv ? 'Convergente (+)' : 'Divergente (−)', glassesX, eyeCy - hHalf - 10);
      ctx.fillText(`${state.lensDi > 0 ? '+' : ''}${state.lensDi.toFixed(2)} di`, glassesX, eyeCy + hHalf + 18);
      ctx.restore();
    }

    function drawAnatomicalEye(s) {
      const rx = 80 + s.cond.axialOffset * 0.65;
      const ry = 82;
      const eyeCx = s.retinaX - rx;

      // Optic Nerve exiting the back of the eye
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(s.retinaX - 6, eyeCy + 14, 34, 22);

      // Eyeball Sclera + Vitreous Humor
      ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(eyeCx, eyeCy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Retina curved inner red-orange arc at the back
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(eyeCx, eyeCy, rx - 5, ry - 5, 0, -0.85, 0.85);
      ctx.stroke();

      // Cornea bulge at front
      ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(eyeLensX - 16, eyeCy, 44, Math.PI * 0.65, Math.PI * 1.35);
      ctx.fill();
      ctx.stroke();

      // Iris shutters (top & bottom)
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(eyeLensX - 16, eyeCy - 52, 8, 22);
      ctx.fillRect(eyeLensX - 16, eyeCy + 30, 8, 22);

      // Dynamic Crystalline Lens (thickens visually during near accommodation!)
      const lensThick = 11 + s.accom * 2.2;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.34)';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(eyeLensX, eyeCy, lensThick, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Complete anatomical labels with subtle leader lines (clear of Snellen card at x=648)
      ctx.save();
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      // Cristalino (top)
      ctx.beginPath(); ctx.moveTo(eyeLensX, eyeCy - 38); ctx.lineTo(eyeLensX, eyeCy - 88); ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('Cristalino', eyeLensX, eyeCy - 94);
      // Retina (top-right)
      ctx.beginPath(); ctx.moveTo(s.retinaX - 8, eyeCy - 30); ctx.lineTo(s.retinaX - 10, eyeCy - 88); ctx.stroke();
      ctx.fillStyle = '#fb923c';
      ctx.fillText('Retina', s.retinaX - 10, eyeCy - 94);
      // Córnea (bottom-left)
      ctx.beginPath(); ctx.moveTo(eyeLensX - 36, eyeCy + 34); ctx.lineTo(eyeLensX - 42, eyeCy + 90); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('Córnea', eyeLensX - 42, eyeCy + 104);
      // Nervo Óptico (bottom-right, below nerve exit)
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText('Nervo Óptico', Math.min(596, s.retinaX + 6), eyeCy + 54);
      ctx.restore();
    }

    function drawPatientVisionSnellen(s) {
      // Right Panel: Live Snellen Chart blurred proportional to retinal defocus!
      const sx = 648, sy = 74, sw = 172, sh = 352;
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = s.sharpness > 92 ? '#34d399' : '#f87171';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 12); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VISÃO DO PACIENTE', sx + sw / 2, sy + 22);

      const blurPx = Math.min(9.5, Math.abs(s.netDefocusDi) * 2.1);
      ctx.save();
      ctx.beginPath(); ctx.rect(sx + 6, sy + 32, sw - 12, sh - 76); ctx.clip();
      ctx.filter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.font = 'bold 62px JetBrains Mono, monospace'; ctx.fillText('E', sx + sw / 2, sy + 104);
      ctx.font = 'bold 38px JetBrains Mono, monospace'; ctx.fillText('F P', sx + sw / 2, sy + 162);
      ctx.font = 'bold 26px JetBrains Mono, monospace'; ctx.fillText('T O Z', sx + sw / 2, sy + 208);
      ctx.font = 'bold 18px JetBrains Mono, monospace'; ctx.fillText('L P E D', sx + sw / 2, sy + 248);
      ctx.font = 'bold 13px JetBrains Mono, monospace'; ctx.fillText('P E C F D', sx + sw / 2, sy + 282);
      ctx.restore();

      ctx.fillStyle = s.sharpness > 92 ? '#047857' : '#b91c1c';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s.sharpness > 92 ? '✅ VISÃO NÍTIDA' : `⚠️ BORRADA (${s.sharpness.toFixed(0)}%)`, sx + sw / 2, sy + sh - 16);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      const s = solveOptics();
      const ox = getObjX();

      // Optical axis
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(20, eyeCy); ctx.lineTo(630, eyeCy); ctx.stroke();
      ctx.setLineDash([]);

      drawAnatomicalEye(s);
      drawGlassesLens();

      // Draggable Luminous Object Point (Left) with touch-friendly drawHandle
      drawHandle(ctx, ox, eyeCy, state.draggingObj, '#fbbf24', 9.5);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.objDistNorm > 0.92 ? 'Objeto (∞)' : 'Objeto', ox, eyeCy - 20);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText('↔ Arraste', ox, eyeCy + 28);

      // Trace 3 Luminous Rays: Object -> Glasses (if present) -> Crystalline Lens -> Focus Point!
      const rayOffsets = [-24, 0, +24];
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 2;
      for (const dy of rayOffsets) {
        // Angle slightly pre-bent by eyeglasses before reaching crystalline lens
        const yAtGlass = state.objDistNorm > 0.92 ? eyeCy + dy : eyeCy + dy * 0.84;
        const yAtLens = eyeCy + dy - state.lensDi * (dy * 0.045);

        ctx.beginPath();
        if (state.objDistNorm > 0.92) {
          // Parallel rays from infinity
          ctx.moveTo(ox, yAtGlass);
          ctx.lineTo(glassesX, yAtGlass);
        } else {
          ctx.moveTo(ox, eyeCy);
          ctx.lineTo(glassesX, yAtGlass);
        }
        ctx.lineTo(eyeLensX, yAtLens);
        if (s.focusX > s.retinaX + 2) {
          // Real segment stops at retina; dashed virtual convergence behind retina!
          const fracRet = (s.retinaX - eyeLensX) / Math.max(10, s.focusX - eyeLensX);
          const yAtRet = yAtLens + (eyeCy - yAtLens) * fracRet;
          ctx.lineTo(s.retinaX, yAtRet);
          ctx.stroke();
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.moveTo(s.retinaX, yAtRet);
          ctx.lineTo(s.focusX, eyeCy);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.lineTo(s.focusX, eyeCy);
          if (s.focusX < s.retinaX - 2) {
            const dx = s.focusX - eyeLensX, ddy = eyeCy - yAtLens;
            const tEnd = (s.retinaX - eyeLensX) / Math.max(10, dx);
            ctx.lineTo(s.retinaX, yAtLens + ddy * tEnd);
          }
          ctx.stroke();
        }
      }

      // Highlight actual Focal Point dot
      const sharp = Math.abs(s.focusX - s.retinaX) < 4;
      ctx.fillStyle = sharp ? '#34d399' : '#f87171';
      ctx.beginPath(); ctx.arc(s.focusX, eyeCy, 5.5, 0, Math.PI * 2); ctx.fill();

      drawPatientVisionSnellen(s);

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${s.cond.label} — ${s.cond.rxNote}`, 22, 34);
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
