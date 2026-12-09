import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const opticalInstrumentsSim = {
  id: 'optical-instruments',
  year: 2,
  yearLabel: '2º Ano • Óptica Geométrica',
  cap: 'Cap. 15 — Instrumentos Ópticos de Aumento',
  title: 'Instrumentos Ópticos: Microscópio e Luneta',
  desc: 'Ajuste o foco da objetiva e da ocular ou arraste o objeto para ver a formação da imagem intermediária real e da imagem final virtual ampliada.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'microscope', // 'microscope' | 'telescope' | 'loupe'
      fObj: 65,
      fOc: 90,
      tubeLen: 300,
      objDist: 95,
      objH: 26,
      dragging: false,
    };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Padrão';
    btnReset.onclick = () => {
      if (state.mode === 'microscope') { state.fObj = 65; state.fOc = 90; state.tubeLen = 300; state.objDist = 95; }
      else if (state.mode === 'telescope') { state.fObj = 220; state.fOc = 60; state.tubeLen = 280; }
      else { state.fOc = 130; state.objDist = 75; }
    };
    actionsEl.append(btnReset);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Instrumento',
      value: state.mode,
      columns: 2,
      options: [
        { value: 'microscope', label: 'Microscópio' },
        { value: 'telescope', label: 'Luneta (Kepler)' },
        { value: 'newton', label: 'Refletor (Newton)' },
        { value: 'loupe', label: 'Lupa' },
      ],
      onChange: (v) => {
        state.mode = v;
        btnReset.click();
        buildControls();
      },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'microscope') {
        addSlider(dynWrap, { label: 'Foco Objetiva (f₁)', min: 35, max: 110, step: 5, value: state.fObj, format: (v) => `${(v / 10).toFixed(1)} cm`, onChange: (v) => { state.fObj = v; } });
        addSlider(dynWrap, { label: 'Foco Ocular (f₂)', min: 50, max: 140, step: 5, value: state.fOc, format: (v) => `${(v / 10).toFixed(1)} cm`, onChange: (v) => { state.fOc = v; } });
        addSlider(dynWrap, { label: 'Distância Objeto (p₁)', min: 45, max: 180, step: 2, value: state.objDist, format: (v) => `${(v / 10).toFixed(1)} cm`, onChange: (v) => { state.objDist = v; } });
        addSlider(dynWrap, { label: 'Comprimento do Tubo (L)', min: 220, max: 400, step: 10, value: state.tubeLen, format: (v) => `${(v / 10).toFixed(0)} cm`, onChange: (v) => { state.tubeLen = v; } });
        addFormulaBox(dynWrap, [
          'Objetiva (1/f₁ = 1/p₁ + 1/p₁\'): imagem real, invertida e maior',
          'Ocular atua como lupa sobre a imagem intermediária',
          'Aumento total: G = A_obj · A_oc',
        ]);
      } else if (state.mode === 'telescope' || state.mode === 'newton') {
        addSlider(dynWrap, { label: state.mode === 'newton' ? 'Foco Espelho Primário (f₁)' : 'Foco Objetiva (f₁)', min: 140, max: 300, step: 10, value: state.fObj, format: (v) => `${(v / 10).toFixed(0)} cm`, onChange: (v) => { state.fObj = v; state.tubeLen = state.fObj + state.fOc; } });
        addSlider(dynWrap, { label: 'Foco Ocular (f₂)', min: 30, max: 120, step: 5, value: state.fOc, format: (v) => `${(v / 10).toFixed(1)} cm`, onChange: (v) => { state.fOc = v; state.tubeLen = state.fObj + state.fOc; } });
        addFormulaBox(dynWrap, [
          state.mode === 'newton' ? 'Telescópio Newtoniano: espelho côncavo + espelho plano 45°' : 'Luneta Astronômica (objeto no infinito): L = f₁ + f₂',
          'Aumento angular: G = −f₁ / f₂ (sem aberração cromática no refletor!)',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Foco da Lupa (f)', min: 70, max: 200, step: 5, value: state.fOc, format: (v) => `${(v / 10).toFixed(1)} cm`, onChange: (v) => { state.fOc = v; } });
        addSlider(dynWrap, { label: 'Distância Objeto (p)', min: 25, max: 185, step: 2, value: state.objDist, format: (v) => `${(v / 10).toFixed(1)} cm`, onChange: (v) => { state.objDist = v; } });
        addFormulaBox(dynWrap, [
          'Lupa (lente convergente com p < f):',
          'Imagem virtual, direita e maior: A = f / (f − p)',
        ]);
      }
    }
    buildControls();

    const axisY = H * 0.56;
    const lens1X = W * 0.34;

    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      function drawEyepieceInset(mag) {
      const ix = W - 82, iy = 80, ir = 46;
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ix, iy, ir, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.clip();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ix - ir, iy); ctx.lineTo(ix + ir, iy); ctx.moveTo(ix, iy - ir); ctx.lineTo(ix, iy + ir); ctx.stroke();
      const clampedMag = Math.max(-5, Math.min(5, mag));
      const h = Math.max(-36, Math.min(36, clampedMag * 8));
      drawArrow(ctx, ix, iy + h * 0.5, ix, iy - h * 0.5, '#34d399', 3);
      ctx.restore();
      ctx.fillStyle = '#cbd5e1'; ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`Ocular (${Math.abs(mag).toFixed(1)}×)`, ix, iy + ir + 14);
    }

    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };
    const onDown = (e) => {
      if (state.mode === 'telescope') return;
      const p = getPointer(e);
      const refX = state.mode === 'microscope' ? lens1X : W * 0.52;
      const ox = refX - state.objDist;
      if (Math.hypot(p.x - ox, p.y - (axisY - state.objH)) < 26) state.dragging = true;
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const p = getPointer(e);
      const refX = state.mode === 'microscope' ? lens1X : W * 0.52;
      state.objDist = Math.max(30, Math.min(200, Math.round(refX - p.x)));
    };
    const onUp = () => { state.dragging = false; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    function drawLens(x, h, label, color) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x, axisY, 10, h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, axisY - h - 12);
      ctx.restore();
    }

    function drawFocusDot(x, lbl) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(x, axisY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, x, axisY + 16);
    }

    function drawEyepieceInset(mag) {
      const ix = W - 82, iy = 80, ir = 46;
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ix, iy, ir, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.clip();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ix - ir, iy); ctx.lineTo(ix + ir, iy); ctx.moveTo(ix, iy - ir); ctx.lineTo(ix, iy + ir); ctx.stroke();
      const clampedMag = Math.max(-5, Math.min(5, mag));
      const h = Math.max(-36, Math.min(36, clampedMag * 8));
      drawArrow(ctx, ix, iy + h * 0.5, ix, iy - h * 0.5, '#34d399', 3);
      ctx.restore();
      ctx.fillStyle = '#cbd5e1'; ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`Ocular (${Math.abs(mag).toFixed(1)}×)`, ix, iy + ir + 14);
    }

    return {
      update() {},
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        // Compact color legend top-left
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 10px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('● Objeto (verde)   ● Imagem Real (âmbar)   ● Virtual (rosa)', 18, 24);

        // Optical axis
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(20, axisY); ctx.lineTo(W - 20, axisY);
        ctx.stroke();
        ctx.setLineDash([]);

        if (state.mode === 'microscope') {
          const lens2X = lens1X + state.tubeLen;
          drawLens(lens1X, 115, 'Objetiva (L₁)', '#38bdf8');
          drawLens(lens2X, 145, 'Ocular (L₂)', '#a855f7');
          drawFocusDot(lens1X - state.fObj, 'F₁');
          drawFocusDot(lens1X + state.fObj, 'F₁\'');
          drawFocusDot(lens2X - state.fOc, 'F₂');

          const objX = lens1X - state.objDist;
          drawArrow(ctx, objX, axisY, objX, axisY - state.objH, '#34d399', 3.2);
          drawHandle(ctx, objX, axisY - state.objH, state.dragging, '#34d399', 5.5);

          // Image 1 by objective
          const p1 = state.objDist;
          const p1p = Math.abs(p1 - state.fObj) > 2 ? (p1 * state.fObj) / (p1 - state.fObj) : 9999;
          const m1 = -p1p / p1;
          const h1 = state.objH * m1;
          const img1X = lens1X + p1p;

          // Rays through L1
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(objX, axisY - state.objH);
          ctx.lineTo(lens1X, axisY - state.objH);
          ctx.lineTo(Math.min(lens2X, img1X), axisY - h1);
          ctx.moveTo(objX, axisY - state.objH);
          ctx.lineTo(lens1X, axisY);
          ctx.lineTo(Math.min(lens2X, img1X), axisY - h1);
          ctx.stroke();

          if (p1 > state.fObj && img1X < lens2X - 8) {
            drawArrow(ctx, img1X, axisY, img1X, axisY - h1, '#f59e0b', 2.8);
            const p2 = lens2X - img1X;
            const p2p = Math.abs(p2 - state.fOc) > 2 ? (p2 * state.fOc) / (p2 - state.fOc) : -9999;
            const m2 = -p2p / p2;
            const h2 = Math.max(-190, Math.min(190, h1 * m2));
            const img2X = Math.max(45, Math.min(W - 45, lens2X + p2p));

            // Virtual image 2
            ctx.save();
            ctx.setLineDash([5, 4]);
            drawArrow(ctx, img2X, axisY, img2X, axisY - h2, '#f43f5e', 3.2);
            ctx.restore();

            // Rays leaving ocular to eye
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.75)';
            ctx.beginPath();
            ctx.moveTo(img1X, axisY - h1);
            ctx.lineTo(lens2X, axisY - h1);
            ctx.lineTo(W - 35, axisY - h1 + ((axisY - h1) - (axisY - h2)) * ((W - 35 - lens2X) / Math.max(20, lens2X - img2X)));
            ctx.stroke();

            const totalG = m1 * m2;
            drawEyepieceInset(totalG);
            setTelemetry(telemetryEl, [
              ['Aumento Obj (A₁)', `${m1.toFixed(2)}×`],
              ['Aumento Ocular (A₂)', `${m2.toFixed(2)}×`],
              ['Aumento Total (G)', `${Math.abs(totalG).toFixed(1)}× (${totalG < 0 ? 'invertida' : 'direita'})`],
              ['Pos. Imagem 1', `${(p1p / 10).toFixed(1)} cm`],
            ]);
          } else {
            setTelemetry(telemetryEl, [
              ['Aviso', 'Aproxime/afaste o objeto para formar imagem entre L₁ e F₂!'],
              ['p₁ / f₁', `${(p1 / 10).toFixed(1)} / ${(state.fObj / 10).toFixed(1)} cm`],
            ]);
          }
        } else if (state.mode === 'telescope') {
          const l1X = W * 0.28;
          const l2X = l1X + state.fObj + state.fOc;
          drawLens(l1X, 145, 'Objetiva (f₁)', '#38bdf8');
          drawLens(l2X, 95, 'Ocular (f₂)', '#a855f7');
          drawFocusDot(l1X + state.fObj, 'F₁\' = F₂');

          const alpha = 0.14; // incoming angle from distant star
          const fX = l1X + state.fObj;
          const focusY = axisY + Math.tan(alpha) * state.fObj;
          const beta = Math.atan2(focusY - axisY, state.fOc);

          // Parallel rays from infinity
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 1.9;
          [-80, 0, 80].forEach((offset) => {
            const yHit = axisY + offset;
            ctx.beginPath();
            ctx.moveTo(20, yHit - Math.tan(alpha) * (l1X - 20));
            ctx.lineTo(l1X, yHit);
            ctx.lineTo(fX, focusY);
            const yHit2 = focusY + ((focusY - yHit) / state.fObj) * state.fOc;
            ctx.lineTo(l2X, yHit2);
            ctx.lineTo(W - 25, yHit2 - Math.tan(beta) * (W - 25 - l2X));
            ctx.stroke();
          });

          drawArrow(ctx, fX, axisY, fX, focusY, '#f59e0b', 2.8);
          const G = state.fObj / state.fOc;
          drawEyepieceInset(-G);
          setTelemetry(telemetryEl, [
            ['Foco Objetiva f₁', `${(state.fObj / 10).toFixed(0)} cm`],
            ['Foco Ocular f₂', `${(state.fOc / 10).toFixed(1)} cm`],
            ['Comprimento L = f₁+f₂', `${((state.fObj + state.fOc) / 10).toFixed(1)} cm`],
            ['Aumento Angular |G|', `${G.toFixed(2)}× (invertida)`],
          ]);
        } else if (state.mode === 'newton') {
          // Newtonian Reflector Telescope
          const mirX = W * 0.72, secX = mirX - state.fObj * 0.72;
          const tubeTop = axisY - 120, tubeBot = axisY + 120;
          // Tube walls
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(140, tubeTop); ctx.lineTo(mirX + 18, tubeTop);
          ctx.moveTo(140, tubeBot); ctx.lineTo(mirX + 18, tubeBot);
          ctx.stroke();

          // Primary concave parabolic mirror
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(mirX - 240, axisY, 240, -0.48, 0.48);
          ctx.stroke();

          // 45-deg flat secondary mirror
          ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(secX - 22, axisY - 22);
          ctx.lineTo(secX + 22, axisY + 22);
          ctx.stroke();

          // Eyepiece on top of tube above secondary
          const eyeY = tubeTop - 22;
          ctx.fillStyle = 'rgba(168, 85, 247, 0.25)'; ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(secX, eyeY, 34, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

          // Parallel starlight rays -> primary -> secondary -> eyepiece
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)'; ctx.lineWidth = 2;
          [-85, -45, 45, 85].forEach((off) => {
            const hitY = axisY + off;
            ctx.beginPath();
            ctx.moveTo(40, hitY);
            ctx.lineTo(mirX - 4, hitY);
            ctx.lineTo(secX + off * 0.16, axisY + off * 0.16);
            ctx.lineTo(secX, eyeY - 26);
            ctx.stroke();
          });

          const G = state.fObj / state.fOc;
          drawEyepieceInset(-G);
          setTelemetry(telemetryEl, [
            ['Espelho Primário f₁', `${(state.fObj / 10).toFixed(0)} cm (Côncavo)`],
            ['Ocular Lateral f₂', `${(state.fOc / 10).toFixed(1)} cm`],
            ['Aumento Angular |G|', `${G.toFixed(2)}×`],
            ['Vantagem', 'Sem aberração cromática ✓'],
          ]);
        } else {
          // Loupe
          const lx = W * 0.52;
          drawLens(lx, 155, 'Lupa (Convergente)', '#38bdf8');
          drawFocusDot(lx - state.fOc, 'F');
          drawFocusDot(lx + state.fOc, 'F\'');

          const objX = lx - state.objDist;
          drawArrow(ctx, objX, axisY, objX, axisY - 42, '#34d399', 3.2);
          drawHandle(ctx, objX, axisY - 42, state.dragging, '#34d399', 5.5);

          const p = state.objDist;
          const pp = Math.abs(p - state.fOc) > 2 ? (p * state.fOc) / (p - state.fOc) : -9999;
          const m = -pp / p;
          const imgX = Math.max(40, Math.min(W - 40, lx + pp));
          const imgH = Math.max(-180, Math.min(180, 42 * m));

          ctx.save();
          if (pp < 0) ctx.setLineDash([6, 4]);
          drawArrow(ctx, imgX, axisY, imgX, axisY - imgH, '#f43f5e', 3.4);
          ctx.restore();

          ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(objX, axisY - 42);
          ctx.lineTo(lx, axisY - 42);
          ctx.lineTo(lx + state.fOc, axisY);
          ctx.moveTo(objX, axisY - 42);
          ctx.lineTo(lx, axisY);
          ctx.lineTo(lx + 180, axisY + (42 / p) * 180);
          ctx.stroke();

          drawEyepieceInset(m);
          setTelemetry(telemetryEl, [
            ['Distância p', `${(p / 10).toFixed(1)} cm`],
            ['Foco f', `${(state.fOc / 10).toFixed(1)} cm`],
            ['Aumento A', `${m.toFixed(2)}×`],
            ['Natureza', pp < 0 ? 'Virtual, Direita e Maior (Lupa!)' : 'Real e Invertida (fora do foco)'],
          ]);
        }
      },
      destroy() {
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      },
    };
  },
};
