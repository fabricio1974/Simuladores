import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';
import { drawGraduatedAxes } from '../charts.js';

export const heatEngineSim = {
  id: 'heat-engine',
  year: 2,
  yearLabel: '2º Ano • Termodinâmica',
  cap: 'Cap. 9 — Máquinas Térmicas (Carnot, Otto, Diesel, Rankine e Newcomen)',
  title: 'Máquinas Térmicas Reais e Ciclos (P×V e T×S)',
  desc: 'Compare o funcionamento mecânico e os diagramas P×V / T×S das grandes máquinas térmicas da história: Carnot, Motor Otto, Motor Diesel, Turbina Rankine e Máquina de Newcomen.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;

    const state = {
      engine: 'otto', // 'carnot' | 'otto' | 'diesel' | 'rankine' | 'newcomen'
      chartType: 'PV', // 'PV' | 'TS'
      tHot: 650, // K
      tCold: 300, // K
      compRatio: 8, // compression ratio r
      playing: true,
      phase: 0, // 0..4 cycle stroke
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };
    actionsEl.append(btnPlay);

    addButtonGroup(controlsEl, {
      label: 'Máquina Térmica / Ciclo',
      value: state.engine,
      columns: 2,
      options: [
        { value: 'carnot', label: 'Carnot (Ideal)' },
        { value: 'otto', label: '🔥 Otto (4 Tempos)' },
        { value: 'diesel', label: '🚛 Diesel' },
        { value: 'rankine', label: '⚡ Rankine (Vapor)' },
        { value: 'newcomen', label: '🏛️ Newcomen (1712)' },
      ],
      onChange: (v) => { state.engine = v; },
    });
    addButtonGroup(controlsEl, {
      label: 'Diagrama Termodinâmico',
      value: state.chartType,
      columns: 2,
      options: [{ value: 'PV', label: 'Diagrama P × V' }, { value: 'TS', label: 'Diagrama T × S' }],
      onChange: (v) => { state.chartType = v; },
    });
    addSlider(controlsEl, { label: 'Fonte Quente (T_Q)', min: 450, max: 1200, step: 25, value: state.tHot, unit: ' K', onChange: (v) => { state.tHot = v; } });
    addSlider(controlsEl, { label: 'Fonte Fria (T_F)', min: 250, max: 420, step: 10, value: state.tCold, unit: ' K', onChange: (v) => { state.tCold = v; } });
    addSlider(controlsEl, { label: 'Taxa de Compressão (r)', min: 4, max: 18, step: 1, value: state.compRatio, format: (v) => `${v}:1`, onChange: (v) => { state.compRatio = v; } });
    addFormulaBox(controlsEl, [
      { tex: '\\eta_{\\text{Carnot}} = 1 - \\frac{T_F}{T_Q} \\quad|\\quad W = \\oint P\\,dV' },
      { tex: '\\eta_{\\text{Otto}} = 1 - \\frac{1}{r^{\\gamma - 1}}' },
    ]);

    function getCyclePoints(engine, type) {
      const pts = [];
      const steps = 20;
      if (type === 'TS') {
        if (engine === 'carnot') {
          // Rectangle in T-S!
          for (let i = 0; i < steps; i++) pts.push({ x: 2 + (i / steps) * 6, y: state.tHot });
          for (let i = 0; i < steps; i++) pts.push({ x: 8, y: state.tHot - (i / steps) * (state.tHot - state.tCold) });
          for (let i = 0; i < steps; i++) pts.push({ x: 8 - (i / steps) * 6, y: state.tCold });
          for (let i = 0; i < steps; i++) pts.push({ x: 2, y: state.tCold + (i / steps) * (state.tHot - state.tCold) });
        } else {
          // Generalized dome/loop in T-S for Otto/Diesel/Rankine/Newcomen
          for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 2 + u * 2.5, y: state.tCold + u * (state.tHot - state.tCold) }); }
          for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 4.5 + u * 3.5, y: state.tHot - (engine === 'rankine' ? 0 : u * 45) }); }
          for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 8, y: state.tHot - (engine === 'rankine' ? 0 : 45) - u * (state.tHot - state.tCold - (engine === 'rankine' ? 0 : 45)) }); }
          for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 8 - u * 6, y: state.tCold }); }
        }
        return pts;
      }
      // P-V cycles (V in [1, 10], P in [1, 12])
      if (engine === 'otto') {
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 9 - u * 6.5; pts.push({ x: V, y: 1.2 * Math.pow(9 / V, 1.35) }); }
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 2.5, y: 6.9 + u * 4.5 }); } // Spark isochoric!
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 2.5 + u * 6.5; pts.push({ x: V, y: 11.4 * Math.pow(2.5 / V, 1.35) }); }
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 9, y: 2.0 - u * 0.8 }); }
      } else if (engine === 'diesel') {
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 9 - u * 7.0; pts.push({ x: V, y: 1.1 * Math.pow(9 / V, 1.4) }); }
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 2.0 + u * 2.4, y: 9.1 }); } // Isobaric fuel injection!
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 4.4 + u * 4.6; pts.push({ x: V, y: 9.1 * Math.pow(4.4 / V, 1.4) }); }
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 9, y: 3.3 - u * 2.2 }); }
      } else if (engine === 'rankine') {
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 1.6, y: 1.2 + u * 8.5 }); } // Pump
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 1.6 + u * 4.2, y: 9.7 }); } // Boiler isobaric
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 5.8 + u * 3.2; pts.push({ x: V, y: 9.7 * Math.pow(5.8 / V, 2.2) }); } // Turbine
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 9 - u * 7.4, y: 1.2 }); } // Condenser
      } else if (engine === 'newcomen') {
        // Atmospheric rectangular steam-vacuum cycle!
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 2 + u * 6.5, y: 4.2 }); } // Steam fill (1 atm)
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 8.5, y: 4.2 - u * 2.8 }); } // Cold water spray -> vacuum!
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 8.5 - u * 6.5, y: 1.4 }); } // Atmospheric push down
        for (let i = 0; i < steps; i++) { const u = i / steps; pts.push({ x: 2, y: 1.4 + u * 2.8 }); }
      } else {
        // Carnot
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 2.2 + u * 3.3; pts.push({ x: V, y: 21 / V }); }
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 5.5 + u * 3.5; pts.push({ x: V, y: 3.8 * Math.pow(5.5 / V, 1.4) }); }
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 9.0 - u * 4.5; pts.push({ x: V, y: 17 / V }); }
        for (let i = 0; i < steps; i++) { const u = i / steps; const V = 4.5 - u * 2.3; pts.push({ x: V, y: 3.77 * Math.pow(4.5 / V, 1.4) }); }
      }
      return pts;
    }

    return {
      update(dt) {
        if (state.playing) state.phase = (state.phase + dt * 0.85) % 4;
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 38);

        // Left side: Realistic Mechanical Machine Animation
        const mx = 175, my = 250;
        const stroke = Math.floor(state.phase); // 0, 1, 2, 3
        const frac = state.phase - stroke;

        if (state.engine === 'rankine') {
          // Steam Power Plant (Boiler -> Turbine -> Condenser -> Pump)
          const nodes = [
            { x: 95, y: 145, lbl: 'Caldeira 🔥', col: '#ef4444' },
            { x: 255, y: 145, lbl: 'Turbina ⚡', col: '#f59e0b' },
            { x: 255, y: 340, lbl: 'Condensador ❄️', col: '#38bdf8' },
            { x: 95, y: 340, lbl: 'Bomba ⚙️', col: '#34d399' },
          ];
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 5;
          ctx.strokeRect(95, 145, 160, 195);
          nodes.forEach((n, idx) => {
            ctx.fillStyle = stroke === idx ? n.col : 'rgba(15, 23, 42, 0.9)';
            ctx.strokeStyle = n.col; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(n.x - 52, n.y - 26, 104, 52, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(n.lbl, n.x, n.y + 4);
          });
          // Spinning turbine rotor
          ctx.save(); ctx.translate(255, 198); ctx.rotate(state.phase * 5);
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
          for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke(); }
          ctx.restore();
        } else if (state.engine === 'newcomen') {
          // Historic Newcomen Atmospheric Engine with rocking beam!
          const pistY = 235 + Math.sin(state.phase * Math.PI * 0.5) * 48;
          const beamAng = (pistY - 235) * 0.005;
          // Rocking beam
          ctx.save(); ctx.translate(185, 118); ctx.rotate(-beamAng);
          ctx.strokeStyle = '#a16207'; ctx.lineWidth = 10; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-95, 0); ctx.lineTo(95, 0); ctx.stroke();
          ctx.restore();
          // Vertical Steam Cylinder
          ctx.fillStyle = stroke === 1 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(249, 115, 22, 0.25)';
          ctx.fillRect(62, pistY, 64, 345 - pistY);
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3.5;
          ctx.strokeRect(62, 175, 64, 170);
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(64, pistY - 12, 60, 12);
          ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(stroke === 1 ? '💧 Jato frio → Vácuo!' : '♨️ Vapor / Pressão Atm', 165, 390);
        } else {
          // Piston-Cylinder Engine (Carnot, Otto, Diesel)
          const pistOff = stroke === 0 ? (1 - frac) * 95 : stroke === 1 ? 0 : stroke === 2 ? frac * 95 : 95;
          const topY = 125, cylH = 190, py = topY + 26 + pistOff;
          // Combustion chamber color (flash on ignition!)
          const isIgnite = (state.engine === 'otto' || state.engine === 'diesel') && stroke === 1;
          ctx.fillStyle = isIgnite ? 'rgba(249, 115, 22, 0.72)' : stroke === 2 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(56, 189, 248, 0.22)';
          ctx.fillRect(mx - 58, topY, 116, py - topY);
          // Cylinder walls
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
          ctx.strokeRect(mx - 58, topY, 116, cylH);
          // Spark plug / fuel injector at top
          ctx.fillStyle = isIgnite ? '#fef08a' : '#64748b';
          ctx.fillRect(mx - 6, topY - 18, 12, 22);
          if (isIgnite) {
            ctx.fillStyle = '#fef08a'; ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(state.engine === 'otto' ? '⚡' : '💨🔥', mx, topY + 22);
          }
          // Piston + connecting rod + rotating crankshaft
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(mx - 55, py, 110, 22);
          const crankX = mx + Math.sin(state.phase * Math.PI * 0.5) * 32;
          const crankY = 390 - Math.cos(state.phase * Math.PI * 0.5) * 32;
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(mx, py + 22); ctx.lineTo(crankX, crankY); ctx.stroke();
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(mx, 390, 34, 0, Math.PI * 2); ctx.stroke();
        }

        // Right side: Graduated P×V or T×S Cycle Diagram!
        const pts = getCyclePoints(state.engine, state.chartType);
        const isPV = state.chartType === 'PV';
        const { px, py } = drawGraduatedAxes(ctx, {
          x: 345, y: 42, w: W - 372, h: H - 84,
          xLabel: isPV ? 'Volume V (L)' : 'Entropia S (kJ/K)',
          yLabel: isPV ? 'Pressão P (atm) — Área = Trabalho W' : 'Temperatura T (K)',
          xMin: 0, xMax: 10, yMin: isPV ? 0 : 200, yMax: isPV ? 13 : Math.max(1300, state.tHot + 120),
          xTicks: 5, yTicks: 5,
        });

        // Fill enclosed Work area
        ctx.fillStyle = 'rgba(52, 211, 153, 0.20)';
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y))));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Moving state dot along cycle
        const idx = Math.floor((state.phase / 4) * pts.length) % pts.length;
        const cur = pts[idx];
        ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px(cur.x), py(cur.y), 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        const etaCarnot = Math.max(0, 1 - state.tCold / state.tHot);
        const etaReal = state.engine === 'carnot' ? etaCarnot
          : state.engine === 'otto' ? 1 - Math.pow(1 / state.compRatio, 0.4)
          : state.engine === 'diesel' ? Math.min(0.62, etaCarnot * 0.72)
          : state.engine === 'rankine' ? etaCarnot * 0.65
          : 0.02; // Historic Newcomen ~2%!

        setTelemetry(telemetryEl, [
          ['Máquina / Ciclo', state.engine.toUpperCase()],
          ['Rendimento η', `${(etaReal * 100).toFixed(1)}%`],
          ['Limite de Carnot', `${(etaCarnot * 100).toFixed(1)}%`],
          ['Etapa do Ciclo', `${stroke + 1} / 4`],
        ]);
      },
      destroy() {},
    };
  },
};
