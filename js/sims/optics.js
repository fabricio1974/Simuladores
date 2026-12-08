import { addSlider, addSelect, addCheckbox, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const opticsSim = {
  id: 'optics',
  year: 2,
  yearLabel: '2º Ano • Óptica Geométrica',
  cap: 'Caps. 12 e 14 — Espelhos Esféricos e Lentes Delgadas',
  title: 'Lentes e Espelhos: Raios Notáveis Interativos',
  desc: 'Arraste a ponta do objeto (p e altura o) ou arraste o foco F diretamente no eixo óptico para ver os 3 raios notáveis, prolongamentos virtuais e a Equação de Gauss!',

  init({ canvas, ctx, controlsEl, telemetryEl }) {
    const state = {
      type: 'lens-conv', // lens-conv, lens-div, mirror-conc, mirror-conv
      fMag: 105,
      pMag: 185,
      hObj: 75,
      showThirdRay: true,
      dragging: null, // 'object' | 'focus' | null
    };

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    addSelect(controlsEl, {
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
      min: 25, max: 135, step: 5, value: state.hObj, unit: ' cm',
      onChange: (v) => { state.hObj = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar 3º raio notável (via foco)',
      checked: state.showThirdRay,
      onChange: (v) => { state.showThirdRay = v; },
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

      if (Math.hypot(mx - objX, my - objTopY) < 28 || (Math.abs(mx - objX) < 18 && my >= objTopY - 12 && my <= cy + 12)) {
        state.dragging = 'object';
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

      if (state.dragging === 'object') {
        state.pMag = Math.round(Math.max(35, Math.min(355, cx - mx)) / 5) * 5;
        state.hObj = Math.round(Math.max(25, Math.min(135, cy - my)) / 5) * 5;
        pSlider.setDisplayValue(state.pMag);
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

      setTelemetry(telemetryEl, [
        ['f', `${f > 0 ? '+' : ''}${f} cm`],
        ['p', `${p} cm`],
        ['p\'', Number.isFinite(pPrime) ? `${pPrime.toFixed(1)} cm` : '∞'],
        ['A', Number.isFinite(A) ? `${A.toFixed(2)}×` : '∞'],
        ['Imagem', nature],
      ]);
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

      // Focal points F & Center of Curvature C = 2F (accurately placed!)
      const drawMark = (x, label, col = '#fbbf24') => {
        if (x < 12 || x > w - 12) return;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, cy + 18);
      };

      if (isLens) {
        drawMark(cx - state.fMag, 'F');
        drawMark(cx + state.fMag, "F'");
        drawMark(cx - 2 * state.fMag, '2F', '#94a3b8');
        drawMark(cx + 2 * state.fMag, "2F'", '#94a3b8');
      } else if (state.type === 'mirror-conc') {
        drawMark(cx - state.fMag, 'F');
        drawMark(cx - 2 * state.fMag, 'C (2F)', '#94a3b8');
      } else {
        drawMark(cx + state.fMag, 'F (virtual)');
        drawMark(cx + 2 * state.fMag, 'C (2F)', '#94a3b8');
      }

      // Draggable Object Arrow
      const objX = cx - p;
      const objTopY = cy - state.hObj;
      ctx.strokeStyle = '#34d399';
      ctx.fillStyle = '#34d399';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(objX, cy); ctx.lineTo(objX, objTopY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(objX, objTopY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Objeto', objX, objTopY - 12);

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

        // Image Arrow
        ctx.save();
        if (isVirtual) ctx.setLineDash([6, 4]);
        ctx.strokeStyle = '#f87171';
        ctx.fillStyle = '#f87171';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(imgX, cy); ctx.lineTo(imgX, imgTopY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(imgX, imgTopY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isVirtual ? 'Imagem (Virtual)' : 'Imagem (Real)', imgX, imgTopY + (hImg >= 0 ? -12 : 16));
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
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    return { update, draw, destroy };
  },
};
