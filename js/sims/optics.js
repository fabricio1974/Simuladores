import { addSlider, addSelect, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const opticsSim = {
  id: 'optics',
  year: 2,
  yearLabel: '2º Ano • Óptica Geométrica',
  cap: 'Caps. 12 e 14 — Espelhos Esféricos e Lentes Delgadas',
  title: 'Lentes e Espelhos: Raios Notáveis Interativos',
  desc: 'Arraste a ponta do objeto (p e altura o) ou arraste o foco F diretamente no eixo óptico para ver os 3 raios notáveis, prolongamentos virtuais e a Equação de Gauss!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      type: 'lens-conv', // lens-conv, lens-div, mirror-conc, mirror-conv
      fMag: 105,
      pMag: 185,
      hObj: 75,
      showRays: true,
      showValues: true,
      showThirdRay: true,
      showGaussCard: true,
      dragging: null, // 'object-x' | 'object-h' | 'focus' | null
    };

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    const focusBtn = document.createElement('button');
    focusBtn.className = 'btn';
    focusBtn.textContent = '∞ Objeto no Foco (p = f)';
    focusBtn.onclick = () => {
      if (state.type === 'lens-div') {
        state.type = 'lens-conv';
        typeSel.value = 'lens-conv';
      } else if (state.type === 'mirror-conv') {
        state.type = 'mirror-conc';
        typeSel.value = 'mirror-conc';
      }
      state.pMag = state.fMag;
      pSlider.setDisplayValue(state.pMag);
    };

    const retroBtn = document.createElement('button');
    retroBtn.className = 'btn';
    retroBtn.textContent = '🚗 Retrovisor (Convexo)';
    retroBtn.onclick = () => {
      state.type = 'mirror-conv';
      typeSel.value = 'mirror-conv';
    };

    actionsEl.append(focusBtn, retroBtn);

    const typeSel = addSelect(controlsEl, {
      label: 'Elemento Óptico',
      value: state.type,
      options: [
        { value: 'lens-conv', label: 'Lente Convergente (Biconvexa)' },
        { value: 'lens-div', label: 'Lente Divergente (Bicôncava)' },
        { value: 'mirror-conc', label: 'Espelho Côncavo' },
        { value: 'mirror-conv', label: 'Espelho Convexo' },
      ],
      onChange: (v) => { state.type = v; },
    });

    addButtonGroup(controlsEl, {
      label: 'Casos Clássicos (Posição p)',
      columns: 2,
      value: 'between',
      options: [
        { value: 'far', label: 'p > 2f (Menor)' },
        { value: 'at2f', label: 'p = 2f (Igual)' },
        { value: 'between', label: 'f < p < 2f (Maior)' },
        { value: 'lupa', label: 'p < f (Lupa/Virt.)' },
      ],
      onChange: (k) => {
        const map = {
          far: Math.min(350, Math.round(state.fMag * 2.6)),
          at2f: Math.min(350, Math.round(state.fMag * 2.0)),
          between: Math.round(state.fMag * 1.45),
          lupa: Math.max(35, Math.round(state.fMag * 0.62)),
        };
        state.pMag = map[k];
        pSlider.setDisplayValue(state.pMag);
      },
    });

    const fSlider = addSlider(controlsEl, {
      label: 'Distância focal |f|',
      min: 50, max: 180, step: 5, value: state.fMag, unit: ' cm',
      onChange: (v) => { state.fMag = v; },
    });

    const pSlider = addSlider(controlsEl, {
      label: 'Posição do objeto (p)',
      min: 35, max: 355, step: 5, value: state.pMag, unit: ' cm',
      onChange: (v) => { state.pMag = v; },
    });

    const hSlider = addSlider(controlsEl, {
      label: 'Altura do objeto (o)',
      min: -125, max: 125, step: 5, value: state.hObj, unit: ' cm',
      onChange: (v) => {
        state.hObj = Math.abs(v) < 20 ? (v >= 0 ? 20 : -20) : v;
        if (state.hObj !== v) hSlider.setDisplayValue(state.hObj);
      },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar linhas de projeção (raios)',
      checked: state.showRays,
      onChange: (v) => { state.showRays = v; },
    });
    addCheckbox(controlsEl, {
      label: 'Mostrar valores no desenho (o, i, p, p\')',
      checked: state.showValues,
      onChange: (v) => { state.showValues = v; },
    });
    addCheckbox(controlsEl, {
      label: 'Mostrar 3º raio notável (via foco)',
      checked: state.showThirdRay,
      onChange: (v) => { state.showThirdRay = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar cartão Equação de Gauss',
      checked: state.showGaussCard,
      onChange: (v) => { state.showGaussCard = v; },
    });

    addFormulaBox(controlsEl, [
      '1/f = 1/p + 1/p\'   |   A = i/o = −p\'/p',
      'C = 2F (centro de curvatura / antiprincipal)',
      'Arraste o objeto verde ou o ponto F no eixo!'
    ]);

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const objX = cx - state.pMag;
      const objTopY = cy - state.hObj;

      const minY = Math.min(cy, objTopY), maxY = Math.max(cy, objTopY);
      // Grabbing the shaft slides distance p ONLY (never accidentally changes height o!)
      // Grabbing the very tip adjusts height o
      if (Math.hypot(mx - objX, my - objTopY) < 16) {
        state.dragging = 'object-h';
        return;
      }
      if (Math.abs(mx - objX) < 22 && my >= minY - 12 && my <= maxY + 12) {
        state.dragging = 'object-x';
        return;
      }
      if (Math.hypot(mx - (cx - state.fMag), my - cy) < 22 || Math.hypot(mx - (cx + state.fMag), my - cy) < 22) {
        state.dragging = 'focus';
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.dragging === 'object-x') {
        state.pMag = Math.round(Math.max(35, Math.min(355, cx - mx)) / 5) * 5;
        pSlider.setDisplayValue(state.pMag);
      } else if (state.dragging === 'object-h') {
        let rawH = Math.round(Math.max(-125, Math.min(125, cy - my)) / 5) * 5;
        if (Math.abs(rawH) < 20) rawH = rawH >= 0 ? 20 : -20;
        state.hObj = rawH;
        hSlider.setDisplayValue(state.hObj);
      } else if (state.dragging === 'focus') {
        state.fMag = Math.round(Math.max(50, Math.min(180, Math.abs(mx - cx))) / 5) * 5;
        fSlider.setDisplayValue(state.fMag);
      }
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update() {
      const isConverging = state.type === 'lens-conv' || state.type === 'mirror-conc';
      const f = isConverging ? state.fMag : -state.fMag;
      const p = state.pMag;
      const denom = 1 / f - 1 / p;
      const pPrime = Math.abs(denom) < 1e-6 ? Infinity : 1 / denom;
      const A = pPrime === Infinity ? Infinity : -pPrime / p;

      let nature = 'Imprópria (raios paralelos → ∞)';
      if (Number.isFinite(pPrime)) {
        const rv = pPrime > 0 ? 'Real' : 'Virtual';
        const di = A > 0 ? 'Direita' : 'Invertida';
        const mm = Math.abs(A) > 1.03 ? 'Maior' : Math.abs(A) < 0.97 ? 'Menor' : 'Igual';
        nature = `${rv}, ${di}, ${mm}`;
      }

      const isLens = state.type.startsWith('lens');
      const items = [
        ['f', `${f > 0 ? '+' : ''}${f} cm`],
        ['p / p\'', `${p} / ${Number.isFinite(pPrime) ? pPrime.toFixed(1) : '∞'} cm`],
        ['A', Number.isFinite(A) ? `${A.toFixed(2)}×` : '∞'],
        ['Imagem', nature],
      ];
      if (isLens) {
        const Vdi = 100 / f; // Vergência em dioptrias (1/f em metros)
        items.splice(1, 0, ['Vergência V', `${Vdi > 0 ? '+' : ''}${Vdi.toFixed(2)} di`]);
      }
      setTelemetry(telemetryEl, items);
    }

    function drawOpticalElement() {
      const hHalf = 178;
      ctx.save();
      if (state.type === 'lens-conv') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - hHalf);
        ctx.quadraticCurveTo(cx + 28, cy, cx, cy + hHalf);
        ctx.quadraticCurveTo(cx - 28, cy, cx, cy - hHalf);
        ctx.fill();
        ctx.stroke();
      } else if (state.type === 'lens-div') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - hHalf);
        ctx.lineTo(cx + 18, cy - hHalf);
        ctx.quadraticCurveTo(cx + 4, cy, cx + 18, cy + hHalf);
        ctx.lineTo(cx - 18, cy + hHalf);
        ctx.quadraticCurveTo(cx - 4, cy, cx - 18, cy - hHalf);
        ctx.fill();
        ctx.stroke();
      } else {
        // Concave curves toward object (left); Convex bulges toward object (left)
        const curveX = state.type === 'mirror-conc' ? cx - 26 : cx + 26;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(curveX, cy - hHalf);
        ctx.quadraticCurveTo(cx + (state.type === 'mirror-conc' ? 24 : -24), cy, curveX, cy + hHalf);
        ctx.stroke();
        // Opaque hatching behind the mirror (on the right side!)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.4;
        for (let t = 0.05; t <= 0.95; t += 0.06) {
          const omt = 1 - t;
          const ctrlX = cx + (state.type === 'mirror-conc' ? 24 : -24);
          const x = omt * omt * curveX + 2 * omt * t * ctrlX + t * t * curveX;
          const y = cy - hHalf + t * (2 * hHalf);
          ctx.beginPath();
          ctx.moveTo(x + 2, y);
          ctx.lineTo(x + 12, y - 8);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);

      const isLens = state.type.startsWith('lens');
      const isConverging = state.type === 'lens-conv' || state.type === 'mirror-conc';
      const f = isConverging ? state.fMag : -state.fMag;
      const p = state.pMag;

      // Principal Axis
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, cy); ctx.lineTo(w, cy);
      ctx.stroke();

      drawOpticalElement();

      // Focal points F & Center of Curvature C = 2F (F/F' use touch-friendly drawHandle!)
      const drawMark = (x, label, col = '#fbbf24', isHandle = false) => {
        if (x < 12 || x > w - 12) return;
        if (isHandle) {
          drawHandle(ctx, x, cy, state.dragging === 'focus', col, 6);
        } else {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, cy, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = col;
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, cy + 20);
      };

      if (isLens) {
        drawMark(cx - state.fMag, 'F', '#fbbf24', true);
        drawMark(cx + state.fMag, "F'", '#fbbf24', true);
        drawMark(cx - 2 * state.fMag, '2F', '#94a3b8');
        drawMark(cx + 2 * state.fMag, "2F'", '#94a3b8');
      } else if (state.type === 'mirror-conc') {
        drawMark(cx - state.fMag, 'F', '#fbbf24', true);
        drawMark(cx - 2 * state.fMag, 'C (2F)', '#94a3b8');
      } else {
        drawMark(cx + state.fMag, 'F (virtual)', '#fbbf24', true);
        drawMark(cx + 2 * state.fMag, 'C (2F)', '#94a3b8');
      }

      // Draggable Object Arrow (classic triangular arrowhead + touch handle)
      const objX = cx - p;
      const objTopY = cy - state.hObj;
      drawArrow(ctx, objX, cy, objX, objTopY, '#34d399', 3.5);
      drawHandle(ctx, objX, objTopY, state.dragging === 'object', '#34d399', 6);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Objeto', objX, objTopY + (state.hObj >= 0 ? -16 : 22));

      // Image & 3 Principal Rays
      const denom = 1 / f - 1 / p;
      const pPrime = Math.abs(denom) < 1e-6 ? null : 1 / denom;

      if (pPrime !== null) {
        const A = -pPrime / p;
        const hImg = state.hObj * A;
        const imgX = isLens ? cx + pPrime : cx - pPrime;
        const imgTopY = cy - hImg;
        const isVirtual = pPrime < 0;

        const drawRealAndVirtualRay = (xStart, yStart, xHit, yHit, xOutDir, yOutDir, color) => {
          if (!state.showRays) return;
          // Incident real ray
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(xStart, yStart);
          ctx.lineTo(xHit, yHit);
          ctx.stroke();

          // Outgoing real ray (extended across active optical side)
          const len = Math.hypot(xOutDir, yOutDir) || 1;
          const ux = xOutDir / len, uy = yOutDir / len;
          ctx.beginPath();
          ctx.moveTo(xHit, yHit);
          ctx.lineTo(xHit + ux * 520, yHit + uy * 520);
          ctx.stroke();

          // Virtual dashed back-extension if image is virtual!
          if (isVirtual) {
            ctx.save();
            ctx.setLineDash([5, 5]);
            ctx.globalAlpha = 0.65;
            ctx.beginPath();
            ctx.moveTo(xHit, yHit);
            ctx.lineTo(imgX, imgTopY);
            ctx.stroke();
            ctx.restore();
          }
        };

        // Ray 1: Parallel to principal axis -> refracts/reflects through image-side focal point
        const f1X = isLens ? (isConverging ? cx + state.fMag : cx - state.fMag) : (isConverging ? cx - state.fMag : cx + state.fMag);
        const dir1X = isLens ? (isConverging ? f1X - cx : cx - f1X) : (isConverging ? f1X - cx : cx - f1X);
        const dir1Y = isLens ? (isConverging ? cy - objTopY : objTopY - cy) : (isConverging ? cy - objTopY : objTopY - cy);
        drawRealAndVirtualRay(objX, objTopY, cx, objTopY, dir1X, dir1Y, 'rgba(251, 191, 36, 0.88)');

        // Ray 2: Through optical center (lens) or vertex (mirror: symmetrical reflection)
        const dir2X = isLens ? (cx - objX) : (objX - cx);
        const dir2Y = cy - objTopY;
        if (state.showRays) {
          drawRealAndVirtualRay(objX, objTopY, cx, cy, dir2X, dir2Y, 'rgba(129, 140, 248, 0.88)');

          // Ray 3: Aimed at object-side focal point -> exits parallel to axis
          if (state.showThirdRay && Math.abs(p - state.fMag) > 8) {
            const fObjX = isLens ? (isConverging ? cx - state.fMag : cx + state.fMag) : (isConverging ? cx - state.fMag : cx + state.fMag);
            const slope = (cy - objTopY) / (fObjX - objX);
            const yHit3 = objTopY + slope * (cx - objX);
            if (Math.abs(yHit3 - cy) < 190) {
              drawRealAndVirtualRay(objX, objTopY, cx, yHit3, isLens ? 1 : -1, 0, 'rgba(52, 211, 153, 0.82)');
            }
          }
        }

        // Image Arrow (classic triangular arrowhead; dashed stem when virtual!)
        ctx.save();
        if (isVirtual) {
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = '#f87171';
          ctx.fillStyle = '#f87171';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(imgX, cy); ctx.lineTo(imgX, imgTopY);
          ctx.stroke();
          ctx.setLineDash([]);
          const dir = Math.sign(imgTopY - cy) || -1;
          ctx.beginPath();
          ctx.moveTo(imgX, imgTopY);
          ctx.lineTo(imgX - 6, imgTopY - dir * 10);
          ctx.lineTo(imgX + 6, imgTopY - dir * 10);
          ctx.closePath();
          ctx.fill();
        } else {
          drawArrow(ctx, imgX, cy, imgX, imgTopY, '#f87171', 3.5);
        }
        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isVirtual ? 'Imagem (Virtual)' : 'Imagem (Real)', imgX, imgTopY + (hImg >= 0 ? -14 : 18));
        if (state.showValues) {
          ctx.fillStyle = '#34d399';
          ctx.fillText(`o=${Math.abs(state.hObj)}cm  p=${p}cm`, objX, cy + (state.hObj >= 0 ? 22 : -18));
          ctx.fillStyle = '#f87171';
          ctx.fillText(`i=${Math.abs(hImg).toFixed(1)}cm  p'=${pPrime.toFixed(1)}cm`, imgX, cy + (hImg >= 0 ? 22 : -18));
        }
        ctx.restore();
      } else {
        // p === f -> Rays emerge parallel (Improper image at infinity!)
        const f1X = isLens ? cx + state.fMag : cx - state.fMag;
        const dx1 = f1X - cx, dy1 = cy - objTopY;
        const len1 = Math.hypot(dx1, dy1) || 1;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(objX, objTopY); ctx.lineTo(cx, objTopY);
        ctx.lineTo(cx + (dx1 / len1) * 520, objTopY + (dy1 / len1) * 520);
        ctx.stroke();

        const dx2 = isLens ? cx - objX : objX - cx;
        const dy2 = cy - objTopY;
        const len2 = Math.hypot(dx2, dy2) || 1;
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.88)';
        ctx.beginPath();
        ctx.moveTo(objX, objTopY); ctx.lineTo(cx, cy);
        ctx.lineTo(cx + (dx2 / len2) * 520, cy + (dy2 / len2) * 520);
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 12px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Objeto sobre o Foco (p = f): raios emergem paralelos → Imagem Imprópria (∞)', cx, 36);
      }

      // Live Solved Gauss Equation Card (toggleable!)
      if (state.showGaussCard) {
        ctx.save();
        ctx.fillStyle = 'rgba(18, 25, 48, 0.88)';
        ctx.strokeStyle = '#26335c';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(14, 14, 276, 62, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText('EQUAÇÃO DE GAUSS (AO VIVO)', 24, 30);
        ctx.fillStyle = '#e8eefc';
        ctx.font = '11px JetBrains Mono, monospace';
        if (pPrime !== null) {
          const A = -pPrime / p;
          ctx.fillText(`1/(${f}) = 1/(${p}) + 1/(${pPrime.toFixed(1)})`, 24, 48);
          ctx.fillStyle = '#34d399';
          ctx.fillText(`p' = ${pPrime.toFixed(1)} cm  |  A = −p'/p = ${A.toFixed(2)}×`, 24, 65);
        } else {
          ctx.fillText(`1/(${f}) = 1/(${p}) + 1/(∞)`, 24, 48);
          ctx.fillStyle = '#fbbf24';
          ctx.fillText("p' = ∞  (Imagem Imprópria)", 24, 65);
        }
        ctx.restore();
      }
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
