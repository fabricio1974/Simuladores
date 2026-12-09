import { addSlider, addButtonGroup, addSelect, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';
import { createCamera3D } from '../engine3d.js';

const MATERIALS = {
  al: { name: 'Alumínio', alpha: 23e-6, color: '#94a3b8' },
  cu: { name: 'Cobre', alpha: 17e-6, color: '#ea580c' },
  fe: { name: 'Ferro / Aço', alpha: 12e-6, color: '#64748b' },
  glass: { name: 'Vidro Comum', alpha: 9e-6, color: '#38bdf8' },
};

export const thermalExpansionSim = {
  id: 'thermal-expansion',
  year: 2,
  yearLabel: '2º Ano • Termologia 3D',
  cap: 'Caps. 2 e 3 — Termometria, Dilatação 2D/3D e Termostato',
  title: 'Dilatação Térmica (Chapa, Cubo 3D e Ferro de Passar)',
  desc: 'Aqueça ou resfrie chapas com furo, visualize a dilatação volumétrica em 3D e explore o circuito completo de um ferro de passar roupas com termostato bimetálico.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;

    const state = {
      mode: 'cube3d', // 'plate' | 'cube3d' | 'iron' | 'scales'
      mat: 'cu',
      tempC: 20,
      targetTemp: 20,
      ironSetC: 140, // Thermostat cutoff temp
      ironAuto: true,
      heating: 0, // +1 heating, -1 cooling, 0 idle
    };

    const cam = createCamera3D(canvas, { rotX: 0.42, rotY: 0.55, autoSpin: 0.16, canDrag: () => state.mode === 'cube3d' });

    // Dedicated Heat / Cool buttons requested by user!
    const btnHeat = document.createElement('button');
    btnHeat.className = 'btn btn-primary';
    btnHeat.textContent = '🔥 Aquecer (+40°C)';
    btnHeat.onclick = () => { state.targetTemp = Math.min(450, state.targetTemp + 40); state.ironAuto = false; };

    const btnCool = document.createElement('button');
    btnCool.className = 'btn';
    btnCool.textContent = '❄️ Resfriar (−40°C)';
    btnCool.onclick = () => { state.targetTemp = Math.max(-80, state.targetTemp - 40); state.ironAuto = false; };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ 20°C';
    btnReset.onclick = () => { state.targetTemp = 20; state.tempC = 20; state.ironAuto = true; };
    actionsEl.append(btnHeat, btnCool, btnReset);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Experimento',
      value: state.mode,
      columns: 2,
      options: [
        { value: 'plate', label: 'Chapa c/ Furo (2D)' },
        { value: 'cube3d', label: 'Cubo 3D (Volum.)' },
        { value: 'iron', label: '🔌 Ferro de Passar' },
        { value: 'scales', label: '🌡️ Escalas (°C/°F/K)' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'plate' || state.mode === 'cube3d') {
        addSelect(dynWrap, {
          label: 'Material',
          value: state.mat,
          options: Object.entries(MATERIALS).map(([k, m]) => ({ value: k, label: `${m.name} (α = ${(m.alpha * 1e6).toFixed(0)}×10⁻⁶ /°C)` })),
          onChange: (v) => { state.mat = v; },
        });
        addSlider(dynWrap, { label: 'Temperatura (T)', min: -80, max: 450, step: 5, value: Math.round(state.targetTemp), unit: ' °C', onChange: (v) => { state.targetTemp = v; } });
        addFormulaBox(dynWrap, [
          { tex: '\\Delta L = L_0 \\cdot \\alpha \\cdot \\Delta T \\quad|\\quad \\Delta A = A_0 \\cdot (2\\alpha) \\cdot \\Delta T' },
          { tex: '\\Delta V = V_0 \\cdot \\gamma \\cdot \\Delta T \\quad (\\gamma = 3\\alpha)' },
        ]);
      } else if (state.mode === 'iron') {
        addSlider(dynWrap, { label: 'Seletor do Termostato (Corte)', min: 80, max: 240, step: 10, value: state.ironSetC, unit: ' °C', onChange: (v) => { state.ironSetC = v; state.ironAuto = true; } });
        addFormulaBox(dynWrap, [
          { tex: '\\alpha_{\\text{latão}} > \\alpha_{\\text{aço}} \\Rightarrow \\text{lâmina curva e abre o circuito!}' },
          'Quando resfria abaixo do ajuste, a lâmina endireita e religa a resistência automaticamente.',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Temperatura (°C)', min: -100, max: 200, step: 1, value: Math.round(state.targetTemp), unit: ' °C', onChange: (v) => { state.targetTemp = v; } });
        addFormulaBox(dynWrap, [
          { tex: '\\frac{T_C}{5} = \\frac{T_F - 32}{9} = \\frac{T_K - 273{,}15}{5}' },
        ]);
      }
    }
    buildControls();

    function drawCubeWire(half, cx, cy, col, lw, dashed = false) {
      const verts = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        verts.push(cam.project(sx * half, sy * half, sz * half, cx, cy, 1));
      }
      const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      if (dashed) ctx.setLineDash([5, 4]);
      for (const [a, b] of edges) {
        ctx.beginPath(); ctx.moveTo(verts[a].sx, verts[a].sy); ctx.lineTo(verts[b].sx, verts[b].sy); ctx.stroke();
      }
      ctx.restore();
    }

    return {
      update(dt) {
        if (state.mode === 'cube3d') cam.update(dt, true);
        if (state.mode === 'iron' && state.ironAuto) {
          // Automatic thermostat cycling around ironSetC!
          const closed = state.tempC < state.ironSetC;
          if (closed) state.tempC += 28 * dt;
          else state.tempC -= 18 * dt;
          state.targetTemp = state.tempC;
        } else {
          state.tempC += (state.targetTemp - state.tempC) * Math.min(1, dt * 5);
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 38);
        const cx = W * 0.5, cy = H * 0.52;
        const m = MATERIALS[state.mat];
        const dT = state.tempC - 20;
        const visualScale = 1 + dT * m.alpha * 38; // visually exaggerated so students clearly see expansion

        if (state.mode === 'plate') {
          // Clean plate with circular hole — NO yellow banner text!
          const baseW = 230, baseH = 175, baseR = 44;
          // Original dashed outline
          ctx.save();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.6;
          ctx.strokeRect(cx - baseW / 2, cy - baseH / 2, baseW, baseH);
          ctx.beginPath(); ctx.arc(cx, cy, baseR, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();

          // Expanded plate with hole
          const pw = baseW * visualScale, ph = baseH * visualScale, pr = baseR * visualScale;
          ctx.save();
          ctx.fillStyle = dT > 5 ? 'rgba(234, 88, 12, 0.65)' : dT < -5 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(148, 163, 184, 0.55)';
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.rect(cx - pw / 2, cy - ph / 2, pw, ph);
          ctx.arc(cx, cy, pr, 0, Math.PI * 2, true);
          ctx.fill('evenodd');
          ctx.stroke();
          ctx.restore();

          // Visual flame / ice icon below plate
          if (dT > 15) {
            ctx.fillStyle = '#f97316'; ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🔥🔥🔥', cx, cy + ph / 2 + 34);
          } else if (dT < -10) {
            ctx.fillStyle = '#38bdf8'; ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('❄️❄️❄️', cx, cy + ph / 2 + 34);
          }

          const dAPct = 2 * m.alpha * dT * 100;
          setTelemetry(telemetryEl, [
            ['Temperatura T', `${state.tempC.toFixed(1)} °C (ΔT = ${dT >= 0 ? '+' : ''}${dT.toFixed(1)} °C)`],
            ['Material', m.name],
            ['Variação de Área ΔA/A₀', `${dAPct >= 0 ? '+' : ''}${dAPct.toFixed(3)}%`],
            ['Furo Central', dT > 0 ? 'Aumentou junto com a chapa ✓' : dT < 0 ? 'Diminuiu junto com a chapa ✓' : 'Original'],
          ]);
        } else if (state.mode === 'cube3d') {
          const baseHalf = 82;
          const curHalf = baseHalf * visualScale;
          drawCubeWire(baseHalf, cx, cy, 'rgba(148, 163, 184, 0.45)', 1.5, true);
          drawCubeWire(curHalf, cx, cy, dT >= 0 ? '#f97316' : '#38bdf8', 3.2, false);

          const dVPct = 3 * m.alpha * dT * 100;
          setTelemetry(telemetryEl, [
            ['Temperatura T', `${state.tempC.toFixed(1)} °C`],
            ['Material (γ = 3α)', `${m.name} (${(3 * m.alpha * 1e6).toFixed(0)}×10⁻⁶ /°C)`],
            ['Variação Volume ΔV/V₀', `${dVPct >= 0 ? '+' : ''}${dVPct.toFixed(3)}%`],
            ['Interação', 'Arraste para girar o cubo em 3D'],
          ]);
        } else if (state.mode === 'iron') {
          // Complete Clothes Iron Circuit with Bimetallic Thermostat!
          const closed = state.tempC < state.ironSetC;
          const bend = Math.max(0, (state.tempC - 40) / 140) * 32;

          // Circuit outer loop
          const lx = 110, rx = W - 110, ty = 95, by = H - 85;
          ctx.strokeStyle = closed ? '#f59e0b' : '#475569';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(lx, by); ctx.lineTo(lx, ty); ctx.lineTo(cx - 110, ty);
          ctx.moveTo(cx + 110, ty); ctx.lineTo(rx, ty); ctx.lineTo(rx, by); ctx.lineTo(lx, by);
          ctx.stroke();

          // Power outlet (left)
          ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(lx - 42, (ty + by) / 2 - 34, 84, 68, 10); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText('Tomada', lx, (ty + by) / 2 - 6);
          ctx.fillText('127V CA', lx, (ty + by) / 2 + 12);

          // Pilot lamp (right)
          const lampY = (ty + by) / 2;
          ctx.save();
          if (closed) { ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 24; }
          ctx.fillStyle = closed ? '#f43f5e' : '#1e293b';
          ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(rx, lampY, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#e2e8f0'; ctx.font = '10px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(closed ? 'Luz Piloto: ON' : 'Luz Piloto: OFF', rx, lampY + 38);

          // Heating element (bottom iron soleplate)
          ctx.save();
          if (closed) { ctx.shadowColor = '#f97316'; ctx.shadowBlur = 26; }
          ctx.strokeStyle = closed ? '#f97316' : '#64748b';
          ctx.lineWidth = 6;
          ctx.beginPath();
          for (let i = 0; i <= 14; i++) {
            const x = cx - 140 + (i / 14) * 280;
            const y = by + (i % 2 === 0 ? -12 : 12);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#fed7aa'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Resistência Elétrica (Base do Ferro)', cx, by + 32);

          // Bimetallic strip thermostat at top!
          const bx0 = cx - 110, bx1 = cx + 100;
          // Contact screw on right
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath(); ctx.arc(bx1, ty, 7, 0, Math.PI * 2); ctx.fill();
          // Bimetallic strip curving UPWARD when hot (opening contact!)
          const tipY = ty - Math.max(0, bend - (state.ironSetC - 40) / 140 * 32 + (closed ? 0 : 18));
          // Steel top layer
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(bx0, ty - 3); ctx.quadraticCurveTo(cx, ty - 3 - bend * 0.5, bx1 - 6, tipY - 3); ctx.stroke();
          // Brass bottom layer (expands more!)
          ctx.strokeStyle = '#eab308'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(bx0, ty + 3); ctx.quadraticCurveTo(cx, ty + 3 - bend * 0.5, bx1 - 6, tipY + 3); ctx.stroke();

          ctx.fillStyle = closed ? '#34d399' : '#f43f5e';
          ctx.font = 'bold 13px Space Grotesk, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(closed ? '⚡ CIRCUITO FECHADO — AQUECENDO A BASE' : '🔓 TERMOSTATO ABERTO — CONTATO INTERROMPIDO!', cx, 52);

          setTelemetry(telemetryEl, [
            ['Temp. da Base', `${state.tempC.toFixed(1)} °C`],
            ['Ajuste do Termostato', `${state.ironSetC} °C`],
            ['Estado do Circuito', closed ? 'Fechado (Aquecendo)' : 'Aberto (Desligado)'],
          ]);
        } else {
          // 3 Thermometers (°C, °F, K)
          const tC = state.tempC, tF = tC * 1.8 + 32, tK = tC + 273.15;
          const cols = [
            { x: W * 0.25, lbl: 'Celsius (°C)', val: `${tC.toFixed(1)} °C`, frac: (tC + 100) / 300, c: '#38bdf8' },
            { x: W * 0.50, lbl: 'Fahrenheit (°F)', val: `${tF.toFixed(1)} °F`, frac: (tC + 100) / 300, c: '#f59e0b' },
            { x: W * 0.75, lbl: 'Kelvin (K)', val: `${tK.toFixed(1)} K`, frac: (tC + 100) / 300, c: '#a855f7' },
          ];
          cols.forEach((th) => {
            const topY = 95, botY = H - 105, h = botY - topY;
            const fillH = Math.max(8, Math.min(h, th.frac * h));
            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(th.x - 14, topY, 28, h, 14); ctx.fill(); ctx.stroke();
            ctx.fillStyle = th.c;
            ctx.fillRect(th.x - 9, botY - fillH, 18, fillH);
            ctx.beginPath(); ctx.arc(th.x, botY + 12, 20, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px JetBrains Mono, monospace'; ctx.textAlign = 'center';
            ctx.fillText(th.lbl, th.x, topY - 18);
            ctx.fillText(th.val, th.x, botY + 52);
          });
          setTelemetry(telemetryEl, [
            ['Celsius', `${tC.toFixed(1)} °C`],
            ['Fahrenheit', `${tF.toFixed(1)} °F`],
            ['Kelvin', `${tK.toFixed(2)} K`],
          ]);
        }
      },
      destroy() {
        cam.destroy();
      },
    };
  },
};
