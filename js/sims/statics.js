import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const staticsSim = {
  id: 'statics',
  year: 1,
  yearLabel: '1º Ano • Estática',
  cap: 'Caps. 18 e 19 — Torque, Alavancas e Polias (Talha)',
  title: 'Estática: Gangorra (Torque) e Polias',
  desc: 'Arraste os blocos sobre a gangorra para equilibrar os torques horários e anti-horários, ou puxe a corda da talha exponencial para sentir a vantagem mecânica.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'lever', // 'lever' | 'talha'
      // Lever
      weights: [
        { id: 0, m: 4, pos: -3, color: '#38bdf8' },
        { id: 1, m: 6, pos: 2, color: '#f59e0b' },
        { id: 2, m: 2, pos: -1, color: '#34d399' },
      ],
      angle: 0,
      angVel: 0,
      showTorques: true,
      // Pulley system (talha)
      movablePulleys: 2,
      loadMass: 40,
      pullDist: 0, // 0 to 1
      // Wall ladder
      ladderDeg: 60,
      ladderMu: 0.40,
      ladderMass: 20,
      dragging: null,
    };

    const btnBalance = document.createElement('button');
    btnBalance.className = 'btn btn-primary';
    btnBalance.textContent = '⚖️ Auto-Equilibrar';
    btnBalance.onclick = () => {
      if (state.mode !== 'lever') return;
      const w0 = state.weights[0], w1 = state.weights[1], w2 = state.weights[2];
      const otherTau = w0.m * w0.pos + w2.m * w2.pos;
      if (w1.m > 0) {
        w1.pos = Math.max(-5, Math.min(5, -otherTau / w1.m));
        state.angle = 0; state.angVel = 0;
      }
    };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Reiniciar';
    btnReset.onclick = () => {
      state.weights[0].pos = -3; state.weights[1].pos = 2; state.weights[2].pos = -1;
      state.angle = 0; state.angVel = 0; state.pullDist = 0;
    };
    actionsEl.append(btnBalance, btnReset);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Sistema',
      value: state.mode,
      columns: 3,
      options: [
        { value: 'lever', label: 'Gangorra' },
        { value: 'talha', label: 'Polias' },
        { value: 'ladder', label: 'Escada' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'lever') {
        addSlider(dynWrap, { label: 'Bloco 1 (ciano)', min: 1, max: 10, step: 1, value: state.weights[0].m, unit: ' kg', onChange: (v) => { state.weights[0].m = v; } });
        addSlider(dynWrap, { label: 'Bloco 2 (âmbar)', min: 1, max: 10, step: 1, value: state.weights[1].m, unit: ' kg', onChange: (v) => { state.weights[1].m = v; } });
        addSlider(dynWrap, { label: 'Bloco 3 (verde)', min: 0, max: 10, step: 1, value: state.weights[2].m, unit: ' kg', onChange: (v) => { state.weights[2].m = v; } });
        addCheckbox(dynWrap, { label: 'Mostrar forças e torques', checked: state.showTorques, onChange: (v) => { state.showTorques = v; } });
        addFormulaBox(dynWrap, [
          'Torque (Momento): τ = F · d · sen(θ)',
          'Equilíbrio rotacional: Στ_horário = Στ_anti-horário',
          'Arraste os blocos diretamente sobre a barra!',
        ]);
      } else if (state.mode === 'talha') {
        addSlider(dynWrap, { label: 'Polias móveis (n)', min: 1, max: 4, step: 1, value: state.movablePulleys, onChange: (v) => { state.movablePulleys = v; } });
        addSlider(dynWrap, { label: 'Massa da Carga (M)', min: 10, max: 100, step: 5, value: state.loadMass, unit: ' kg', onChange: (v) => { state.loadMass = v; } });
        addSlider(dynWrap, { label: 'Puxar Corda', min: 0, max: 100, step: 1, value: Math.round(state.pullDist * 100), unit: '%', onChange: (v) => { state.pullDist = v / 100; } });
        addFormulaBox(dynWrap, [
          'Talha Exponencial: F = P / 2ⁿ  (n = nº de polias móveis)',
          'Conservação de Trabalho: F·d_corda = P·h_carga',
          'Vantagem Mecânica = 2ⁿ (puxa 2ⁿ× mais corda!)',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Ângulo da Escada (θ)', min: 25, max: 80, step: 1, value: state.ladderDeg, unit: '°', onChange: (v) => { state.ladderDeg = v; } });
        addSlider(dynWrap, { label: 'Atrito no Chão (μ)', min: 0.1, max: 0.9, step: 0.05, value: state.ladderMu, onChange: (v) => { state.ladderMu = v; } });
        addSlider(dynWrap, { label: 'Massa da Escada (m)', min: 10, max: 50, step: 5, value: state.ladderMass, unit: ' kg', onChange: (v) => { state.ladderMass = v; } });
        addFormulaBox(dynWrap, [
          'Equilíbrio (parede lisa): N_chão = P  |  f_at = N_parede',
          'Torque na base: N_parede = P / (2·tan θ)',
          'Não escorrega se: tan(θ) ≥ 1 / (2μ)',
        ]);
      }
    }
    buildControls();

    const cx = W * 0.5, fulcrumY = H * 0.62, pxPerMeter = 68;
    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };

    const onDown = (e) => {
      const p = getPointer(e);
      if (state.mode === 'lever') {
        for (const w of state.weights) {
          if (w.m <= 0) continue;
          const bx = cx + Math.cos(state.angle) * (w.pos * pxPerMeter);
          const by = fulcrumY + Math.sin(state.angle) * (w.pos * pxPerMeter) - 22;
          if (Math.hypot(p.x - bx, p.y - by) < 28) {
            state.dragging = w.id;
            return;
          }
        }
      } else if (state.mode === 'ladder') {
        const wallX = W * 0.30, floorY = H - 75, L = 290;
        const rad = (state.ladderDeg * Math.PI) / 180;
        const footX = wallX + Math.cos(rad) * L;
        if (Math.hypot(p.x - footX, p.y - floorY) < 34) state.dragging = 'ladder';
      }
    };
    const onMove = (e) => {
      if (state.dragging === null) return;
      const p = getPointer(e);
      if (state.dragging === 'ladder') {
        const wallX = W * 0.30, L = 290;
        const cosA = Math.max(0.17, Math.min(0.90, (p.x - wallX) / L));
        state.ladderDeg = Math.max(25, Math.min(80, Math.round((Math.acos(cosA) * 180) / Math.PI)));
        return;
      }
      const w = state.weights[state.dragging];
      const rawPos = (p.x - cx) / pxPerMeter;
      w.pos = Math.max(-5, Math.min(5, Math.round(rawPos * 2) / 2));
    };
    const onUp = () => { state.dragging = null; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    return {
      update(dt) {
        if (state.mode === 'lever') {
          let netTorque = 0;
          for (const w of state.weights) {
            if (w.m <= 0) continue;
            netTorque += w.m * 9.8 * w.pos; // positive = clockwise
          }
          const inertia = 450;
          state.angVel += (netTorque / inertia) * dt;
          state.angVel *= Math.exp(-dt * 3.2);
          state.angle += state.angVel * dt;
          const maxAng = 0.28;
          if (state.angle > maxAng) { state.angle = maxAng; state.angVel = 0; }
          if (state.angle < -maxAng) { state.angle = -maxAng; state.angVel = 0; }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        if (state.mode === 'lever') {
          // Ground
          ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
          ctx.fillRect(0, fulcrumY + 62, W, H - fulcrumY - 62);

          // Fulcrum triangle
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, fulcrumY);
          ctx.lineTo(cx - 28, fulcrumY + 62);
          ctx.lineTo(cx + 28, fulcrumY + 62);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Beam
          ctx.save();
          ctx.translate(cx, fulcrumY);
          ctx.rotate(state.angle);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(-5.3 * pxPerMeter, -7, 10.6 * pxPerMeter, 14, 6);
          ctx.fill();
          ctx.stroke();

          // Meter ticks
          ctx.fillStyle = '#94a3b8';
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          for (let m = -5; m <= 5; m++) {
            const x = m * pxPerMeter;
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
            ctx.beginPath();
            ctx.moveTo(x, -7); ctx.lineTo(x, 7);
            ctx.stroke();
            if (m !== 0) ctx.fillText(`${Math.abs(m)}m`, x, 22);
          }

          // Weights on beam
          let tauCCW = 0, tauCW = 0;
          for (const w of state.weights) {
            if (w.m <= 0) continue;
            const x = w.pos * pxPerMeter;
            const sz = 24 + w.m * 2.2;
            ctx.fillStyle = w.color;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(x - sz / 2, -7 - sz, sz, sz, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.fillText(`${w.m}kg`, x, -7 - sz / 2 + 4);

            const tau = w.m * 9.8 * w.pos;
            if (tau > 0) tauCW += tau; else tauCCW += -tau;
          }
          ctx.restore();

          // Weight vectors (vertical in world space)
          if (state.showTorques) {
            for (const w of state.weights) {
              if (w.m <= 0) continue;
              const wx = cx + Math.cos(state.angle) * (w.pos * pxPerMeter);
              const wy = fulcrumY + Math.sin(state.angle) * (w.pos * pxPerMeter);
              drawArrow(ctx, wx, wy, wx, wy + 20 + w.m * 7, '#f43f5e', 2.4);
              drawHandle(ctx, wx, wy - 20, state.dragging === w.id, w.color, 5);
            }
          }

          const net = tauCW - tauCCW;
          const eq = Math.abs(net) < 0.5;
          ctx.fillStyle = eq ? '#34d399' : '#fbbf24';
          ctx.font = 'bold 14px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(eq ? '✓ EQUILÍBRIO ROTACIONAL (Στ = 0)' : (net > 0 ? '↻ Girando no sentido HORÁRIO' : '↺ Girando no sentido ANTI-HORÁRIO'), cx, 64);

          setTelemetry(telemetryEl, [
            ['τ Anti-horário', `${tauCCW.toFixed(1)} N·m`],
            ['τ Horário', `${tauCW.toFixed(1)} N·m`],
            ['τ Resultante', `${net.toFixed(1)} N·m`],
            ['Normal no fulcro', `${(state.weights.reduce((s, w) => s + w.m, 0) * 9.8).toFixed(1)} N`],
          ]);
        } else if (state.mode === 'talha') {
          // Exponential Pulley System (Talha Exponencial)
          const n = state.movablePulleys;
          const weightN = state.loadMass * 9.8;
          const ma = Math.pow(2, n);
          const fPull = weightN / ma;

          const ceilY = 55;
          ctx.fillStyle = '#334155';
          ctx.fillRect(80, ceilY - 12, W - 160, 12);

          const baseLift = state.pullDist * (90 / Math.max(1, n * 0.65));
          const startX = W * 0.28;
          const stepX = 105;

          // Draw movable pulleys + fixed pulley
          let prevX = startX, prevY = H - 150 - baseLift;
          for (let i = 0; i < n; i++) {
            const px = startX + i * stepX;
            const py = H - 165 - i * 52 - baseLift * (1 + i * 0.2);
            const r = 24;

            // Left rope to ceiling
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(px - r, ceilY);
            ctx.lineTo(px - r, py);
            ctx.stroke();

            // Rope to next pulley center
            if (i < n - 1) {
              const nx = startX + (i + 1) * stepX;
              const ny = H - 165 - (i + 1) * 52 - baseLift * (1 + (i + 1) * 0.2);
              ctx.beginPath();
              ctx.moveTo(px + r, py);
              ctx.lineTo(nx, ny + r);
              ctx.stroke();
            } else {
              // Fixed pulley at top right
              const fx = px + stepX;
              const fy = ceilY + 42;
              ctx.beginPath();
              ctx.moveTo(px + r, py);
              ctx.lineTo(fx - r, fy);
              ctx.moveTo(fx + r, fy);
              ctx.lineTo(fx + r, fy + 110 + state.pullDist * 140);
              ctx.stroke();

              // Fixed pulley wheel
              ctx.fillStyle = '#1e293b';
              ctx.strokeStyle = '#a855f7';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(fx, fy, r, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              // Pull force arrow
              const pullY = fy + 110 + state.pullDist * 140;
              drawArrow(ctx, fx + r, pullY, fx + r, pullY + 55, '#34d399', 3.4);
              ctx.fillStyle = '#34d399';
              ctx.font = 'bold 12px JetBrains Mono, monospace';
              ctx.textAlign = 'left';
              ctx.fillText(`F = ${fPull.toFixed(1)} N`, fx + r + 12, pullY + 30);
            }

            // Movable pulley wheel
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            if (i === 0) {
              // Load box hanging from first movable pulley
              ctx.strokeStyle = '#94a3b8';
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px, py + 44);
              ctx.stroke();
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath();
              ctx.roundRect(px - 34, py + 44, 68, 52, 8);
              ctx.fill();
              ctx.fillStyle = '#0f172a';
              ctx.font = 'bold 13px JetBrains Mono, monospace';
              ctx.textAlign = 'center';
              ctx.fillText(`${state.loadMass} kg`, px, py + 74);
              drawArrow(ctx, px, py + 96, px, py + 145, '#f43f5e', 3);
            }
          }

          setTelemetry(telemetryEl, [
            ['Peso da Carga (P)', `${weightN.toFixed(1)} N`],
            ['Polias Móveis (n)', `${n}`],
            ['Vantagem Mecânica', `${ma}× (2ⁿ)`],
            ['Força Necessária (F)', `${fPull.toFixed(1)} N`],
            ['Corda puxada / Altura', `${(state.pullDist * ma).toFixed(1)} m / ${state.pullDist.toFixed(2)} m`],
          ]);
        } else {
          // Wall Ladder Statics
          const wallX = W * 0.30, floorY = H - 75, L = 290;
          const rad = (state.ladderDeg * Math.PI) / 180;
          const footX = wallX + Math.cos(rad) * L;
          const topY = floorY - Math.sin(rad) * L;

          const P = state.ladderMass * 9.8;
          const Nwall = P / (2 * Math.tan(rad));
          const fatMax = state.ladderMu * P;
          const slips = Nwall > fatMax;

          // Wall & Floor
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, floorY, W, H - floorY);
          ctx.fillRect(wallX - 28, 40, 28, floorY - 40);

          // Ladder
          ctx.strokeStyle = slips ? '#f43f5e' : '#f59e0b';
          ctx.lineWidth = 8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(wallX, topY);
          ctx.lineTo(footX, floorY);
          ctx.stroke();

          // Angle arc at base + drag handle on foot
          ctx.save();
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(footX, floorY, 36, Math.PI, Math.PI + rad); ctx.stroke();
          ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'right';
          ctx.fillText(`θ=${state.ladderDeg}°`, footX - 42, floorY - 12);
          ctx.restore();
          drawHandle(ctx, footX, floorY, state.dragging === 'ladder', '#fbbf24', 6.5);

          // Forces: P at center, Nwall at top, Nfloor & fat at foot
          const midX = (wallX + footX) / 2, midY = (topY + floorY) / 2;
          drawArrow(ctx, midX, midY, midX, midY + 75, '#f43f5e', 3);
          drawArrow(ctx, wallX, topY, wallX + Math.min(110, Nwall * 0.45), topY, '#38bdf8', 3);
          drawArrow(ctx, footX, floorY, footX, floorY - 75, '#a855f7', 3);
          drawArrow(ctx, footX, floorY, footX - Math.min(110, Math.min(Nwall, fatMax) * 0.45), floorY, '#34d399', 3);

          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.fillStyle = '#f43f5e'; ctx.fillText(`P = ${P.toFixed(0)}N`, midX + 10, midY + 60);
          ctx.fillStyle = '#38bdf8'; ctx.fillText(`N_parede = ${Nwall.toFixed(0)}N`, wallX + 20, topY - 12);
          ctx.fillStyle = '#34d399'; ctx.fillText(`f_at`, footX - 42, floorY - 10);

          ctx.fillStyle = slips ? '#f43f5e' : '#34d399';
          ctx.font = 'bold 14px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(slips ? '⚠️ ESCORREGA! (f_at necessário > μ·N)' : '✓ EM EQUILÍBRIO ESTÁTICO!', W * 0.62, 72);

          const minDeg = (Math.atan(1 / (2 * state.ladderMu)) * 180) / Math.PI;
          setTelemetry(telemetryEl, [
            ['Peso (P = N_chão)', `${P.toFixed(1)} N`],
            ['N_parede (= f_at req.)', `${Nwall.toFixed(1)} N`],
            ['f_at máximo (μ·N)', `${fatMax.toFixed(1)} N`],
            ['Ângulo mínimo θ_min', `${minDeg.toFixed(1)}°`],
            ['Status', slips ? 'Escorrega!' : 'Estável ✓'],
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
