import { addSlider, addSelect, addCheckbox, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const circuitsSim = {
  id: 'circuits',
  year: 3,
  yearLabel: '3º Ano • Eletrodinâmica',
  cap: 'Caps. 6 e 7 — Bancada Interativa de Circuitos',
  title: 'Circuitos Elétricos (Chaves, Lâmpadas e Voltímetro)',
  desc: 'Clique nas chaves para abrir/fechar o circuito, observe o brilho das lâmpadas (P = R·i²) e arraste as pontas do Voltímetro (+ vermelha e − preta) nos pontos do circuito!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'series', // 'series' | 'parallel'
      U: 12,
      R1: 4,
      R2: 6,
      mainSwitch: true,
      sw1: true,
      sw2: true,
      phase1: 0,
      phase2: 0,
      phaseMain: 0,
      colorByPotential: false,
      conventionalFlow: true,
      // Draggable voltmeter probes
      redProbe: { x: 255, y: 120 },
      blackProbe: { x: 430, y: 120 },
      dragging: null,
    };

    const resetProbesBtn = document.createElement('button');
    resetProbesBtn.className = 'btn';
    resetProbesBtn.textContent = 'Resetar Pontas do Voltímetro';
    resetProbesBtn.onclick = () => {
      state.redProbe = { x: 255, y: 120 };
      state.blackProbe = { x: 430, y: 120 };
    };
    actionsEl.appendChild(resetProbesBtn);

    addSelect(controlsEl, {
      label: 'Associação',
      value: state.mode,
      options: [
        { value: 'series', label: 'Série (mesma corrente i)' },
        { value: 'parallel', label: 'Paralelo (mesma tensão U)' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addSlider(controlsEl, {
      label: 'Tensão da Fonte (U)',
      min: 2, max: 24, step: 1, value: state.U, unit: ' V',
      onChange: (v) => { state.U = v; },
    });

    addSlider(controlsEl, {
      label: 'Lâmpada / Resistor R₁',
      min: 1, max: 20, step: 1, value: state.R1, unit: ' Ω',
      onChange: (v) => { state.R1 = v; },
    });

    addSlider(controlsEl, {
      label: 'Lâmpada / Resistor R₂',
      min: 1, max: 20, step: 1, value: state.R2, unit: ' Ω',
      onChange: (v) => { state.R2 = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Colorir fios por potencial (+U → 0V)',
      checked: state.colorByPotential,
      onChange: (v) => { state.colorByPotential = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Sentido convencional (+ → −)',
      checked: state.conventionalFlow,
      onChange: (v) => { state.conventionalFlow = v; },
    });

    addFormulaBox(controlsEl, [
      'U = R · i   |   P = U · i = R · i²',
      'Clique nas chaves para ligar/desligar!',
      'Arraste as pontas (V+ e V−) nos nós!'
    ]);

    function calc() {
      if (!state.mainSwitch) {
        return { req: Infinity, iTotal: 0, i1: 0, i2: 0, u1: 0, u2: 0, p1: 0, p2: 0, pTotal: 0 };
      }
      if (state.mode === 'series') {
        if (!state.sw1 || !state.sw2) {
          return { req: Infinity, iTotal: 0, i1: 0, i2: 0, u1: 0, u2: 0, p1: 0, p2: 0, pTotal: 0 };
        }
        const req = state.R1 + state.R2;
        const i = state.U / req;
        const u1 = i * state.R1;
        const u2 = i * state.R2;
        return { req, iTotal: i, i1: i, i2: i, u1, u2, p1: u1 * i, p2: u2 * i, pTotal: state.U * i };
      } else {
        const i1 = state.sw1 ? state.U / state.R1 : 0;
        const i2 = state.sw2 ? state.U / state.R2 : 0;
        const iTotal = i1 + i2;
        const req = iTotal > 0 ? state.U / iTotal : Infinity;
        const u1 = state.sw1 ? state.U : 0;
        const u2 = state.sw2 ? state.U : 0;
        return { req, iTotal, i1, i2, u1, u2, p1: u1 * i1, p2: u2 * i2, pTotal: state.U * iTotal };
      }
    }

    // Circuit measurement nodes (position + electrical potential V)
    function getNodes(c) {
      const topV = state.mainSwitch ? state.U : 0;
      if (state.mode === 'series') {
        const midV = state.mainSwitch ? (c.iTotal > 0 ? state.U - c.u1 : (state.sw1 ? state.U : 0)) : 0;
        return [
          { x: 160, y: 120, v: topV, label: 'A (+)' },
          { x: 255, y: 120, v: topV, label: 'B' },
          { x: 430, y: 120, v: midV, label: 'C' },
          { x: 615, y: 120, v: 0, label: 'D (−)' },
          { x: 160, y: 390, v: 0, label: 'GND' },
        ];
      } else {
        return [
          { x: 160, y: 120, v: topV, label: 'A (+)' },
          { x: 295, y: 120, v: topV, label: 'Nó 1' },
          { x: 375, y: 120, v: state.mainSwitch && state.sw1 ? state.U : 0, label: 'R1+' },
          { x: 545, y: 120, v: 0, label: 'Nó 2' },
          { x: 375, y: 245, v: state.mainSwitch && state.sw2 ? state.U : 0, label: 'R2+' },
          { x: 545, y: 245, v: 0, label: 'R2−' },
          { x: 160, y: 390, v: 0, label: 'GND' },
        ];
      }
    }

    function readProbeVoltage(probe, nodes) {
      let best = null;
      let bestDist = 36;
      for (const n of nodes) {
        const d = Math.hypot(probe.x - n.x, probe.y - n.y);
        if (d < bestDist) {
          bestDist = d;
          best = n;
        }
      }
      return best;
    }

    // Switch hitboxes
    function getSwitches() {
      const list = [
        { id: 'mainSwitch', x: 160, y: 175, label: 'Ch. Geral', closed: state.mainSwitch, vertical: true },
      ];
      if (state.mode === 'parallel') {
        list.push({ id: 'sw1', x: 335, y: 120, label: 'Ch₁', closed: state.sw1, vertical: false });
        list.push({ id: 'sw2', x: 335, y: 245, label: 'Ch₂', closed: state.sw2, vertical: false });
      } else {
        list.push({ id: 'sw1', x: 430, y: 390, label: 'Chave Série', closed: state.sw1, vertical: false });
      }
      return list;
    }

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (Math.hypot(mx - state.redProbe.x, my - state.redProbe.y) < 22) {
        state.dragging = state.redProbe;
        return;
      }
      if (Math.hypot(mx - state.blackProbe.x, my - state.blackProbe.y) < 22) {
        state.dragging = state.blackProbe;
        return;
      }
      for (const sw of getSwitches()) {
        if (Math.hypot(mx - sw.x, my - sw.y) < 26) {
          state[sw.id] = !state[sw.id];
          return;
        }
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      state.dragging.x = Math.max(25, Math.min(canvas.width - 25, (e.clientX - rect.left) * (canvas.width / rect.width)));
      state.dragging.y = Math.max(25, Math.min(canvas.height - 25, (e.clientY - rect.top) * (canvas.height / rect.height)));
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      const c = calc();
      state.phaseMain = (state.phaseMain + dt * Math.min(7, c.iTotal * 0.5)) % 1;
      state.phase1 = (state.phase1 + dt * Math.min(7, c.i1 * 0.5)) % 1;
      state.phase2 = (state.phase2 + dt * Math.min(7, c.i2 * 0.5)) % 1;

      setTelemetry(telemetryEl, [
        ['Req', Number.isFinite(c.req) ? `${c.req.toFixed(2)} Ω` : '∞ (aberto)'],
        ['i total', `${c.iTotal.toFixed(2)} A`],
        ['P₁ / P₂', `${c.p1.toFixed(1)}W / ${c.p2.toFixed(1)}W`],
        ['i₁ / i₂', `${c.i1.toFixed(2)}A / ${c.i2.toFixed(2)}A`],
        ['P total', `${c.pTotal.toFixed(1)} W`],
      ]);
    }

    function drawLampResistor(x, y, w, h, label, sub, power) {
      // Glowing bulb right above resistor
      const bx = x + w / 2;
      const by = y - 26;
      const glow = Math.min(1, power / 32);
      if (glow > 0.02) {
        const g = ctx.createRadialGradient(bx, by, 3, bx, by, 16 + glow * 46);
        g.addColorStop(0, `rgba(254, 240, 138, ${0.95 * glow})`);
        g.addColorStop(0.5, `rgba(251, 191, 36, ${0.42 * glow})`);
        g.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 16 + glow * 46, 0, Math.PI * 2);
        ctx.fill();
      }
      // Screw base & glowing glass bulb with internal zigzag filament
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx - 5, by + 11, 10, 7);
      ctx.fillStyle = glow > 0.03 ? `rgba(254, 240, 138, ${0.32 + glow * 0.62})` : 'rgba(148,163,184,0.14)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Internal filament legs & zigzag coil
      ctx.strokeStyle = glow > 0.03 ? '#ffffff' : '#64748b';
      ctx.lineWidth = glow > 0.03 ? 1.9 : 1.3;
      ctx.beginPath();
      ctx.moveTo(bx - 4, by + 11);
      ctx.lineTo(bx - 4, by + 1);
      ctx.lineTo(bx - 2, by - 4);
      ctx.lineTo(bx, by + 1);
      ctx.lineTo(bx + 2, by - 4);
      ctx.lineTo(bx + 4, by + 1);
      ctx.lineTo(bx + 4, by + 11);
      ctx.stroke();

      // Resistor box
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = glow > 0.03 ? '#fbbf24' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + 17);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(sub, x + w / 2, y + 34);
    }

    function drawSwitch(sw) {
      ctx.save();
      if (sw.vertical) {
        ctx.fillStyle = '#070b16';
        ctx.fillRect(sw.x - 14, sw.y - 18, 28, 36);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(sw.x, sw.y - 14, 4.5, 0, Math.PI * 2);
        ctx.arc(sw.x, sw.y + 14, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = sw.closed ? '#34d399' : '#f87171';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y + 14);
        if (sw.closed) ctx.lineTo(sw.x, sw.y - 14);
        else ctx.lineTo(sw.x - 18, sw.y - 10);
        ctx.stroke();
        ctx.fillStyle = sw.closed ? '#34d399' : '#f87171';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(sw.label, sw.x - 18, sw.y + 4);
      } else {
        ctx.fillStyle = '#070b16';
        ctx.fillRect(sw.x - 18, sw.y - 16, 36, 32);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(sw.x - 14, sw.y, 4.5, 0, Math.PI * 2);
        ctx.arc(sw.x + 14, sw.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = sw.closed ? '#34d399' : '#f87171';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(sw.x - 14, sw.y);
        if (sw.closed) ctx.lineTo(sw.x + 14, sw.y);
        else ctx.lineTo(sw.x + 10, sw.y - 18);
        ctx.stroke();
        ctx.fillStyle = sw.closed ? '#34d399' : '#f87171';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sw.label, sw.x, sw.y + 22);
      }
      ctx.restore();
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      const c = calc();
      const nodes = getNodes(c);

      // Main circuit loop (optionally colored by electric potential +U -> mid -> 0V!)
      const colHigh = state.colorByPotential ? '#ef4444' : '#64748b';
      const colMid = state.colorByPotential ? '#f59e0b' : '#64748b';
      const colLow = state.colorByPotential ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 4;
      if (!state.colorByPotential) {
        ctx.strokeStyle = '#64748b';
        ctx.strokeRect(160, 120, 480, 270);
      } else if (state.mode === 'series') {
        // High (+U): battery top -> R1 left
        ctx.strokeStyle = colHigh;
        ctx.beginPath(); ctx.moveTo(160, 260); ctx.lineTo(160, 120); ctx.lineTo(285, 120); ctx.stroke();
        // Mid (U - u1): R1 right -> R2 left
        ctx.strokeStyle = colMid;
        ctx.beginPath(); ctx.moveTo(397, 120); ctx.lineTo(465, 120); ctx.stroke();
        // Low (0V): R2 right -> bottom -> battery bottom
        ctx.strokeStyle = colLow;
        ctx.beginPath(); ctx.moveTo(577, 120); ctx.lineTo(640, 120); ctx.lineTo(640, 390); ctx.lineTo(160, 390); ctx.lineTo(160, 282); ctx.stroke();
      } else {
        // Parallel: High (+U) left side up to R1/R2 left; Low (0V) right side down to battery bottom
        ctx.strokeStyle = colHigh;
        ctx.beginPath(); ctx.moveTo(160, 260); ctx.lineTo(160, 120); ctx.lineTo(395, 120); ctx.stroke();
        ctx.strokeStyle = colLow;
        ctx.beginPath(); ctx.moveTo(507, 120); ctx.lineTo(640, 120); ctx.lineTo(640, 390); ctx.lineTo(160, 390); ctx.lineTo(160, 282); ctx.stroke();
      }

      // Battery on left
      ctx.fillStyle = '#070b16';
      ctx.fillRect(140, 240, 40, 68);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(136, 260); ctx.lineTo(184, 260);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(148, 282); ctx.lineTo(172, 282);
      ctx.stroke();
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 14px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${state.U} V`, 125, 276);

      if (state.mode === 'series') {
        drawLampResistor(285, 98, 112, 44, `R₁ = ${state.R1} Ω`, `${c.u1.toFixed(1)}V • ${c.p1.toFixed(1)}W`, c.p1);
        drawLampResistor(465, 98, 112, 44, `R₂ = ${state.R2} Ω`, `${c.u2.toFixed(1)}V • ${c.p2.toFixed(1)}W`, c.p2);
      } else {
        // Parallel lower branch
        ctx.lineWidth = 4;
        ctx.strokeStyle = colHigh;
        ctx.beginPath(); ctx.moveTo(295, 120); ctx.lineTo(295, 245); ctx.lineTo(395, 245); ctx.stroke();
        ctx.strokeStyle = colLow;
        ctx.beginPath(); ctx.moveTo(507, 245); ctx.lineTo(545, 245); ctx.lineTo(545, 120); ctx.stroke();

        drawLampResistor(395, 98, 112, 44, `R₁ = ${state.R1} Ω`, `${c.i1.toFixed(2)}A • ${c.p1.toFixed(1)}W`, c.p1);
        drawLampResistor(395, 223, 112, 44, `R₂ = ${state.R2} Ω`, `${c.i2.toFixed(2)}A • ${c.p2.toFixed(1)}W`, c.p2);
      }

      // Draw clickable switches
      for (const sw of getSwitches()) drawSwitch(sw);

      // Moving current dots (conventional + -> - OR real electrons - -> +!)
      if (c.iTotal > 0.01) {
        ctx.fillStyle = state.conventionalFlow ? '#fbbf24' : '#38bdf8';
        const perim = 2 * (480 + 270);
        for (let k = 0; k < 16; k++) {
          const rawF = state.conventionalFlow ? (k / 16 + state.phaseMain) % 1 : (1 - ((k / 16 + state.phaseMain) % 1)) % 1;
          const d = rawF * perim;
          let px, py;
          if (d < 480) { px = 160 + d; py = 120; }
          else if (d < 750) { px = 640; py = 120 + (d - 480); }
          else if (d < 1230) { px = 640 - (d - 750); py = 390; }
          else { px = 160; py = 390 - (d - 1230); }
          // Skip top branch dots if parallel branch 1 is open
          if (state.mode === 'parallel' && !state.sw1 && py === 120 && px > 295 && px < 545) continue;
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Extra dots along parallel branch 2
        if (state.mode === 'parallel' && c.i2 > 0.01) {
          for (let k = 0; k < 5; k++) {
            const f = state.conventionalFlow ? (k / 5 + state.phase2) % 1 : (1 - ((k / 5 + state.phase2) % 1)) % 1;
            ctx.beginPath();
            ctx.arc(295 + f * 250, 245, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Compact top legend for flow direction & potential colors
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = state.conventionalFlow ? '#fbbf24' : '#38bdf8';
      ctx.fillText(state.conventionalFlow ? '● Sentido Convencional (+ → −)' : '● Sentido Real: Elétrons (− → +)', 160, 32);
      if (state.colorByPotential) {
        ctx.fillStyle = '#ef4444'; ctx.fillText('■ +U', 455, 32);
        ctx.fillStyle = '#f59e0b'; ctx.fillText('■ Méd', 508, 32);
        ctx.fillStyle = '#38bdf8'; ctx.fillText('■ 0V', 572, 32);
      }

      // Measurable circuit nodes
      for (const n of nodes) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Digital Voltmeter Box (right side)
      const vx = 675, vy = 155, vw = 148, vh = 128;
      ctx.fillStyle = '#121930';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(vx, vy, vw, vh, 10);
      ctx.fill();
      ctx.stroke();

      const redNode = readProbeVoltage(state.redProbe, nodes);
      const blkNode = readProbeVoltage(state.blackProbe, nodes);
      const reading = redNode && blkNode ? `${(redNode.v - blkNode.v).toFixed(2)} V` : '--- V';

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VOLTÍMETRO DIGITAL', vx + vw / 2, vy + 22);

      ctx.fillStyle = '#070b16';
      ctx.fillRect(vx + 12, vy + 34, vw - 24, 42);
      ctx.fillStyle = redNode && blkNode ? '#34d399' : '#64748b';
      ctx.font = 'bold 20px JetBrains Mono, monospace';
      ctx.fillText(reading, vx + vw / 2, vy + 62);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText('Arraste as pontas', vx + vw / 2, vy + 96);
      ctx.fillText('nos nós amarelos', vx + vw / 2, vy + 112);

      // Probe leads & tips
      const drawProbe = (probe, color, anchorX, label) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(anchorX, vy + vh);
        ctx.quadraticCurveTo(anchorX, probe.y + 40, probe.x, probe.y);
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(probe.x, probe.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, probe.x, probe.y);
      };

      drawProbe(state.redProbe, '#ef4444', vx + 42, '+');
      drawProbe(state.blackProbe, '#475569', vx + vw - 42, '−');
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
