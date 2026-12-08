import { addSlider, addSelect, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

const FLUIDS = {
  water: { name: 'Água (1.000 kg/m³)', rho: 1000, col: 'rgba(14, 165, 233, 0.34)', top: '#38bdf8' },
  oil:   { name: 'Óleo (800 kg/m³)', rho: 800, col: 'rgba(234, 179, 8, 0.30)', top: '#facc15' },
  salt:  { name: 'Água Salgada (1.030 kg/m³)', rho: 1030, col: 'rgba(6, 182, 212, 0.38)', top: '#22d3ee' },
  merc:  { name: 'Mercúrio (13.600 kg/m³)', rho: 13600, col: 'rgba(148, 163, 184, 0.52)', top: '#cbd5e1' },
};

const BLOCKS = {
  wood: { name: 'Madeira (600 kg/m³)', rho: 600, col: '#b45309', stroke: '#f59e0b' },
  ice:  { name: 'Gelo (920 kg/m³)', rho: 920, col: '#bae6fd', stroke: '#e0f2fe' },
  alum: { name: 'Alumínio (2.700 kg/m³)', rho: 2700, col: '#94a3b8', stroke: '#e2e8f0' },
  iron: { name: 'Ferro (7.800 kg/m³)', rho: 7800, col: '#475569', stroke: '#94a3b8' },
  gold: { name: 'Ouro (19.300 kg/m³)', rho: 19300, col: '#eab308', stroke: '#fef08a' },
};

export const hydrostaticsSim = {
  id: 'hydrostatics',
  year: 1,
  yearLabel: '1º Ano • Hidrostática',
  cap: 'Cap. 20 — Hidrostática (Stevin, Pascal e Arquimedes)',
  title: 'Hidrostática: Empuxo, Stevin e Prensa de Pascal',
  desc: 'Mergulhe o bloco no tanque com o mouse para ver o Empuxo, o nível da água subir e o Peso Aparente; arraste o manômetro (Stevin) ou acione o êmbolo da Prensa de Pascal!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'buoyancy', // 'buoyancy' | 'pascal'
      fluidKey: 'water',
      blockKey: 'ice',
      volL: 4.0, // liters (1..10 L -> 0.001..0.010 m^3)
      g: 9.8,
      blockY: 165, // center Y
      blockVy: 0,
      blockX: 340,
      gauge: { x: 545, y: 315 },
      // Mode B: Pascal Press
      areaRatio: 6, // A2 / A1 (2..12)
      carMass: 1200, // kg
      piston1Push: 0.25, // 0..1 normalized downward push
      showVisualGuides: true,
      dragging: null, // 'block' | 'gauge' | 'piston1' | null
    };

    const tank = { x: 150, y: 150, w: 480, h: 295 };
    const baseWaterY = 235;

    const dropBtn = document.createElement('button');
    dropBtn.className = 'btn primary';
    dropBtn.textContent = '↻ Soltar Bloco Acima';
    dropBtn.onclick = () => {
      state.mode = 'buoyancy';
      modeGrp.setActive('buoyancy');
      state.blockY = 120;
      state.blockVy = 0;
    };
    actionsEl.appendChild(dropBtn);

    const modeGrp = addButtonGroup(controlsEl, {
      label: 'Experimento de Hidrostática',
      columns: 2,
      value: state.mode,
      options: [
        { value: 'buoyancy', label: 'Empuxo & Stevin' },
        { value: 'pascal', label: 'Prensa de Pascal' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addSelect(controlsEl, {
      label: 'Fluido do Tanque',
      value: state.fluidKey,
      options: Object.entries(FLUIDS).map(([k, f]) => ({ value: k, label: f.name })),
      onChange: (k) => { state.fluidKey = k; },
    });

    addSelect(controlsEl, {
      label: 'Material do Bloco',
      value: state.blockKey,
      options: Object.entries(BLOCKS).map(([k, b]) => ({ value: k, label: b.name })),
      onChange: (k) => { state.blockKey = k; },
    });

    addSlider(controlsEl, {
      label: 'Volume do Bloco (V)',
      min: 1, max: 10, step: 0.5, value: state.volL, unit: ' L',
      onChange: (v) => { state.volL = v; },
    });

    addSlider(controlsEl, {
      label: 'Razão de Áreas Pascal (A₂/A₁)',
      min: 2, max: 12, step: 1, value: state.areaRatio, unit: '×',
      onChange: (v) => { state.areaRatio = v; },
    });

    addSlider(controlsEl, {
      label: 'Carga no Êmbolo 2 (m₂)',
      min: 200, max: 2000, step: 100, value: state.carMass, unit: ' kg',
      onChange: (v) => { state.carMass = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Escala (m) e hachura V_sub',
      checked: state.showVisualGuides,
      onChange: (v) => { state.showVisualGuides = v; },
    });

    addFormulaBox(controlsEl, [
      'Arquimedes: E = ρ_f · V_sub · g',
      'Stevin: P = P_atm + ρ_f · g · h',
      'Pascal: F₁ / A₁ = F₂ / A₂   |   A₁·d₁ = A₂·d₂'
    ]);

    const getBlockSize = () => 48 + Math.cbrt(state.volL) * 18;

    const computeBuoyancy = () => {
      const fl = FLUIDS[state.fluidKey];
      const bl = BLOCKS[state.blockKey];
      const sz = getBlockSize();
      const volM3 = state.volL / 1000;
      const mass = bl.rho * volM3;
      const weight = mass * state.g;

      // Iterative exact water level rise as block submerges
      let waterY = baseWaterY;
      let subFrac = 0;
      for (let it = 0; it < 3; it++) {
        const bTop = state.blockY - sz / 2;
        const bBot = state.blockY + sz / 2;
        subFrac = Math.max(0, Math.min(1, (bBot - waterY) / sz));
        const risePx = subFrac * state.volL * 3.8;
        waterY = baseWaterY - risePx;
      }
      const vSub = volM3 * subFrac;
      const empuxo = fl.rho * vSub * state.g;
      const pAparente = Math.max(0, weight - empuxo);
      return { fl, bl, sz, mass, weight, empuxo, pAparente, subFrac, waterY };
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'buoyancy') {
        if (Math.hypot(mx - state.gauge.x, my - state.gauge.y) < 26) {
          state.dragging = 'gauge';
          return;
        }
        const sz = getBlockSize();
        if (Math.abs(mx - state.blockX) < sz / 2 + 12 && Math.abs(my - state.blockY) < sz / 2 + 12) {
          state.dragging = 'block';
          state.blockVy = 0;
        }
      } else {
        const p1Y = 160 + state.piston1Push * 135;
        if (mx >= 165 && mx <= 265 && Math.abs(my - p1Y) < 42) {
          state.dragging = 'piston1';
        }
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.dragging === 'block') {
        const sz = getBlockSize();
        state.blockX = Math.max(tank.x + sz / 2 + 10, Math.min(tank.x + tank.w - sz / 2 - 10, mx));
        state.blockY = Math.max(60, Math.min(tank.y + tank.h - sz / 2 - 4, my));
        state.blockVy = 0;
      } else if (state.dragging === 'gauge') {
        state.gauge.x = Math.max(tank.x + 18, Math.min(tank.x + tank.w - 18, mx));
        state.gauge.y = Math.max(tank.y + 10, Math.min(tank.y + tank.h - 16, my));
      } else if (state.dragging === 'piston1') {
        state.piston1Push = Math.max(0, Math.min(1, (my - 160) / 135));
      }
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      if (state.mode === 'buoyancy') {
        if (state.dragging !== 'block') {
          // 6-substep vertical integrator with fluid drag (stable even for Wood in Mercury!)
          const sub = 6;
          const hDt = dt / sub;
          for (let i = 0; i < sub; i++) {
            const b = computeBuoyancy();
            const fNet = b.weight - b.empuxo;
            const drag = (0.35 + b.subFrac * 6.5) * state.blockVy;
            const acc = Math.max(-1800, Math.min(1800, (fNet / Math.max(0.1, b.mass)) * 24)) - drag;
            state.blockVy += acc * hDt;
            state.blockY += state.blockVy * hDt;

            const floorY = tank.y + tank.h - b.sz / 2 - 4;
            if (state.blockY > floorY) {
              state.blockY = floorY;
              if (state.blockVy > 0) state.blockVy *= -0.15;
            }
            if (state.blockY < 60) { state.blockY = 60; state.blockVy = 0; }
          }
        }
        const b = computeBuoyancy();

        // Stevin pressure at gauge depth (50 px = 1 meter depth)
        const depthM = Math.max(0, (state.gauge.y - b.waterY) / 50);
        const pKPa = 101.3 + (b.fl.rho * state.g * depthM) / 1000;

        setTelemetry(telemetryEl, [
          ['ρ_bloco / ρ_fluido', `${b.bl.rho} / ${b.fl.rho} kg/m³`],
          ['Submerso', `${(b.subFrac * 100).toFixed(0)}%`],
          ['Peso (P) / Empuxo (E)', `${b.weight.toFixed(1)}N / ${b.empuxo.toFixed(1)}N`],
          ['Peso Aparente', `${b.pAparente.toFixed(1)} N`],
          ['Stevin (h=' + depthM.toFixed(2) + 'm)', `${pKPa.toFixed(1)} kPa (${(pKPa / 101.3).toFixed(2)} atm)`],
        ]);
      } else {
        const F2 = state.carMass * state.g;
        const F1 = F2 / state.areaRatio;
        const d1 = state.piston1Push * 1.2; // meters
        const d2 = d1 / state.areaRatio;
        const deltaPKPa = (F1 / 0.05) / 1000; // assuming A1 = 0.05 m^2
        setTelemetry(telemetryEl, [
          ['Razão A₂/A₁', `${state.areaRatio}×`],
          ['Força F₁ (aplicada)', `${F1.toFixed(0)} N`],
          ['Força F₂ (erguida)', `${F2.toFixed(0)} N`],
          ['Desloc. d₁ / d₂', `${(d1 * 100).toFixed(0)}cm / ${(d2 * 100).toFixed(1)}cm`],
          ['ΔP uniforme', `${deltaPKPa.toFixed(1)} kPa`],
        ]);
      }
    }

    function drawBuoyancy(w, h) {
      const b = computeBuoyancy();

      // Fluid fill inside tank
      ctx.fillStyle = b.fl.col;
      ctx.fillRect(tank.x, b.waterY, tank.w, tank.y + tank.h - b.waterY);
      ctx.strokeStyle = b.fl.top;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tank.x, b.waterY); ctx.lineTo(tank.x + tank.w, b.waterY);
      ctx.stroke();

      // Original water level marker (dashed) to show displaced volume rise!
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tank.x - 16, baseWaterY); ctx.lineTo(tank.x + 28, baseWaterY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('Nível 0', tank.x - 20, baseWaterY + 3);

      // Tank glass walls
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tank.x, tank.y - 10);
      ctx.lineTo(tank.x, tank.y + tank.h);
      ctx.lineTo(tank.x + tank.w, tank.y + tank.h);
      ctx.lineTo(tank.x + tank.w, tank.y - 10);
      ctx.stroke();

      // Graduated depth ruler (meters: 50 px = 1 m) on right tank wall
      if (state.showVisualGuides) {
        const rx = tank.x + tank.w;
        ctx.save();
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        for (let halfM = 0; halfM <= 8; halfM++) {
          const yTick = b.waterY + halfM * 25;
          if (yTick > tank.y + tank.h - 2) break;
          const isWhole = halfM % 2 === 0;
          ctx.strokeStyle = isWhole ? '#cbd5e1' : 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = isWhole ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.moveTo(rx, yTick);
          ctx.lineTo(rx + (isWhole ? 10 : 6), yTick);
          ctx.stroke();
          if (isWhole) {
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText(`${halfM / 2}m`, rx + 14, yTick + 4);
          }
        }
        ctx.restore();
      }

      // Dynamometer spring if holding the block!
      if (state.dragging === 'block') {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(state.blockX, 24);
        ctx.lineTo(state.blockX, state.blockY - b.sz / 2);
        ctx.stroke();
        ctx.fillStyle = '#121930';
        ctx.strokeStyle = '#fbbf24';
        ctx.beginPath();
        ctx.roundRect(state.blockX - 66, 12, 132, 28, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`P_ap = ${b.pAparente.toFixed(1)} N`, state.blockX, 30);
      }

      // Draggable Block
      const bLeft = state.blockX - b.sz / 2;
      const bTop = state.blockY - b.sz / 2;
      ctx.fillStyle = b.bl.col;
      ctx.strokeStyle = b.bl.stroke;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bLeft, bTop, b.sz, b.sz, 6);
      ctx.fill();
      ctx.stroke();

      // Diagonal hatching on submerged fraction V_sub
      if (state.showVisualGuides && b.subFrac > 0.02) {
        const subTop = Math.max(bTop, b.waterY);
        const subH = (bTop + b.sz) - subTop;
        if (subH > 2) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(bLeft + 2, subTop, b.sz - 4, subH - 2);
          ctx.clip();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
          ctx.lineWidth = 1.6;
          for (let d = -b.sz; d < b.sz * 2; d += 10) {
            ctx.beginPath();
            ctx.moveTo(bLeft + d, subTop + subH);
            ctx.lineTo(bLeft + d + subH, subTop);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      ctx.fillStyle = state.blockKey === 'ice' ? '#0f172a' : '#ffffff';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.bl.name.split(' ')[0], state.blockX, state.blockY - 2);
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(`${b.mass.toFixed(1)} kg`, state.blockX, state.blockY + 13);

      // Weight (P) and Buoyancy (E) vectors with crisp labels
      const maxF = Math.max(b.weight, b.empuxo, 10);
      const vecScale = 95 / maxF;
      const pEndY = state.blockY + b.weight * vecScale;
      drawArrow(ctx, state.blockX - 10, state.blockY, state.blockX - 10, pEndY, '#f87171', 3);
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`P=${b.weight.toFixed(0)}N`, state.blockX - 16, pEndY);

      if (b.empuxo > 0.5) {
        const eEndY = state.blockY - b.empuxo * vecScale;
        drawArrow(ctx, state.blockX + 10, state.blockY, state.blockX + 10, eEndY, '#38bdf8', 3);
        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'left';
        ctx.fillText(`E=${b.empuxo.toFixed(0)}N`, state.blockX + 16, eEndY);
      }

      // Draggable Stevin Pressure Gauge
      const depthM = Math.max(0, (state.gauge.y - b.waterY) / 50);
      const pKPa = 101.3 + (b.fl.rho * state.g * depthM) / 1000;
      ctx.fillStyle = '#121930';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.gauge.x, state.gauge.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('P', state.gauge.x, state.gauge.y + 4);
      ctx.fillStyle = '#e8eefc';
      ctx.fillText(`${pKPa.toFixed(1)} kPa`, state.gauge.x, state.gauge.y - 22);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`h=${depthM.toFixed(2)}m`, state.gauge.x, state.gauge.y + 28);
    }

    function drawPascal(w, h) {
      const p1X = 215, p1W = 68;
      const p2W = Math.min(260, p1W * Math.sqrt(state.areaRatio) * 1.12);
      const p2X = 560;
      const botY = 425;

      const p1Y = 160 + state.piston1Push * 135;
      const p2Lift = (state.piston1Push * 135) / state.areaRatio;
      const p2Y = 285 - p2Lift;

      // Hydraulic Fluid inside U-tube
      ctx.fillStyle = 'rgba(14, 165, 233, 0.34)';
      ctx.beginPath();
      ctx.moveTo(p1X - p1W / 2, p1Y);
      ctx.lineTo(p1X - p1W / 2, botY);
      ctx.lineTo(p2X + p2W / 2, botY);
      ctx.lineTo(p2X + p2W / 2, p2Y);
      ctx.lineTo(p2X - p2W / 2, p2Y);
      ctx.lineTo(p2X - p2W / 2, botY - 58);
      ctx.lineTo(p1X + p1W / 2, botY - 58);
      ctx.lineTo(p1X + p1W / 2, p1Y);
      ctx.closePath();
      ctx.fill();

      // U-Tube walls
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p1X - p1W / 2, 120); ctx.lineTo(p1X - p1W / 2, botY);
      ctx.lineTo(p2X + p2W / 2, botY); ctx.lineTo(p2X + p2W / 2, 120);
      ctx.moveTo(p1X + p1W / 2, 120); ctx.lineTo(p1X + p1W / 2, botY - 58);
      ctx.lineTo(p2X - p2W / 2, botY - 58); ctx.lineTo(p2X - p2W / 2, 120);
      ctx.stroke();

      // Draggable Piston 1 (Small Area A1) with touch-friendly drawHandle
      ctx.fillStyle = state.dragging === 'piston1' ? '#38bdf8' : '#fbbf24';
      ctx.fillRect(p1X - p1W / 2 + 2, p1Y - 14, p1W - 4, 14);
      drawHandle(ctx, p1X, p1Y - 7, state.dragging === 'piston1', '#fbbf24', 8);
      const F2 = state.carMass * state.g;
      const F1 = F2 / state.areaRatio;
      drawArrow(ctx, p1X, p1Y - 68, p1X, p1Y - 22, '#fbbf24', 3.5);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`F₁ = ${F1.toFixed(0)} N`, p1X, p1Y - 76);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('↕ Arraste', p1X - p1W / 2 - 10, p1Y - 3);
      ctx.textAlign = 'center';

      // Large Piston 2 + Heavy Vehicle Load (Large Area A2)
      ctx.fillStyle = '#64748b';
      ctx.fillRect(p2X - p2W / 2 + 2, p2Y - 16, p2W - 4, 16);
      // Heavy load box / stylized car
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(p2X - 78, p2Y - 74, 156, 56, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.fillText(`🚗 ${state.carMass} kg`, p2X, p2Y - 42);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText(`F₂ = ${F2.toFixed(0)} N (${state.areaRatio}× maior!)`, p2X, p2Y - 84);

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.fillText('Prensa Hidráulica (Pascal): F₁/A₁ = F₂/A₂ — Pressão ΔP transmite-se igualmente!', w / 2, 34);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      if (state.mode === 'buoyancy') drawBuoyancy(w, h);
      else drawPascal(w, h);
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
