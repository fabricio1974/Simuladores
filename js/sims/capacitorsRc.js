import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const capacitorsRcSim = {
  id: 'capacitors-rc',
  year: 3,
  yearLabel: '3º Ano • Eletrostática & RC',
  cap: 'Caps. 4, 5 e 8 — Capacitores, Dielétricos e Circuito RC',
  title: 'Capacitores, Dielétricos e Circuito RC',
  desc: 'Arraste o bloco dielétrico entre as placas paralelas para ver a polarização e o aumento da capacitância, ou carregue e descarregue o capacitor no Circuito RC.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'plates', // 'plates' | 'rc'
      // Plates
      voltage: 12,
      area: 200, // mm²
      dist: 6, // mm
      kappa: 4.5, // dielectric constant
      dielectricIn: 0.65, // 0..1 insertion fraction
      batteryConnected: true,
      dragging: false,
      // RC circuit
      rcSwitch: 'charge', // 'charge' | 'discharge'
      R: 10, // kOhm
      C: 200, // uF -> tau = 2.0 s
      vc: 0,
      tRc: 0,
      rcHistory: [],
      iHistory: [],
    };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Reiniciar';
    btnReset.onclick = () => {
      state.vc = 0; state.tRc = 0; state.rcHistory = []; state.iHistory = [];
      state.dielectricIn = 0.65;
    };
    actionsEl.append(btnReset);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Modo',
      value: state.mode,
      columns: 2,
      options: [{ value: 'plates', label: 'Placas & Dielétrico' }, { value: 'rc', label: 'Circuito RC' }],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'plates') {
        addSlider(dynWrap, { label: 'Tensão da Bateria (V)', min: 2, max: 24, step: 1, value: state.voltage, unit: ' V', onChange: (v) => { state.voltage = v; } });
        addSlider(dynWrap, { label: 'Área das Placas (A)', min: 100, max: 400, step: 20, value: state.area, unit: ' mm²', onChange: (v) => { state.area = v; } });
        addSlider(dynWrap, { label: 'Distância (d)', min: 2, max: 14, step: 0.5, value: state.dist, unit: ' mm', onChange: (v) => { state.dist = v; } });
        addSlider(dynWrap, { label: 'Constante Dielétrica (κ)', min: 1, max: 10, step: 0.5, value: state.kappa, onChange: (v) => { state.kappa = v; } });
        addButtonGroup(dynWrap, {
          label: 'Material Dielétrico',
          value: '',
          columns: 4,
          options: [
            { value: '1', label: 'Vácuo' },
            { value: '3.5', label: 'Papel' },
            { value: '6', label: 'Vidro' },
            { value: '10', label: 'Cerâmica' },
          ],
          onChange: (v) => { state.kappa = Number(v); buildControls(); },
        });
        addCheckbox(dynWrap, { label: 'Bateria conectada (V constante)', checked: state.batteryConnected, onChange: (v) => { state.batteryConnected = v; } });
        addFormulaBox(dynWrap, [
          'C = κ · ε₀ · A / d   |   Q = C · V',
          'Energia armazenada: U = ½ · C · V²',
          'Arraste o bloco dielétrico roxo para dentro ou fora das placas!',
        ]);
      } else {
        addButtonGroup(dynWrap, {
          label: 'Chave do Circuito',
          value: state.rcSwitch,
          columns: 2,
          options: [{ value: 'charge', label: '⚡ Carregar' }, { value: 'discharge', label: '💡 Descarregar' }],
          onChange: (v) => { state.rcSwitch = v; },
        });
        addSlider(dynWrap, { label: 'Resistência (R)', min: 2, max: 30, step: 1, value: state.R, unit: ' kΩ', onChange: (v) => { state.R = v; } });
        addSlider(dynWrap, { label: 'Capacitância (C)', min: 50, max: 500, step: 25, value: state.C, unit: ' µF', onChange: (v) => { state.C = v; } });
        addSlider(dynWrap, { label: 'Fonte (ε)', min: 4, max: 24, step: 2, value: state.voltage, unit: ' V', onChange: (v) => { state.voltage = v; } });
        addFormulaBox(dynWrap, [
          'Constante de tempo: τ = R · C',
          'Carga: V_C(t) = ε·(1 − e^(−t/τ))',
          'Descarga: V_C(t) = V₀·e^(−t/τ)',
        ]);
      }
    }
    buildControls();

    const plateCx = W * 0.48, plateCy = H * 0.52;
    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };
    const onDown = (e) => {
      if (state.mode !== 'plates') return;
      const p = getPointer(e);
      if (Math.abs(p.y - plateCy) < 80) state.dragging = true;
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const p = getPointer(e);
      const plateW = 140 + (state.area / 400) * 180;
      const frac = 1 - Math.max(0, Math.min(1, (p.x - plateCx) / plateW));
      state.dielectricIn = frac;
    };
    const onUp = () => { state.dragging = false; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let rcSample = 0;

    return {
      update(dt) {
        if (state.mode === 'rc') {
          const tau = (state.R * 1e3) * (state.C * 1e-6); // seconds
          const target = state.rcSwitch === 'charge' ? state.voltage : 0;
          state.vc += (target - state.vc) * (1 - Math.exp(-dt / Math.max(0.05, tau)));
          state.tRc += dt;
          rcSample += dt;
          if (rcSample > 0.05) {
            rcSample = 0;
            state.rcHistory.push(state.vc);
            const iNorm = Math.abs(target - state.vc) / Math.max(1, state.voltage);
            state.iHistory.push(iNorm);
            if (state.rcHistory.length > 180) { state.rcHistory.shift(); state.iHistory.shift(); }
          }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        if (state.mode === 'plates') {
          const eps0 = 8.854e-12;
          const kEff = 1 + (state.kappa - 1) * state.dielectricIn;
          const C = kEff * eps0 * (state.area * 1e-6) / (state.dist * 1e-3); // Farads
          const V = state.batteryConnected ? state.voltage : state.voltage / kEff;
          const Q = C * V;
          const U = 0.5 * C * V * V;
          const E = V / (state.dist * 1e-3);

          const plateW = 140 + (state.area / 400) * 180;
          const gapPx = 36 + state.dist * 11;
          const topY = plateCy - gapPx / 2;
          const botY = plateCy + gapPx / 2;

          // Wires & Battery
          if (state.batteryConnected) {
            const bx = plateCx - plateW / 2 - 90;
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(plateCx, topY - 8); ctx.lineTo(plateCx, topY - 45);
            ctx.lineTo(bx, topY - 45); ctx.lineTo(bx, plateCy - 18);
            ctx.moveTo(plateCx, botY + 8); ctx.lineTo(plateCx, botY + 45);
            ctx.lineTo(bx, botY + 45); ctx.lineTo(bx, plateCy + 18);
            ctx.stroke();

            // Battery symbol
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(bx - 22, plateCy - 18); ctx.lineTo(bx + 22, plateCy - 18); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(bx - 12, plateCy + 18); ctx.lineTo(bx + 12, plateCy + 18); ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 12px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${state.voltage} V`, bx - 38, plateCy + 4);
          }

          // Electric field arrows between plates
          const nLines = Math.max(4, Math.min(12, Math.round(plateW / 28)));
          for (let i = 0; i < nLines; i++) {
            const lx = plateCx - plateW / 2 + 16 + (i / (nLines - 1)) * (plateW - 32);
            drawArrow(ctx, lx, topY + 10, lx, botY - 10, 'rgba(56, 189, 248, 0.5)', 1.8);
          }

          // Dielectric slab
          const slabX = plateCx - plateW / 2 + (1 - state.dielectricIn) * plateW;
          ctx.fillStyle = 'rgba(168, 85, 247, 0.34)';
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(slabX, topY + 9, plateW, gapPx - 18, 6);
          ctx.fill();
          ctx.stroke();

          // Dipoles inside slab
          const cols = 5;
          for (let c = 0; c < cols; c++) {
            const dx = slabX + (c + 0.5) * (plateW / cols);
            if (dx > plateCx - plateW / 2 && dx < plateCx + plateW / 2) {
              ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
              ctx.fillText('−', dx, topY + 24);
              ctx.fillStyle = '#f43f5e';
              ctx.fillText('+', dx, botY - 14);
            }
          }
          drawHandle(ctx, slabX + plateW - 14, plateCy, state.dragging, '#c084fc', 7);

          // Top (+) & Bottom (-) Plates
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath(); ctx.roundRect(plateCx - plateW / 2, topY - 10, plateW, 12, 4); ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.roundRect(plateCx - plateW / 2, botY - 2, plateW, 12, 4); ctx.fill();

          // Surface charges (+) and (-) proportional to Q
          const nCharges = Math.max(3, Math.min(14, Math.round((Q * 1e12) / 2.2)));
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          for (let i = 0; i < nCharges; i++) {
            const qx = plateCx - plateW / 2 + 12 + (i / Math.max(1, nCharges - 1)) * (plateW - 24);
            ctx.fillText('+', qx, topY - 1);
            ctx.fillText('−', qx, botY + 8);
          }

          // Stored Energy U bar on right
          const ux = W - 82, uy = 110, uh = 210;
          const uNorm = Math.min(1, (U * 1e12) / 600);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.beginPath(); ctx.roundRect(ux - 14, uy, 28, uh, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#34d399';
          ctx.fillRect(ux - 10, uy + (1 - uNorm) * (uh - 8) + 4, 20, uNorm * (uh - 8));
          ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText('Energia U', ux, uy - 10);
          ctx.fillText(`${(U * 1e12).toFixed(0)} pJ`, ux, uy + uh + 16);

          setTelemetry(telemetryEl, [
            ['Capacitância C', `${(C * 1e12).toFixed(2)} pF`],
            ['Tensão V', `${V.toFixed(2)} V`],
            ['Carga Q', `${(Q * 1e12).toFixed(1)} pC`],
            ['Campo Elétrico E', `${(E / 1000).toFixed(2)} kV/m`],
            ['Energia U', `${(U * 1e12).toFixed(1)} pJ`],
          ]);
        } else {
          // RC Circuit + live oscilloscope
          const tau = (state.R * 1e3) * (state.C * 1e-6);
          const curI = (state.rcSwitch === 'charge' ? (state.voltage - state.vc) : -state.vc) / (state.R * 1e3); // Amps
          const chargeFrac = Math.min(1, state.vc / Math.max(1, state.voltage));

          // Circuit diagram on left
          const cx = 65, cy = 70, cw = 290, ch = 220;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.6;
          ctx.strokeRect(cx, cy, cw, ch);

          // Resistor top
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx + cw / 2 - 42, cy - 14, 84, 28);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.6;
          ctx.strokeRect(cx + cw / 2 - 40, cy - 12, 80, 24);
          ctx.fillStyle = '#f59e0b';
          ctx.font = 'bold 12px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`R = ${state.R} kΩ`, cx + cw / 2, cy + 4);

          // Capacitor right
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx + cw - 20, cy + ch / 2 - 22, 40, 44);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx + cw - 24, cy + ch / 2 - 12); ctx.lineTo(cx + cw + 24, cy + ch / 2 - 12);
          ctx.moveTo(cx + cw - 24, cy + ch / 2 + 12); ctx.lineTo(cx + cw + 24, cy + ch / 2 + 12);
          ctx.stroke();

          // Glowing LED on bottom wire proportional to |i(t)|
          const iMax = state.voltage / (state.R * 1e3);
          const iGlow = Math.min(1, Math.abs(curI) / Math.max(1e-6, iMax));
          const ledX = cx + cw / 2, ledY = cy + ch;
          ctx.save();
          if (iGlow > 0.04) { ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 10 + iGlow * 28; }
          ctx.fillStyle = iGlow > 0.04 ? `rgba(251, 191, 36, ${0.25 + iGlow * 0.75})` : '#1e293b';
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(ledX, ledY, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#fbbf24'; ctx.font = '10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText('LED |i(t)|', ledX, ledY + 26);

          // Charge level bar next to capacitor
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.fillRect(cx + cw + 34, cy + 45, 22, 130);
          ctx.fillStyle = '#34d399';
          ctx.fillRect(cx + cw + 36, cy + 45 + (1 - chargeFrac) * 128, 18, chargeFrac * 128);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.fillText(`${Math.round(chargeFrac * 100)}%`, cx + cw + 45, cy + 36);

          // Live Oscilloscope on right
          const gx = 435, gy = 60, gw = W - gx - 40, gh = H - 125;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(gx, gy, gw, gh, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#cbd5e1';
          ctx.font = '600 12px Inter, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(`Osciloscópio — V_C(t) [ciano] & |i(t)| [âmbar]  (τ = ${tau.toFixed(2)} s)`, gx + 14, gy + 22);

          // 63.2% reference line
          const y63 = gy + gh - 20 - 0.632 * (gh - 55);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(gx + 12, y63); ctx.lineTo(gx + gw - 12, y63);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#fbbf24';
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.fillText('63,2% (1τ)', gx + gw - 74, y63 - 5);

          if (state.rcHistory.length > 1) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            state.rcHistory.forEach((v, i) => {
              const px = gx + 12 + (i / 179) * (gw - 24);
              const py = gy + gh - 20 - (v / Math.max(1, state.voltage)) * (gh - 55);
              if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            });
            ctx.stroke();

            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            state.iHistory.forEach((inorm, i) => {
              const px = gx + 12 + (i / 179) * (gw - 24);
              const py = gy + gh - 20 - inorm * (gh - 55);
              if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            });
            ctx.stroke();
          }

          setTelemetry(telemetryEl, [
            ['Constante τ = RC', `${tau.toFixed(2)} s`],
            ['Tensão V_C(t)', `${state.vc.toFixed(2)} V`],
            ['Corrente i(t)', `${(curI * 1000).toFixed(2)} mA`],
            ['Carga atual', `${(chargeFrac * 100).toFixed(1)}%`],
            ['Energia U', `${(0.5 * state.C * 1e-6 * state.vc * state.vc * 1000).toFixed(2)} mJ`],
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
