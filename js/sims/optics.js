import { addSlider, addSelect, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const opticsSim = {
  id: 'optics',
  year: 2,
  yearLabel: '2º Ano • Óptica Geométrica',
  cap: 'Caps. 12 e 14 — Espelhos e Lentes',
  title: 'Lentes e Espelhos (Equação de Gauss)',
  desc: 'Visualize a formação de imagens com os raios notáveis e a Equação dos Pontos Conjugados para lentes e espelhos esféricos.',

  init({ canvas, ctx, controlsEl, telemetryEl }) {
    const state = {
      type: 'lens-conv', // lens-conv, lens-div, mirror-conc, mirror-conv
      fMag: 100, // px
      pMag: 180, // px
      hObj: 70,  // px
    };

    addSelect(controlsEl, {
      label: 'Elemento Óptico',
      value: state.type,
      options: [
        { value: 'lens-conv', label: 'Lente Convergente' },
        { value: 'lens-div', label: 'Lente Divergente' },
        { value: 'mirror-conc', label: 'Espelho Côncavo' },
        { value: 'mirror-conv', label: 'Espelho Convexo' },
      ],
      onChange: (v) => { state.type = v; }
    });

    addSlider(controlsEl, {
      label: 'Distância focal |f|',
      min: 50, max: 180, step: 5, value: state.fMag, unit: ' cm',
      onChange: (v) => { state.fMag = v; }
    });

    addSlider(controlsEl, {
      label: 'Posição do objeto (p)',
      min: 40, max: 340, step: 5, value: state.pMag, unit: ' cm',
      onChange: (v) => { state.pMag = v; }
    });

    addSlider(controlsEl, {
      label: 'Altura do objeto (o)',
      min: 30, max: 120, step: 5, value: state.hObj, unit: ' cm',
      onChange: (v) => { state.hObj = v; }
    });

    addFormulaBox(controlsEl, [
      '1/f = 1/p + 1/p\'',
      'A = i/o = −p\'/p',
      'p\' > 0: Imagem Real | p\' < 0: Virtual'
    ]);

    function update() {
      const isConverging = state.type === 'lens-conv' || state.type === 'mirror-conc';
      const f = isConverging ? state.fMag : -state.fMag;
      const p = state.pMag;
      const denom = (1 / f) - (1 / p);
      const pPrime = Math.abs(denom) < 1e-6 ? Infinity : 1 / denom;
      const A = pPrime === Infinity ? Infinity : -pPrime / p;

      let nature = 'Imprópria (no infinito)';
      if (Number.isFinite(pPrime)) {
        const rv = pPrime > 0 ? 'Real' : 'Virtual';
        const di = A > 0 ? 'Direita' : 'Invertida';
        const mm = Math.abs(A) > 1.02 ? 'Maior' : Math.abs(A) < 0.98 ? 'Menor' : 'Igual';
        nature = `${rv}, ${di}, ${mm}`;
      }

      setTelemetry(telemetryEl, [
        ['f', `${f} cm`],
        ['p', `${p} cm`],
        ['p\'', Number.isFinite(pPrime) ? `${pPrime.toFixed(1)} cm` : '∞'],
        ['A', Number.isFinite(A) ? `${A.toFixed(2)}×` : '∞'],
        ['Imagem', nature],
      ]);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, canvas.width, canvas.height, 40);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const isLens = state.type.startsWith('lens');
      const isConverging = state.type === 'lens-conv' || state.type === 'mirror-conc';
      const f = isConverging ? state.fMag : -state.fMag;
      const p = state.pMag;

      // Principal axis
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(canvas.width, cy);
      ctx.stroke();

      // Optical element
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 170);
      ctx.lineTo(cx, cy + 170);
      ctx.stroke();

      // Focal points
      const drawPoint = (x, label) => {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(x, cy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillText(label, x - 6, cy + 18);
      };
      drawPoint(cx - state.fMag, 'F');
      drawPoint(cx + state.fMag, isLens ? "F'" : 'C');

      // Object arrow
      const objX = cx - p;
      const objTopY = cy - state.hObj;
      ctx.strokeStyle = '#34d399';
      ctx.fillStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(objX, cy);
      ctx.lineTo(objX, objTopY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(objX, objTopY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Image calculation
      const denom = (1 / f) - (1 / p);
      const pPrime = Math.abs(denom) < 1e-6 ? null : 1 / denom;

      if (pPrime !== null) {
        const A = -pPrime / p;
        const hImg = state.hObj * A;
        const imgX = isLens ? cx + pPrime : cx - pPrime;
        const imgTopY = cy - hImg;

        // Rays
        ctx.lineWidth = 1.5;
        // Ray 1: parallel to axis -> through focal point
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
        ctx.beginPath();
        ctx.moveTo(objX, objTopY);
        ctx.lineTo(cx, objTopY);
        ctx.lineTo(imgX, imgTopY);
        ctx.stroke();

        // Ray 2: through optical center / vertex
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.8)';
        ctx.beginPath();
        ctx.moveTo(objX, objTopY);
        ctx.lineTo(cx, cy);
        ctx.lineTo(imgX, imgTopY);
        ctx.stroke();

        // Image arrow
        ctx.save();
        if (pPrime < 0) ctx.setLineDash([6, 4]);
        ctx.strokeStyle = '#f87171';
        ctx.fillStyle = '#f87171';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(imgX, cy);
        ctx.lineTo(imgX, imgTopY);
        ctx.stroke();
        ctx.restore();
      }
    }

    return { update, draw, destroy() {} };
  }
};
