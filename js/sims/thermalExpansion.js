import { addSlider, addSelect, addButtonGroup, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';

const METALS = {
  Al:    { name: 'Alumínio (α = 24×10⁻⁶ °C⁻¹)', alpha: 24e-6, col: '#94a3b8', stroke: '#e2e8f0' },
  Brass: { name: 'Latão (α = 19×10⁻⁶ °C⁻¹)',    alpha: 19e-6, col: '#eab308', stroke: '#fef08a' },
  Cu:    { name: 'Cobre (α = 17×10⁻⁶ °C⁻¹)',    alpha: 17e-6, col: '#d97745', stroke: '#fdba74' },
  Steel: { name: 'Aço (α = 11×10⁻⁶ °C⁻¹)',      alpha: 11e-6, col: '#64748b', stroke: '#cbd5e1' },
  Pyrex: { name: 'Vidro Pirex (α = 3×10⁻⁶ °C⁻¹)', alpha: 3e-6, col: '#38bdf8', stroke: '#bae6fd' },
};

// Realistic water density (kg/m³) between 0°C and 10°C (maximum at 4.0°C = 1000.0 kg/m³)
function waterDensity(tc) {
  return 1000.0 - 0.0082 * Math.pow(tc - 4.0, 2);
}

export const thermalExpansionSim = {
  id: 'thermal-expansion',
  year: 2,
  yearLabel: '2º Ano • Termologia',
  cap: 'Caps. 2 e 3 — Termometria e Dilatação Térmica',
  title: 'Termometria, Dilatação, Bimetálica e Água Anômala',
  desc: 'Arraste o mercúrio nos termômetros (°C, °F, K), observe uma chapa com furo expandir com o calor, acione um alarme com Lâmina Bimetálica ou explore a Dilatação Anômala da Água a 4 °C!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'scales', // 'scales' | 'linear' | 'bimetal' | 'water'
      tempC: 25,      // -273 to 200 °C
      L0: 1.0,        // meters
      visualZoom: 100, // visual exaggeration factor (50x..400x)
      metal1: 'Al',
      metal2: 'Steel',
      waterT: 4.0,    // 0 to 10 °C
      dragging: null, // 'thermo' | 'waterGraph' | null
      thermalAction: 0,
    };

    const flameBtn = { x: 165, y: 422, r: 26 };
    const iceBtn = { x: 265, y: 422, r: 26 };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn';
    resetBtn.textContent = '↻ Temp. Ambiente (25 °C)';
    resetBtn.onclick = () => {
      state.tempC = 25;
      tSlider.setDisplayValue(25);
      state.waterT = 4.0;
      wSlider.setDisplayValue(4.0);
    };
    actionsEl.appendChild(resetBtn);

    addButtonGroup(controlsEl, {
      label: 'Fenômeno Térmico',
      columns: 2,
      value: state.mode,
      options: [
        { value: 'scales', label: '1. Escalas °C/°F/K' },
        { value: 'linear', label: '2. Barra & Furo' },
        { value: 'bimetal', label: '3. Bimetálica ⚡' },
        { value: 'water', label: '4. Água (0–10°C)' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    const tSlider = addSlider(controlsEl, {
      label: 'Temperatura (θ)',
      min: -273, max: 200, step: 1, value: state.tempC, unit: ' °C',
      onChange: (v) => { state.tempC = v; },
    });

    addSelect(controlsEl, {
      label: 'Metal 1 (Barra / Topo Bimetálica)',
      value: state.metal1,
      options: Object.entries(METALS).map(([k, m]) => ({ value: k, label: m.name })),
      onChange: (k) => { state.metal1 = k; },
    });

    addSelect(controlsEl, {
      label: 'Metal 2 (Base Bimetálica)',
      value: state.metal2,
      options: Object.entries(METALS).map(([k, m]) => ({ value: k, label: m.name })),
      onChange: (k) => { state.metal2 = k; },
    });

    addSlider(controlsEl, {
      label: 'Comprimento Inicial (L₀)',
      min: 0.5, max: 5.0, step: 0.5, value: state.L0, unit: ' m',
      onChange: (v) => { state.L0 = v; },
    });

    addSlider(controlsEl, {
      label: 'Ampliação Visual (ΔL/Furo)',
      min: 50, max: 400, step: 25, value: state.visualZoom, unit: '×',
      onChange: (v) => { state.visualZoom = v; },
    });

    const wSlider = addSlider(controlsEl, {
      label: 'Temp. da Água Anômala (0–10°C)',
      min: 0, max: 10, step: 0.2, value: state.waterT, unit: ' °C',
      onChange: (v) => { state.waterT = v; },
    });

    addFormulaBox(controlsEl, [
      'θ_C / 5 = (θ_F − 32) / 9 = (T_K − 273) / 5',
      'ΔL = L₀·α·Δθ   |   ΔA = A₀·(2α)·Δθ',
      'Bimetálica: curva-se p/ o metal de menor α!'
    ]);

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'scales') {
        state.dragging = 'thermo';
        updateFromY(my);
      } else if (state.mode === 'bimetal') {
        if (Math.hypot(mx - flameBtn.x, my - flameBtn.y) < flameBtn.r + 8) state.thermalAction = 1;
        else if (Math.hypot(mx - iceBtn.x, my - iceBtn.y) < iceBtn.r + 8) state.thermalAction = -1;
      } else if (state.mode === 'water' && mx >= 45 && mx <= 445) {
        state.dragging = 'waterGraph';
        updateWaterFromX(mx);
      }
    };

    const updateFromY = (my) => {
      // Map y in [65..385] -> tempC in [200..-273]
      const frac = Math.max(0, Math.min(1, (385 - my) / 320));
      state.tempC = Math.round(-273 + frac * 473);
      tSlider.setDisplayValue(state.tempC);
    };

    const updateWaterFromX = (mx) => {
      const frac = Math.max(0, Math.min(1, (mx - 104) / 315));
      state.waterT = Math.round(frac * 50) / 5;
      wSlider.setDisplayValue(state.waterT);
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (state.dragging === 'thermo') updateFromY(my);
      else if (state.dragging === 'waterGraph') updateWaterFromX(mx);
    };
    const onUp = () => { state.dragging = null; state.thermalAction = 0; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      if (state.thermalAction !== 0 && state.mode === 'bimetal') {
        state.tempC = Math.max(-50, Math.min(200, state.tempC + state.thermalAction * 95 * dt));
        tSlider.setDisplayValue(Math.round(state.tempC));
      }

      const tc = state.tempC;
      const tf = tc * 1.8 + 32;
      const tk = tc + 273.15;

      if (state.mode === 'scales') {
        setTelemetry(telemetryEl, [
          ['Celsius', `${tc.toFixed(1)} °C`],
          ['Fahrenheit', `${tf.toFixed(1)} °F`],
          ['Kelvin', `${tk.toFixed(2)} K`],
          ['Marco', tc <= -270 ? '❄️ Zero Absoluto!' : Math.abs(tc) <= 1 ? '🧊 Fusão da Água' : Math.abs(tc - 37) <= 1 ? '🩺 Corpo Humano' : Math.abs(tc - 100) <= 1 ? '♨️ Ebulição da Água' : 'Arraste os termômetros!'],
        ]);
      } else if (state.mode === 'linear') {
        const m1 = METALS[state.metal1];
        const dT = tc - 20;
        const dLmm = state.L0 * m1.alpha * dT * 1000;
        const dAPct = 2 * m1.alpha * dT * 100;
        setTelemetry(telemetryEl, [
          ['Metal', m1.name.split(' ')[0]],
          ['Δθ (ref. 20°C)', `${dT >= 0 ? '+' : ''}${dT.toFixed(0)} °C`],
          ['ΔL', `${dLmm >= 0 ? '+' : ''}${dLmm.toFixed(3)} mm`],
          ['Variação Área/Furo', `${dAPct >= 0 ? '+' : ''}${dAPct.toFixed(3)}%`],
        ]);
      } else if (state.mode === 'bimetal') {
        const a1 = METALS[state.metal1].alpha;
        const a2 = METALS[state.metal2].alpha;
        const dT = tc - 20;
        const bend = (a1 - a2) * dT * 1e6; // > 0 bends down, < 0 bends up
        const alarmOn = Math.abs(bend) > 850;
        setTelemetry(telemetryEl, [
          ['Topo / Base', `${state.metal1} (${(a1 * 1e6).toFixed(0)}) / ${state.metal2} (${(a2 * 1e6).toFixed(0)})`],
          ['Temperatura', `${tc.toFixed(0)} °C`],
          ['Curvatura', Math.abs(bend) < 40 ? 'Reta' : bend > 0 ? 'Curva p/ baixo (menor α)' : 'Curva p/ cima (menor α)'],
          ['Alarme Térmico', alarmOn ? '🚨 CIRCUITO FECHADO (LIGADO!)' : 'Desligado'],
        ]);
      } else {
        const rho = waterDensity(state.waterT);
        const relVol = 1000 / rho;
        setTelemetry(telemetryEl, [
          ['Temp. Água', `${state.waterT.toFixed(1)} °C`],
          ['Densidade ρ', `${rho.toFixed(3)} kg/m³`],
          ['Volume rel.', `${relVol.toFixed(5)} L/kg`],
          ['Comportamento', state.waterT < 4 ? '⚠️ Anômalo (aquece e CONTRAI!)' : state.waterT === 4 ? '★ Densidade MÁXIMA (4 °C)!' : 'Normal (aquece e dilata)'],
        ]);
      }
    }

    function drawScales(w, h) {
      const tc = state.tempC;
      const tf = tc * 1.8 + 32;
      const tk = tc + 273.15;
      const frac = Math.max(0, Math.min(1, (tc + 273) / 473));
      const topY = 65, botY = 385, colH = 320;
      const fillY = botY - frac * colH;

      const cols = [
        { x: 205, title: 'Celsius (°C)', val: `${tc.toFixed(0)} °C`, col: '#38bdf8', ticks: [-273, 0, 37, 100, 200] },
        { x: 420, title: 'Fahrenheit (°F)', val: `${tf.toFixed(1)} °F`, col: '#fbbf24', ticks: [-459, 32, 98.6, 212, 392] },
        { x: 635, title: 'Kelvin (K)', val: `${tk.toFixed(1)} K`, col: '#a855f7', ticks: [0, 273, 310, 373, 473] },
      ];

      // Horizontal reference landmark bands across all 3 thermometers!
      const marks = [
        { c: -273, label: 'Zero Absoluto' },
        { c: 0, label: 'Fusão H₂O' },
        { c: 37, label: 'Corpo Humano' },
        { c: 100, label: 'Ebulição H₂O' },
      ];
      for (const m of marks) {
        const y = botY - ((m.c + 273) / 473) * colH;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.setLineDash([4, 5]);
        ctx.beginPath(); ctx.moveTo(118, y); ctx.lineTo(w - 50, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(m.label, 12, y + 4);
      }

      // Horizontal draggable pointer bar drawn behind tubes/ticks so numbers stay crisp
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(162, fillY); ctx.lineTo(685, fillY); ctx.stroke();
      ctx.restore();
      drawHandle(ctx, 162, fillY, state.dragging === 'thermo', '#ffffff', 7);

      // Draw 3 synced thermometers
      for (const c of cols) {
        // Glass tube & bulb
        ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.roundRect(c.x - 14, topY - 8, 28, colH + 16, 14); ctx.fill(); ctx.stroke();

        // Mercury column
        ctx.fillStyle = c.col;
        ctx.beginPath(); ctx.roundRect(c.x - 8, fillY, 16, botY - fillY + 12, 6); ctx.fill();
        ctx.beginPath(); ctx.arc(c.x, botY + 22, 22, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.8; ctx.stroke();

        ctx.fillStyle = '#e8eefc';
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.title, c.x, 36);
        ctx.fillStyle = c.col;
        ctx.font = 'bold 16px JetBrains Mono, monospace';
        ctx.fillText(c.val, c.x, botY + 66);

        // Numeric tick labels beside each thermometer tube (11px, offset clear of guide)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        const cMarks = [-273, 0, 37, 100, 200];
        cMarks.forEach((mc, idx) => {
          const ty = botY - ((mc + 273) / 473) * colH;
          ctx.beginPath(); ctx.moveTo(c.x + 14, ty); ctx.lineTo(c.x + 19, ty); ctx.stroke();
          ctx.fillText(`${c.ticks[idx]}`, c.x + 22, ty + 4);
        });
      }
    }

    function drawLinearAndHole(w, h) {
      const m1 = METALS[state.metal1];
      const dT = state.tempC - 20;
      // Clamped exaggerated visual strain controlled by visualZoom slider!
      const strain = Math.max(-0.42, Math.min(0.42, m1.alpha * dT * state.visualZoom));
      const baseLen = 360;
      const curLen = baseLen * (1 + strain);

      // 1. Top: Linear Bar Expansion with zoomed gap indicator
      const bx = 95, by = 115;
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx - 16, by - 30, 16, 84);

      // Ghost original length L0
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(bx, by, baseLen, 36);
      ctx.setLineDash([]);

      // Expanded bar
      ctx.fillStyle = m1.col;
      ctx.strokeStyle = m1.stroke;
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, curLen, 36);
      ctx.strokeRect(bx, by, curLen, 36);

      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Dilatação Linear (${m1.name.split(' ')[0]}) — Ampliação visual (${state.visualZoom}×)`, bx, by - 14);
      ctx.fillStyle = dT >= 0 ? '#f87171' : '#38bdf8';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillText(`ΔL real = ${(state.L0 * m1.alpha * dT * 1000).toFixed(3)} mm`, Math.min(w - 175, bx + curLen + 14), by + 22);

      // 2. Bottom: Metal Plate with Central Circular Hole (Hole EXPANDS with the plate!)
      const pcx = 420, pcy = 352;
      const plateS = 152 * (1 + strain);
      const holeR = 42 * (1 + strain);

      // Ghost original plate & hole
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(pcx - 152 / 2, pcy - 152 / 2, 152, 152);
      ctx.beginPath(); ctx.arc(pcx, pcy, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Actual plate with cutout hole using evenodd fill
      ctx.fillStyle = m1.col;
      ctx.strokeStyle = m1.stroke;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.rect(pcx - plateS / 2, pcy - plateS / 2, plateS, plateS);
      ctx.arc(pcx, pcy, holeR, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.strokeRect(pcx - plateS / 2, pcy - plateS / 2, plateS, plateS);
      ctx.beginPath(); ctx.arc(pcx, pcy, holeR, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chapa com Furo: ao aquecer, o FURO também AUMENTA (como se fosse feito do mesmo metal)!', pcx, 224);
    }

    function drawBimetallic(w, h) {
      const m1 = METALS[state.metal1];
      const m2 = METALS[state.metal2];
      const dT = state.tempC - 20;
      const bend = (m1.alpha - m2.alpha) * dT * 1e6; // positive -> top expands more -> curves DOWN
      const maxTipY = Math.max(-76, Math.min(76, bend * 0.088));
      const alarmOn = Math.abs(maxTipY) >= 72;

      const x0 = 155, y0 = 225, stripLen = 340;
      // Fixed wall mount
      ctx.fillStyle = '#334155';
      ctx.fillRect(x0 - 24, y0 - 65, 24, 130);

      // Draw curved bimetallic strip (2 bonded layers!)
      const drawLayer = (yOffset, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 14;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const f = i / 40;
          const x = x0 + f * stripLen;
          const y = y0 + yOffset + f * f * maxTipY;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      drawLayer(-7, m1.col);
      drawLayer(+7, m2.col);

      // Electrical Contact Pins (top & bottom at x0 + stripLen) + Alarm Bulb
      const cx = x0 + stripLen + 6;
      const pinTopY = y0 - 78, pinBotY = y0 + 78;
      ctx.fillStyle = alarmOn ? '#ef4444' : '#94a3b8';
      ctx.beginPath(); ctx.arc(cx, pinTopY, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, pinBotY, 8, 0, Math.PI * 2); ctx.fill();

      // Wire to Alarm Lamp on right
      const lx = 680, ly = 225;
      ctx.strokeStyle = alarmOn ? '#fbbf24' : '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, pinTopY); ctx.lineTo(lx, pinTopY); ctx.lineTo(lx, ly - 26);
      ctx.moveTo(cx, pinBotY); ctx.lineTo(lx, pinBotY); ctx.lineTo(lx, ly + 26);
      ctx.stroke();

      if (alarmOn) {
        const g = ctx.createRadialGradient(lx, ly, 6, lx, ly, 78);
        g.addColorStop(0, 'rgba(239, 68, 68, 0.95)');
        g.addColorStop(0.5, 'rgba(251, 191, 36, 0.45)');
        g.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(lx, ly, 78, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = alarmOn ? '#fef08a' : '#1e293b';
      ctx.strokeStyle = alarmOn ? '#ef4444' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(lx, ly, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = alarmOn ? '#7f1d1d' : '#94a3b8';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(alarmOn ? '🚨 ON' : 'OFF', lx, ly + 4);

      // Thermal touch pads (🔥 / ❄️)
      const drawPad = (btn, icon, lbl, active, col) => {
        ctx.save();
        ctx.fillStyle = active ? col : 'rgba(18, 25, 48, 0.92)';
        ctx.strokeStyle = active ? '#ffffff' : col;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(btn.x, btn.y, btn.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '20px Inter, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(icon, btn.x, btn.y);
        ctx.fillStyle = '#cbd5e1'; ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(lbl, btn.x, btn.y + btn.r + 14);
        ctx.restore();
      };
      drawPad(flameBtn, '🔥', 'Aquecer', state.thermalAction > 0, '#ef4444');
      drawPad(iceBtn, '❄️', 'Resfriar', state.thermalAction < 0, '#38bdf8');

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Lâmina Bimetálica (${state.metal1} em cima / ${state.metal2} embaixo) — Segure 🔥 ou ❄️!`, w / 2, 34);
    }

    function drawAnomalousWater(w, h) {
      // Left: Draggable Density vs Temp (0..10°C) curve peaking sharply at 4°C!
      const gx = 45, gy = 65, gw = 400, gh = 350;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 10); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Densidade da Água ρ(T) — Arraste a curva!', gx + 14, gy + 26);

      const axX = 104, axY = gy + gh - 42, plotW = 315, plotH = gh - 92;
      const mapX = (t) => axX + (t / 10) * plotW;
      const mapY = (rho) => axY - ((rho - 999.65) / 0.42) * plotH;

      // Highlight anomalous 0..4°C region
      ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
      ctx.fillRect(axX, gy + 45, mapX(4) - axX, axY - (gy + 45));

      // Numeric Y-axis grid & labels (999.7..1000.0 kg/m^3)
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      for (const rv of [999.7, 999.8, 999.9, 1000.0]) {
        const ry = mapY(rv);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(axX, ry); ctx.lineTo(axX + plotW, ry); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(rv.toFixed(1).replace('.', ','), axX - 6, ry + 4);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'left';
      ctx.fillText('ρ (kg/m³)', axX + 4, gy + 42);

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(axX, gy + 45); ctx.lineTo(axX, axY); ctx.lineTo(axX + plotW, axY); ctx.stroke();

      // Curve
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let t = 0; t <= 10; t += 0.2) {
        const px = mapX(t), py = mapY(waterDensity(t));
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Peak marker at 4°C
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mapX(4), mapY(1000)); ctx.lineTo(mapX(4), axY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Máx. ρ em 4 °C', mapX(4), mapY(1000) - 10);

      // Draggable point with touch-friendly drawHandle
      const cx = mapX(state.waterT), cy = mapY(waterDensity(state.waterT));
      drawHandle(ctx, cx, cy, state.dragging === 'waterGraph', '#fbbf24', 8);

      for (let t = 0; t <= 10; t += 2) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText(`${t}°C`, mapX(t), axY + 18);
      }

      // Right: Vertical Cross-Section of Freezing Lake preserving aquatic life!
      const lx = 480, ly = 65, lw = 325, lh = 350;
      const lakeGrad = ctx.createLinearGradient(0, ly + 60, 0, ly + lh);
      lakeGrad.addColorStop(0, 'rgba(186, 230, 253, 0.45)');
      lakeGrad.addColorStop(0.35, 'rgba(14, 165, 233, 0.42)');
      lakeGrad.addColorStop(1, 'rgba(3, 105, 161, 0.72)');
      ctx.fillStyle = lakeGrad;
      ctx.beginPath(); ctx.roundRect(lx, ly + 40, lw, lh - 40, 10); ctx.fill();

      // Ice crust on surface ONLY when waterT <= 3.8°C (above that, fully liquid lake!)
      if (state.waterT <= 3.8) {
        const iceThick = Math.max(10, (4 - state.waterT) * 12 + 10);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
        ctx.fillRect(lx, ly + 40, lw, iceThick);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('🧊 Gelo na superfície (0 °C • menos denso)', lx + lw / 2, ly + 40 + iceThick / 2 + 4);
      } else {
        ctx.fillStyle = '#bae6fd';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`💧 Superfície líquida (${state.waterT.toFixed(1)} °C — sem gelo)`, lx + lw / 2, ly + 62);
      }

      // Thermal stratification layers (adapts between winter anomaly <= 4°C and normal > 4°C!)
      const layers = state.waterT <= 4.0
        ? [
            { y: ly + 125, txt: '1 °C – 2 °C (água fria sobe)' },
            { y: ly + 205, txt: '3 °C (transição térmica)' },
            { y: ly + 295, txt: '🐟 4 °C no fundo (MAIS DENSA → vida preservada!)' },
          ]
        : [
            { y: ly + 125, txt: `${state.waterT.toFixed(1)} °C no topo (mais quente, menos densa)` },
            { y: ly + 205, txt: `${(4 + (state.waterT - 4) * 0.5).toFixed(1)} °C (camada intermediária)` },
            { y: ly + 295, txt: '🐟 4,0 °C no fundo (densidade máxima da água)' },
          ];
      ctx.fillStyle = '#e8eefc';
      ctx.font = '11px Inter, sans-serif';
      for (const lay of layers) ctx.fillText(lay.txt, lx + lw / 2, lay.y);

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.fillText(state.waterT <= 4.0 ? 'Lago no Inverno (Anomalia da Água)' : 'Lago em Estratificação Normal (> 4 °C)', lx + lw / 2, ly + 22);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      if (state.mode === 'scales') drawScales(w, h);
      else if (state.mode === 'linear') drawLinearAndHole(w, h);
      else if (state.mode === 'bimetal') drawBimetallic(w, h);
      else drawAnomalousWater(w, h);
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
