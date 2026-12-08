import { addSlider, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';

export const inductionSim = {
  id: 'induction',
  year: 3,
  yearLabel: '3º Ano • Eletromagnetismo',
  cap: 'Caps. 15 e 16 — Indução (Faraday-Lenz) e Gerador CA',
  title: 'Indução Eletromagnética e Gerador CA (Usina)',
  desc: 'Arraste o ímã através da bobina (duplo-clique inverte N↔S), oscile automaticamente ou ative o modo Gerador CA para ver a senoide de corrente alternada!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      magnetX: 190,
      magnetY: 205,
      magnetAngle: 0,
      polarity: 1, // +1: N right / S left; -1: S right / N left
      turns: 6,
      resistance: 4,
      autoOscillate: false,
      acGenerator: false,
      oscFreq: 1.0,
      showFieldLines: true,
      showLenz: true,
      dragging: false,
      dragOffsetX: 0,
      prevFlux: 0,
      emf: 0,
      smoothedEmf: 0,
      t: 0,
      history: [],
    };

    const coilX = 520;
    const coilY = 205;

    const flipBtn = document.createElement('button');
    flipBtn.className = 'btn';
    flipBtn.textContent = '⇄ Inverter (N↔S)';
    flipBtn.onclick = () => { state.polarity *= -1; };

    const oscBtn = document.createElement('button');
    oscBtn.className = 'btn';
    oscBtn.textContent = '▶ Oscilar Ímã';
    oscBtn.onclick = () => {
      state.acGenerator = false;
      state.magnetAngle = 0;
      genBtn.textContent = '⚡ Gerador CA (Usina)';
      state.autoOscillate = !state.autoOscillate;
      oscBtn.textContent = state.autoOscillate ? '⏸ Parar Oscilação' : '▶ Oscilar Ímã';
    };

    const genBtn = document.createElement('button');
    genBtn.className = 'btn primary';
    genBtn.textContent = '⚡ Gerador CA (Usina)';
    genBtn.onclick = () => {
      state.autoOscillate = false;
      oscBtn.textContent = '▶ Oscilar Ímã';
      state.acGenerator = !state.acGenerator;
      if (state.acGenerator) {
        state.magnetX = 305;
        genBtn.textContent = '⏸ Parar Gerador CA';
      } else {
        state.magnetAngle = 0;
        genBtn.textContent = '⚡ Gerador CA (Usina)';
      }
    };

    actionsEl.append(genBtn, oscBtn, flipBtn);

    addSlider(controlsEl, {
      label: 'Número de espiras (N)',
      min: 2, max: 12, step: 1, value: state.turns, unit: ' espiras',
      onChange: (v) => { state.turns = v; },
    });

    addSlider(controlsEl, {
      label: 'Resistência da Lâmpada (R)',
      min: 2, max: 20, step: 1, value: state.resistance, unit: ' Ω',
      onChange: (v) => { state.resistance = v; },
    });

    addSlider(controlsEl, {
      label: 'Velocidade de oscilação',
      min: 0.4, max: 3.0, step: 0.1, value: state.oscFreq, unit: ' Hz',
      onChange: (v) => { state.oscFreq = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar linhas de campo B do ímã',
      checked: state.showFieldLines,
      onChange: (v) => { state.showFieldLines = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar campo induzido B_ind (Lenz)',
      checked: state.showLenz,
      onChange: (v) => { state.showLenz = v; },
    });

    addFormulaBox(controlsEl, [
      'ε = −N · (ΔΦ / Δt)  [Lei de Faraday]',
      'Sinal (−): Lei de Lenz (opõe-se à variação)',
      'Dica: arraste o ímã para dentro e fora da bobina!'
    ]);

    function computeFlux(mx, angle = 0) {
      if (state.acGenerator) {
        return state.polarity * Math.cos(angle);
      }
      const dx = (coilX - mx) / 95;
      return state.polarity * Math.cos(angle) * (1 / Math.pow(1 + dx * dx, 1.5));
    }

    state.prevFlux = computeFlux(state.magnetX, 0);

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (Math.abs(mx - state.magnetX) < 85 && Math.abs(my - state.magnetY) < 45) {
        state.dragging = true;
        state.autoOscillate = false;
        state.acGenerator = false;
        state.magnetAngle = 0;
        oscBtn.textContent = '▶ Oscilar Ímã';
        genBtn.textContent = '⚡ Gerador CA (Usina)';
        state.dragOffsetX = state.magnetX - mx;
      }
    };
    const onDblClick = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (Math.abs(mx - state.magnetX) < 85 && Math.abs(my - state.magnetY) < 45) {
        state.polarity *= -1;
      }
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      state.magnetX = Math.max(105, Math.min(685, mx + state.dragOffsetX));
    };
    const onUp = () => { state.dragging = false; };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('dblclick', onDblClick);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      state.t += dt;
      if (state.acGenerator) {
        state.magnetAngle += dt * state.oscFreq * Math.PI * 1.4;
      } else if (state.autoOscillate) {
        state.magnetX = 365 + Math.sin(state.t * state.oscFreq * Math.PI * 1.4) * 195;
      }

      const flux = computeFlux(state.magnetX, state.magnetAngle);
      const dFluxDt = (flux - state.prevFlux) / Math.max(0.005, dt);
      state.prevFlux = flux;

      // Faraday's Law: emf = -N * dPhi/dt
      const rawEmf = -state.turns * dFluxDt * 0.42;
      state.smoothedEmf += (rawEmf - state.smoothedEmf) * Math.min(1, dt * 14);
      state.emf = state.smoothedEmf;

      state.history.push({ flux, emf: state.emf });
      if (state.history.length > 260) state.history.shift();

      const iInd = state.emf / state.resistance;
      setTelemetry(telemetryEl, [
        ['Fluxo Φ', `${(flux * 100).toFixed(1)} mWb`],
        ['fem (ε)', `${state.emf.toFixed(2)} V`],
        ['Corrente i', `${iInd.toFixed(2)} A`],
        ['Espiras N', `${state.turns}`],
        ['Sentido', Math.abs(state.emf) < 0.08 ? 'Nula (sem variação)' : state.emf > 0 ? 'Horário (+)' : 'Anti-horário (−)'],
      ]);
    }

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);

      // 1. Magnetic field lines around magnet (rotates with magnet in AC Generator mode!)
      if (state.showFieldLines) {
        ctx.save();
        ctx.translate(state.magnetX, state.magnetY);
        ctx.rotate(state.magnetAngle);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 1.4;
        for (const scaleY of [45, 95, 155]) {
          for (const sign of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(0, sign * scaleY * 0.55, 95 + scaleY * 0.5, scaleY * 0.55, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 2. Back half of coil windings
      const coilW = 130;
      const coilH = 120;
      const spacing = coilW / Math.max(2, state.turns);
      for (let i = 0; i < state.turns; i++) {
        const x = coilX - coilW / 2 + (i + 0.5) * spacing;
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(x, coilY, 16, coilH / 2, 0, Math.PI / 2, (3 * Math.PI) / 2);
        ctx.stroke();
      }

      // 3. Draggable / Rotating Bar Magnet
      const mw = 148;
      const mh = 44;
      const leftIsSouth = state.polarity > 0;

      ctx.save();
      ctx.translate(state.magnetX, state.magnetY);
      ctx.rotate(state.magnetAngle);
      ctx.fillStyle = leftIsSouth ? '#2563eb' : '#dc2626';
      ctx.fillRect(-mw / 2, -mh / 2, mw / 2, mh);
      ctx.fillStyle = leftIsSouth ? '#dc2626' : '#2563eb';
      ctx.fillRect(0, -mh / 2, mw / 2, mh);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.strokeRect(-mw / 2, -mh / 2, mw, mh);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(leftIsSouth ? 'S' : 'N', -mw * 0.25, 0);
      ctx.fillText(leftIsSouth ? 'N' : 'S', mw * 0.25, 0);
      if (state.acGenerator) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Front half of coil windings (in front of magnet so magnet passes INSIDE!)
      for (let i = 0; i < state.turns; i++) {
        const x = coilX - coilW / 2 + (i + 0.5) * spacing;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.ellipse(x, coilY, 16, coilH / 2, 0, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();

        // Induced current arrow on windings
        if (Math.abs(state.emf) > 0.15) {
          const dir = Math.sign(state.emf);
          drawArrow(ctx, x + 16, coilY - dir * 18, x + 16, coilY + dir * 18, '#34d399', 2);
        }
      }

      // Lenz's Law Induced B-field arrow
      if (state.showLenz && Math.abs(state.emf) > 0.18) {
        const len = Math.min(90, Math.abs(state.emf) * 14);
        const dir = Math.sign(state.emf); // opposes dFlux/dt
        drawArrow(ctx, coilX - dir * len * 0.5, coilY - 82, coilX + dir * len * 0.5, coilY - 82, '#34d399', 3);
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('B induzido (Lei de Lenz)', coilX, coilY - 96);
      }

      // Wires from coil to Lamp & Galvanometer
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(coilX - coilW / 2 + 8, coilY - coilH / 2);
      ctx.lineTo(coilX - coilW / 2 + 8, 58);
      ctx.lineTo(710, 58);
      ctx.lineTo(710, 120);
      ctx.moveTo(coilX + coilW / 2 - 8, coilY - coilH / 2);
      ctx.lineTo(coilX + coilW / 2 - 8, 86);
      ctx.lineTo(660, 86);
      ctx.lineTo(660, 120);
      ctx.stroke();

      // 5. Incandescent Bulb (glows proportional to dissipated power P = emf^2 / R)
      const lx = 685;
      const ly = 72;
      const power = (state.emf * state.emf) / state.resistance;
      const glowStrength = Math.min(1, Math.sqrt(power / 8));
      if (glowStrength > 0.04) {
        const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 24 + glowStrength * 65);
        glow.addColorStop(0, `rgba(254, 240, 138, ${0.95 * glowStrength})`);
        glow.addColorStop(0.5, `rgba(251, 191, 36, ${0.45 * glowStrength})`);
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly, 24 + glowStrength * 65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = glowStrength > 0.1 ? `rgba(254, 240, 138, ${0.3 + glowStrength * 0.7})` : 'rgba(148, 163, 184, 0.15)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, ly, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 6. Analog Galvanometer Dial
      const gx = 700;
      const gy = 185;
      const gr = 56;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dial ticks (±5 V scale: major every 30°, minor every 15°)
      for (let a = -60; a <= 60; a += 15) {
        const rad = ((a - 90) * Math.PI) / 180;
        const isMajor = a % 30 === 0;
        ctx.strokeStyle = a === 0 ? '#34d399' : isMajor ? '#94a3b8' : '#475569';
        ctx.lineWidth = a === 0 ? 2 : isMajor ? 1.5 : 1;
        const innerR = isMajor ? gr - 14 : gr - 10;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(rad) * innerR, gy + Math.sin(rad) * innerR);
        ctx.lineTo(gx + Math.cos(rad) * (gr - 4), gy + Math.sin(rad) * (gr - 4));
        ctx.stroke();
      }
      // Numeric scale labels (−5, 0, +5)
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [deg, lbl] of [[-60, '−5'], [0, '0'], [60, '+5']]) {
        const rad = ((deg - 90) * Math.PI) / 180;
        ctx.fillText(lbl, gx + Math.cos(rad) * (gr - 24), gy + Math.sin(rad) * (gr - 24));
      }
      ctx.textBaseline = 'alphabetic';
      // Needle calibrated to ±5 V
      const deflection = Math.max(-1, Math.min(1, state.emf / 5)) * 60;
      const nRad = ((deflection - 90) * Math.PI) / 180;
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 12);
      ctx.lineTo(gx + Math.cos(nRad) * (gr - 12), gy + Math.sin(nRad) * (gr - 12));
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GALV. (V)', gx, gy + 32);

      // 7. Real-time Oscilloscope: Fluxo Φ(t) & fem ε(t)
      const ox = 40;
      const oy = 335;
      const ow = w - 80;
      const oh = 140;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.9)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(ox, oy, ow, oh, 8);
      ctx.fill();
      ctx.stroke();

      // Zero line
      const midY = oy + oh / 2;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(ox, midY);
      ctx.lineTo(ox + ow, midY);
      ctx.stroke();

      if (state.history.length > 1) {
        // Plot Flux (cyan)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        state.history.forEach((pt, idx) => {
          const px = ox + 10 + (idx / 260) * (ow - 20);
          const py = midY - pt.flux * (oh * 0.38);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        // Plot EMF (amber)
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        state.history.forEach((pt, idx) => {
          const px = ox + 10 + (idx / 260) * (ow - 20);
          const py = midY - Math.max(-1, Math.min(1, pt.emf / 7)) * (oh * 0.42);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8'; ctx.fillText('— Fluxo Magnético Φ(t)', ox + 14, oy + 18);
      ctx.fillStyle = '#fbbf24'; ctx.fillText('— fem Induzida ε(t) = −N·ΔΦ/Δt', ox + 205, oy + 18);
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
