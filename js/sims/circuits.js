import { addSlider, addSelect, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const circuitsSim = {
  id: 'circuits',
  year: 3,
  yearLabel: '3º Ano • Eletrodinâmica',
  cap: 'Caps. 6 e 7 — Lei de Ohm e Associação de Resistores',
  title: 'Circuitos Elétricos (Série e Paralelo)',
  desc: 'Analise a corrente elétrica, tensão e potência dissipada em resistores ligados em série ou em paralelo.',

  init({ canvas, ctx, controlsEl, telemetryEl }) {
    const state = {
      mode: 'series', // series, parallel
      U: 12, // Volts
      R1: 4, // Ohms
      R2: 6, // Ohms
      phase: 0,
    };

    addSelect(controlsEl, {
      label: 'Associação',
      value: state.mode,
      options: [
        { value: 'series', label: 'Série (Req = R₁ + R₂)' },
        { value: 'parallel', label: 'Paralelo (1/Req = 1/R₁ + 1/R₂)' },
      ],
      onChange: (v) => { state.mode = v; }
    });

    addSlider(controlsEl, {
      label: 'Tensão da Fonte (U)',
      min: 2, max: 24, step: 1, value: state.U, unit: ' V',
      onChange: (v) => { state.U = v; }
    });

    addSlider(controlsEl, {
      label: 'Resistor R₁',
      min: 1, max: 20, step: 1, value: state.R1, unit: ' Ω',
      onChange: (v) => { state.R1 = v; }
    });

    addSlider(controlsEl, {
      label: 'Resistor R₂',
      min: 1, max: 20, step: 1, value: state.R2, unit: ' Ω',
      onChange: (v) => { state.R2 = v; }
    });

    addFormulaBox(controlsEl, [
      'U = R · i',
      'P = U · i = R · i²',
      'Série: mesma corrente (i)',
      'Paralelo: mesma tensão (U)'
    ]);

    function calc() {
      if (state.mode === 'series') {
        const req = state.R1 + state.R2;
        const i = state.U / req;
        return { req, iTotal: i, i1: i, i2: i, u1: i * state.R1, u2: i * state.R2, p: state.U * i };
      } else {
        const req = (state.R1 * state.R2) / (state.R1 + state.R2);
        const i1 = state.U / state.R1;
        const i2 = state.U / state.R2;
        const iTotal = i1 + i2;
        return { req, iTotal, i1, i2, u1: state.U, u2: state.U, p: state.U * iTotal };
      }
    }

    function update(dt) {
      const c = calc();
      state.phase = (state.phase + dt * Math.min(8, c.iTotal * 0.6)) % 1;
      setTelemetry(telemetryEl, [
        ['Req', `${c.req.toFixed(2)} Ω`],
        ['i total', `${c.iTotal.toFixed(2)} A`],
        ['U₁ / U₂', `${c.u1.toFixed(1)}V / ${c.u2.toFixed(1)}V`],
        ['i₁ / i₂', `${c.i1.toFixed(2)}A / ${c.i2.toFixed(2)}A`],
        ['P total', `${c.p.toFixed(1)} W`],
      ]);
    }

    function drawResistor(x, y, w, h, label, sub) {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + h / 2 - 4);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(sub, x + w / 2, y + h / 2 + 13);
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, canvas.width, canvas.height, 40);
      const c = calc();

      // Wire frame
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.strokeRect(160, 110, 520, 280);

      // Battery on left
      ctx.fillStyle = '#070b16';
      ctx.fillRect(140, 210, 40, 80);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(135, 235); ctx.lineTo(185, 235);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(148, 260); ctx.lineTo(172, 260);
      ctx.stroke();
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 14px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${state.U} V`, 125, 253);

      if (state.mode === 'series') {
        drawResistor(290, 88, 100, 44, `R₁ = ${state.R1} Ω`, `${c.u1.toFixed(1)} V`);
        drawResistor(470, 88, 100, 44, `R₂ = ${state.R2} Ω`, `${c.u2.toFixed(1)} V`);
      } else {
        // Parallel branch
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(310, 110); ctx.lineTo(310, 210); ctx.lineTo(530, 210); ctx.lineTo(530, 110);
        ctx.stroke();
        drawResistor(370, 88, 100, 44, `R₁ = ${state.R1} Ω`, `${c.i1.toFixed(2)} A`);
        drawResistor(370, 188, 100, 44, `R₂ = ${state.R2} Ω`, `${c.i2.toFixed(2)} A`);
      }

      // Moving current dots along main loop
      ctx.fillStyle = '#38bdf8';
      const perim = 2 * (520 + 280);
      const count = 16;
      for (let k = 0; k < count; k++) {
        const d = ((k / count + state.phase) % 1) * perim;
        let px, py;
        if (d < 520) { px = 160 + d; py = 110; }
        else if (d < 800) { px = 680; py = 110 + (d - 520); }
        else if (d < 1320) { px = 680 - (d - 800); py = 390; }
        else { px = 160; py = 390 - (d - 1320); }
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return { update, draw, destroy() {} };
  }
};
