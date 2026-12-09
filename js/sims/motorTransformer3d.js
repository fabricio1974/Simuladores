import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow } from '../ui.js';
import { createCamera3D } from '../engine3d.js';

export const motorTransformer3dSim = {
  id: 'motor-transformer-3d',
  year: 3,
  yearLabel: '3º Ano • Eletromagnetismo 3D',
  cap: 'Caps. 14 e 16 — Motor Elétrico CC 3D e Transformador CA',
  title: 'Motor Elétrico CC 3D e Transformador',
  desc: 'Observe o torque magnético girando a espira do Motor CC em 3D (teste remover o comutador!) ou altere as espiras N₁/N₂ de um transformador comparando CA vs CC.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'motor', // 'motor' | 'transformer'
      playing: true,
      // Motor
      current: 4.0,
      bField: 1.0,
      commutator: true,
      theta: 0.3,
      omega: 0,
      // Transformer
      v1: 120,
      n1: 200,
      n2: 400,
      isAC: true,
      phase: 0,
    };

    const cam = createCamera3D(canvas, { rotX: 0.38, rotY: 0.52, autoSpin: 0.12, canDrag: () => state.mode === 'motor' });

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };
    actionsEl.append(btnPlay);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Dispositivo',
      value: state.mode,
      columns: 2,
      options: [{ value: 'motor', label: 'Motor CC 3D' }, { value: 'transformer', label: 'Transformador' }],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'motor') {
        addSlider(dynWrap, { label: 'Corrente (I)', min: 0, max: 10, step: 0.5, value: state.current, unit: ' A', onChange: (v) => { state.current = v; } });
        addSlider(dynWrap, { label: 'Campo Magnético (B)', min: 0.2, max: 2.0, step: 0.1, value: state.bField, unit: ' T', onChange: (v) => { state.bField = v; } });
        addCheckbox(dynWrap, { label: 'Comutador (inverte corrente a cada ½ volta)', checked: state.commutator, onChange: (v) => { state.commutator = v; } });
        addFormulaBox(dynWrap, [
          'Força em cada lado: F = B · I · L',
          'Torque magnético: τ = B · I · A · sen(θ)',
          'Desative o comutador para ver a espira oscilar e travar!',
        ]);
      } else {
        addButtonGroup(dynWrap, {
          label: 'Tipo de Fonte',
          value: state.isAC ? 'ac' : 'dc',
          columns: 2,
          options: [{ value: 'ac', label: 'Alternada (CA)' }, { value: 'dc', label: 'Contínua (CC)' }],
          onChange: (v) => { state.isAC = v === 'ac'; },
        });
        addSlider(dynWrap, { label: 'Tensão Primária (V₁)', min: 20, max: 240, step: 10, value: state.v1, unit: ' V', onChange: (v) => { state.v1 = v; } });
        addSlider(dynWrap, { label: 'Espiras Primário (N₁)', min: 50, max: 500, step: 50, value: state.n1, onChange: (v) => { state.n1 = v; } });
        addSlider(dynWrap, { label: 'Espiras Secundário (N₂)', min: 50, max: 1000, step: 50, value: state.n2, onChange: (v) => { state.n2 = v; } });
        addFormulaBox(dynWrap, [
          'Transformador ideal: V₂ / V₁ = N₂ / N₁ = I₁ / I₂',
          'Só funciona em CA, pois exige variação de fluxo (ΔΦ/Δt ≠ 0)!',
        ]);
      }
    }
    buildControls();

    return {
      update(dt) {
        if (state.mode === 'motor') {
          cam.update(dt, state.playing);
          if (!state.playing) return;
          // Commutator flips current sign every half turn so torque stays positive
          const sinT = Math.sin(state.theta);
          const commSign = state.commutator ? (sinT >= 0 ? 1 : -1) : 1;
          const torque = state.current * state.bField * sinT * commSign;
          state.omega += (torque * 1.8 - state.omega * 0.9) * dt;
          state.theta += state.omega * dt;
        } else {
          if (state.playing) state.phase += dt * 5;
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.52;

        if (state.mode === 'motor') {
          // Magnet poles N (left) and S (right)
          const pN = cam.project(-185, 0, 0, cx, cy, 1);
          const pS = cam.project(185, 0, 0, cx, cy, 1);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.75)';
          ctx.beginPath(); ctx.roundRect(pN.sx - 28, pN.sy - 55, 56, 110, 8); ctx.fill();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
          ctx.beginPath(); ctx.roundRect(pS.sx - 28, pS.sy - 55, 56, 110, 8); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Space Grotesk, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('N', pN.sx, pN.sy + 7);
          ctx.fillText('S', pS.sx, pS.sy + 7);

          // B field lines N -> S
          [-45, 0, 45].forEach((zOff) => {
            const b1 = cam.project(-140, 0, zOff, cx, cy, 1);
            const b2 = cam.project(140, 0, zOff, cx, cy, 1);
            drawArrow(ctx, b1.sx, b1.sy, b2.sx, b2.sy, 'rgba(56, 189, 248, 0.35)', 1.8);
          });

          // Rotating rectangular coil around Z axis
          const w = 85, l = 115;
          const cosT = Math.cos(state.theta), sinT = Math.sin(state.theta);
          const c1 = cam.project(-w * cosT, -w * sinT, -l, cx, cy, 1);
          const c2 = cam.project(-w * cosT, -w * sinT, l, cx, cy, 1);
          const c3 = cam.project(w * cosT, w * sinT, l, cx, cy, 1);
          const c4 = cam.project(w * cosT, w * sinT, -l, cx, cy, 1);

          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(c1.sx, c1.sy); ctx.lineTo(c2.sx, c2.sy);
          ctx.lineTo(c3.sx, c3.sy); ctx.lineTo(c4.sx, c4.sy);
          ctx.closePath();
          ctx.stroke();

          // Split-ring commutator + graphite brushes at front shaft (z = l + 26)
          const pComm = cam.project(0, 0, l + 26, cx, cy, 1);
          if (state.commutator) {
            ctx.save();
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 5 * pComm.scale;
            ctx.beginPath(); ctx.arc(pComm.sx, pComm.sy, 18 * pComm.scale, state.theta + 0.2, state.theta + Math.PI - 0.2); ctx.stroke();
            ctx.strokeStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(pComm.sx, pComm.sy, 18 * pComm.scale, state.theta + Math.PI + 0.2, state.theta + Math.PI * 2 - 0.2); ctx.stroke();
            // Brushes
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(pComm.sx - 28 * pComm.scale, pComm.sy - 5, 10, 10);
            ctx.fillRect(pComm.sx + 18 * pComm.scale, pComm.sy - 5, 10, 10);
            ctx.restore();
          }

          // Magnetic force arrows on left & right sides
          if (state.current > 0.2) {
            const commSign = state.commutator ? (Math.sin(state.theta) >= 0 ? 1 : -1) : 1;
            const fLen = state.current * state.bField * 7 * commSign;
            const mL = cam.project(-w * cosT, -w * sinT, 0, cx, cy, 1);
            const mL2 = cam.project(-w * cosT, -w * sinT - fLen, 0, cx, cy, 1);
            const mR = cam.project(w * cosT, w * sinT, 0, cx, cy, 1);
            const mR2 = cam.project(w * cosT, w * sinT + fLen, 0, cx, cy, 1);
            drawArrow(ctx, mL.sx, mL.sy, mL2.sx, mL2.sy, '#34d399', 3.2);
            drawArrow(ctx, mR.sx, mR.sy, mR2.sx, mR2.sy, '#34d399', 3.2);
          }

          const rpm = Math.abs(state.omega) * 60 / (2 * Math.PI);
          const tauNow = Math.abs(state.current * state.bField * 0.04 * Math.sin(state.theta));
          setTelemetry(telemetryEl, [
            ['Rotação', `${rpm.toFixed(0)} RPM`],
            ['Torque instantâneo', `${tauNow.toFixed(3)} N·m`],
            ['Comutador', state.commutator ? 'Ativo (giro contínuo)' : 'Removido (trava!)'],
            ['Corrente × Campo', `${state.current.toFixed(1)} A × ${state.bField.toFixed(1)} T`],
          ]);
        } else {
          // Transformer diagram
          const v2 = state.isAC ? state.v1 * (state.n2 / state.n1) : 0;
          const fluxPulse = state.isAC ? Math.sin(state.phase) : 0;

          // Iron core rectangle with hole
          const rx = W * 0.28, ry = 120, rw = W * 0.44, rh = 270;
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 14); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#070b17';
          ctx.beginPath(); ctx.roundRect(rx + 56, ry + 56, rw - 112, rh - 112, 8); ctx.fill(); ctx.stroke();

          // Magnetic flux lines pulsing inside core
          ctx.strokeStyle = state.isAC ? `rgba(56, 189, 248, ${0.25 + Math.abs(fluxPulse) * 0.65})` : 'rgba(148, 163, 184, 0.2)';
          ctx.lineWidth = 3;
          ctx.setLineDash([12, 10]);
          ctx.lineDashOffset = state.isAC ? -state.phase * 18 : 0;
          ctx.strokeRect(rx + 28, ry + 28, rw - 56, rh - 56);
          ctx.setLineDash([]);

          // Primary coil (left)
          const pTurns = Math.min(12, Math.max(3, Math.round(state.n1 / 45)));
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 4;
          for (let i = 0; i < pTurns; i++) {
            const y = ry + 62 + (i / Math.max(1, pTurns - 1)) * (rh - 124);
            ctx.beginPath(); ctx.moveTo(rx - 10, y); ctx.lineTo(rx + 66, y); ctx.stroke();
          }

          // Secondary coil (right)
          const sTurns = Math.min(16, Math.max(3, Math.round(state.n2 / 60)));
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 4;
          for (let i = 0; i < sTurns; i++) {
            const y = ry + 62 + (i / Math.max(1, sTurns - 1)) * (rh - 124);
            ctx.beginPath(); ctx.moveTo(rx + rw - 66, y); ctx.lineTo(rx + rw + 10, y); ctx.stroke();
          }

          // Output bulb on right
          const bx = rx + rw + 95, by = ry + rh / 2;
          const glow = Math.min(1, v2 / 240);
          ctx.save();
          if (glow > 0.05) {
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 15 + glow * 45;
          }
          ctx.fillStyle = glow > 0.05 ? `rgba(250, 204, 21, ${0.25 + glow * 0.75})` : '#1e293b';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx, by, 30, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 13px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(state.isAC ? `V₁ = ${state.v1}V (CA)` : `V₁ = ${state.v1}V (CC)`, rx - 75, by);
          ctx.fillText(`V₂ = ${v2.toFixed(0)} V`, bx, by + 52);

          // Live V1(t) vs V2(t) waveform strip at bottom
          const wx = 80, wy = H - 108, ww = W - 160, wh = 78;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(wx, wy, ww, wh, 8); ctx.fill(); ctx.stroke();
          const midY = wy + wh / 2;
          const vScale = Math.max(240, state.v1, v2);
          // V1 curve
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.2; ctx.beginPath();
          for (let i = 0; i <= 120; i++) {
            const x = wx + 12 + (i / 120) * (ww - 24);
            const val = state.isAC ? state.v1 * Math.sin((i / 120) * Math.PI * 6 - state.phase) : state.v1;
            const y = midY - (val / vScale) * (wh * 0.38);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          // V2 curve
          ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 2.4; ctx.beginPath();
          for (let i = 0; i <= 120; i++) {
            const x = wx + 12 + (i / 120) * (ww - 24);
            const val = state.isAC ? v2 * Math.sin((i / 120) * Math.PI * 6 - state.phase) : 0;
            const y = midY - (val / vScale) * (wh * 0.38);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.fillStyle = '#cbd5e1'; ctx.font = '10px JetBrains Mono, monospace'; ctx.textAlign = 'left';
          ctx.fillText('V₁(t) [âmbar]  vs  V₂(t) [roxo]', wx + 12, wy + 14);

          const loadPower = 600; // W
          const i1 = state.isAC ? loadPower / Math.max(1, state.v1) : 0;
          const i2 = state.isAC && v2 > 0.5 ? loadPower / v2 : 0;
          setTelemetry(telemetryEl, [
            ['Fonte', state.isAC ? 'CA (fluxo variável ✓)' : 'CC (ΔΦ = 0 → sem indução!)'],
            ['Razão N₂/N₁', `${(state.n2 / state.n1).toFixed(2)}× (${state.n2 > state.n1 ? 'Elevador' : state.n2 < state.n1 ? 'Abaixador' : 'Isolador'})`],
            ['Tensão V₁ → V₂', `${state.v1} V → ${v2.toFixed(1)} V`],
            ['Corrente I₁ → I₂ (600W)', state.isAC ? `${i1.toFixed(2)} A → ${i2.toFixed(2)} A` : '0 A (sem transferência)'],
          ]);
        }
      },
      destroy() {
        cam.destroy();
      },
    };
  },
};
