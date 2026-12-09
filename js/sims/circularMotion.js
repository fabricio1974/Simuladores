import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';

export const circularMotionSim = {
  id: 'circular-motion',
  year: 1,
  yearLabel: '1º Ano • MCU & Centrípeta',
  cap: 'Caps. 10 e 13 — MCU, Transmissão e Força Centrípeta',
  title: 'MCU, Polias e Força Centrípeta',
  desc: 'Explore o movimento circular e corte o fio para ver o corpo sair pela tangente, teste o Globo da Morte (looping) ou acople polias por correia e eixo comum.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'mcu', // 'mcu' | 'pulleys' | 'loop'
      playing: true,
      // MCU
      radius: 140,
      omega: 2.2,
      mass: 2.0,
      angle: 0,
      cut: false,
      freeX: 0, freeY: 0, freeVx: 0, freeVy: 0,
      trail: [],
      showVectors: true,
      // Pulleys
      coupling: 'belt', // 'belt' | 'coaxial'
      r1: 60, r2: 110,
      w1: 3.0,
      ang1: 0, ang2: 0,
      // Loop
      vLoop: 14,
      loopR: 120,
      loopAng: Math.PI / 2, // bottom = PI/2
      loopFell: false,
      fallX: 0, fallY: 0, fallVx: 0, fallVy: 0,
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnAction = document.createElement('button');
    btnAction.className = 'btn';
    const syncAction = () => {
      if (state.mode === 'mcu') btnAction.textContent = state.cut ? '🔗 Reconectar Fio' : '✂️ Cortar Fio!';
      else btnAction.textContent = '↺ Reiniciar';
    };
    syncAction();
    btnAction.onclick = () => {
      if (state.mode === 'mcu') {
        if (!state.cut) {
          const cx = W * 0.5, cy = H * 0.52;
          state.cut = true;
          state.freeX = cx + Math.cos(state.angle) * state.radius;
          state.freeY = cy + Math.sin(state.angle) * state.radius;
          state.freeVx = -Math.sin(state.angle) * state.omega * state.radius;
          state.freeVy = Math.cos(state.angle) * state.omega * state.radius;
          state.trail = [];
        } else {
          state.cut = false;
          state.trail = [];
        }
        syncAction();
      } else {
        state.loopFell = false;
        state.loopAng = Math.PI / 2;
        state.trail = [];
      }
    };
    actionsEl.append(btnPlay, btnAction);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Modo',
      value: state.mode,
      columns: 3,
      options: [
        { value: 'mcu', label: 'MCU & Fio' },
        { value: 'pulleys', label: 'Polias' },
        { value: 'loop', label: 'Globo da Morte' },
      ],
      onChange: (v) => {
        state.mode = v;
        state.cut = false;
        state.loopFell = false;
        state.trail = [];
        syncAction();
        buildControls();
      },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'mcu') {
        addSlider(dynWrap, { label: 'Velocidade Angular (ω)', min: 0.5, max: 6, step: 0.1, value: state.omega, unit: ' rad/s', onChange: (v) => { state.omega = v; } });
        addSlider(dynWrap, { label: 'Raio (R)', min: 60, max: 190, step: 5, value: state.radius, format: (v) => `${(v / 50).toFixed(2)} m`, onChange: (v) => { state.radius = v; } });
        addSlider(dynWrap, { label: 'Massa (m)', min: 0.5, max: 10, step: 0.5, value: state.mass, unit: ' kg', onChange: (v) => { state.mass = v; } });
        addCheckbox(dynWrap, { label: 'Mostrar vetores v e F_cp', checked: state.showVectors, onChange: (v) => { state.showVectors = v; } });
        addFormulaBox(dynWrap, [
          'v = ω·R = 2πR/T   |   f = 1/T',
          'a_cp = v²/R = ω²·R   |   F_cp = m·v²/R',
          'Corte o fio para observar a 1ª Lei de Newton (inércia)!',
        ]);
      } else if (state.mode === 'pulleys') {
        addButtonGroup(dynWrap, {
          label: 'Acoplamento',
          value: state.coupling,
          columns: 2,
          options: [{ value: 'belt', label: 'Correia (v₁ = v₂)' }, { value: 'coaxial', label: 'Eixo Comum (ω₁ = ω₂)' }],
          onChange: (v) => { state.coupling = v; },
        });
        addSlider(dynWrap, { label: 'Raio Polia 1 (R₁)', min: 35, max: 110, step: 5, value: state.r1, format: (v) => `${(v / 10).toFixed(1)} cm`, onChange: (v) => { state.r1 = v; } });
        addSlider(dynWrap, { label: 'Raio Polia 2 (R₂)', min: 35, max: 135, step: 5, value: state.r2, format: (v) => `${(v / 10).toFixed(1)} cm`, onChange: (v) => { state.r2 = v; } });
        addSlider(dynWrap, { label: 'Rotação Motor (ω₁)', min: 0.5, max: 8, step: 0.5, value: state.w1, unit: ' rad/s', onChange: (v) => { state.w1 = v; } });
        addFormulaBox(dynWrap, [
          'Correia / Engrenagem: v₁ = v₂ ⇒ ω₁·R₁ = ω₂·R₂',
          'Eixo Comum: ω₁ = ω₂ ⇒ v₁/R₁ = v₂/R₂',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Velocidade no Topo (v)', min: 2, max: 20, step: 0.5, value: state.vLoop, unit: ' m/s', onChange: (v) => { state.vLoop = v; state.loopFell = false; state.trail = []; } });
        addSlider(dynWrap, { label: 'Raio do Looping (R)', min: 70, max: 160, step: 5, value: state.loopR, format: (v) => `${(v / 15).toFixed(1)} m`, onChange: (v) => { state.loopR = v; state.loopFell = false; } });
        addFormulaBox(dynWrap, [
          'No topo do looping: N + P = m·v²/R',
          'Velocidade mínima (N = 0): v_min = √(g·R)',
          'Se v < v_min, o carrinho perde contato no topo!',
        ]);
      }
    }
    buildControls();

    function drawPulley(x, y, r, ang, color, label) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Spokes
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
        ctx.stroke();
      }
      // Reference dot on rim
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(r - 8, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tangential velocity arrow on top of pulley
      const vLen = Math.min(55, Math.abs(ang ? r * 0.45 : 24));
      drawArrow(ctx, x, y - r - 6, x + vLen, y - r - 6, '#34d399', 2.2);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + r + 22);
    }

    return {
      update(dt) {
        if (!state.playing) return;
        if (state.mode === 'mcu') {
          if (!state.cut) {
            state.angle += state.omega * dt;
          } else {
            state.freeX += state.freeVx * dt;
            state.freeY += state.freeVy * dt;
            state.trail.push({ x: state.freeX, y: state.freeY });
            if (state.trail.length > 120) state.trail.shift();
          }
        } else if (state.mode === 'pulleys') {
          const w2 = state.coupling === 'belt' ? (state.w1 * state.r1) / state.r2 : state.w1;
          state.ang1 += state.w1 * dt;
          state.ang2 += w2 * dt;
        } else {
          const R_m = state.loopR / 15;
          const vMin = Math.sqrt(9.8 * R_m);
          if (!state.loopFell) {
            const w = state.vLoop / R_m;
            state.loopAng -= w * dt * 0.45;
            const normAng = ((state.loopAng % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            // Top is around 3*PI/2
            if (state.vLoop < vMin && Math.abs(normAng - Math.PI * 1.5) < 0.25) {
              state.loopFell = true;
              const cx = W * 0.5, cy = H * 0.52;
              state.fallX = cx + Math.cos(state.loopAng) * state.loopR;
              state.fallY = cy + Math.sin(state.loopAng) * state.loopR;
              state.fallVx = Math.sin(state.loopAng) * state.vLoop * 12;
              state.fallVy = -Math.cos(state.loopAng) * state.vLoop * 12;
              state.trail = [];
            }
          } else {
            state.fallVy += 260 * dt;
            state.fallX += state.fallVx * dt;
            state.fallY += state.fallVy * dt;
            state.trail.push({ x: state.fallX, y: state.fallY });
            if (state.fallY > H - 40) {
              state.loopFell = false;
              state.loopAng = Math.PI / 2;
              state.trail = [];
            }
          }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);
        const cx = W * 0.5, cy = H * 0.52;

        if (state.mode === 'mcu') {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.setLineDash([6, 5]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, state.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(cx, cy, 5, 0, Math.PI * 2);
          ctx.fill();

          const bx = state.cut ? state.freeX : cx + Math.cos(state.angle) * state.radius;
          const by = state.cut ? state.freeY : cy + Math.sin(state.angle) * state.radius;

          if (!state.cut) {
            // Glowing angular trail arc behind ball
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(cx, cy, state.radius, state.angle - Math.min(1.4, state.omega * 0.28), state.angle);
            ctx.stroke();
            ctx.restore();

            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(bx, by);
            ctx.stroke();
          } else if (state.trail.length > 1) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            state.trail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.stroke();
          }

          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(bx, by, 13, 0, Math.PI * 2);
          ctx.fill();

          const R_m = state.radius / 50;
          const v = state.omega * R_m;
          const acp = (v * v) / R_m;
          const fcp = state.mass * acp;

          if (state.showVectors) {
            const vx = state.cut ? state.freeVx : -Math.sin(state.angle) * state.omega * state.radius;
            const vy = state.cut ? state.freeVy : Math.cos(state.angle) * state.omega * state.radius;
            const vScale = 0.28;
            drawArrow(ctx, bx, by, bx + vx * vScale, by + vy * vScale, '#34d399', 2.8);
            if (!state.cut) {
              const fx = (cx - bx) * 0.45;
              const fy = (cy - by) * 0.45;
              drawArrow(ctx, bx, by, bx + fx, by + fy, '#f43f5e', 2.8);
            }
          }

          setTelemetry(telemetryEl, [
            ['Raio R', `${R_m.toFixed(2)} m`],
            ['Vel. linear v', `${v.toFixed(2)} m/s`],
            ['Período T', `${((2 * Math.PI) / state.omega).toFixed(2)} s`],
            ['Frequência f', `${(state.omega / (2 * Math.PI)).toFixed(2)} Hz`],
            ['a_cp', `${acp.toFixed(2)} m/s²`],
            ['F_cp', state.cut ? '0 N (fio cortado!)' : `${fcp.toFixed(1)} N`],
          ]);
        } else if (state.mode === 'pulleys') {
          if (state.coupling === 'belt') {
            const x1 = W * 0.32, x2 = W * 0.68, py = H * 0.5;
            // Belt tangent lines
            const dx = x2 - x1;
            const alpha = Math.asin(Math.max(-0.95, Math.min(0.95, (state.r2 - state.r1) / dx)));
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(x1 - Math.sin(alpha) * state.r1, py - Math.cos(alpha) * state.r1);
            ctx.lineTo(x2 - Math.sin(alpha) * state.r2, py - Math.cos(alpha) * state.r2);
            ctx.moveTo(x1 - Math.sin(alpha) * state.r1, py + Math.cos(alpha) * state.r1);
            ctx.lineTo(x2 - Math.sin(alpha) * state.r2, py + Math.cos(alpha) * state.r2);
            ctx.stroke();

            drawPulley(x1, py, state.r1, state.ang1, '#38bdf8', 'Polia 1 (Motor)');
            drawPulley(x2, py, state.r2, state.ang2, '#a855f7', 'Polia 2 (Movida)');
          } else {
            drawPulley(cx, cy, Math.max(state.r1, state.r2), state.r1 >= state.r2 ? state.ang1 : state.ang2, state.r1 >= state.r2 ? '#38bdf8' : '#a855f7', '');
            drawPulley(cx, cy, Math.min(state.r1, state.r2), state.r1 < state.r2 ? state.ang1 : state.ang2, state.r1 < state.r2 ? '#38bdf8' : '#a855f7', 'Eixo Comum (ω₁ = ω₂)');
          }

          const w2 = state.coupling === 'belt' ? (state.w1 * state.r1) / state.r2 : state.w1;
          const v1 = state.w1 * (state.r1 / 100);
          const v2 = w2 * (state.r2 / 100);
          setTelemetry(telemetryEl, [
            ['ω₁ / ω₂', `${state.w1.toFixed(2)} / ${w2.toFixed(2)} rad/s`],
            ['v₁ / v₂', `${v1.toFixed(2)} / ${v2.toFixed(2)} m/s`],
            ['f₁ / f₂', `${(state.w1 / (2 * Math.PI)).toFixed(2)} / ${(w2 / (2 * Math.PI)).toFixed(2)} Hz`],
            ['Transmissão', state.coupling === 'belt' ? `${(state.r2 / state.r1).toFixed(2)}× (${state.r2 > state.r1 ? 'Redução / +Torque' : 'Aumento / +Vel.'})` : '1:1 (Eixo Comum)'],
          ]);
        } else {
          // Loop-the-loop
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(cx, cy, state.loopR, 0, Math.PI * 2);
          ctx.stroke();

          const R_m = state.loopR / 15;
          const vMin = Math.sqrt(9.8 * R_m);
          const nTop = state.mass * ((state.vLoop * state.vLoop) / R_m - 9.8);

          const bx = state.loopFell ? state.fallX : cx + Math.cos(state.loopAng) * (state.loopR - 12);
          const by = state.loopFell ? state.fallY : cy + Math.sin(state.loopAng) * (state.loopR - 12);

          if (state.trail.length > 1) {
            ctx.strokeStyle = '#f43f5e';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            state.trail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.stroke();
            ctx.setLineDash([]);
          }

          ctx.fillStyle = state.vLoop >= vMin ? '#34d399' : '#f43f5e';
          ctx.beginPath();
          ctx.arc(bx, by, 11, 0, Math.PI * 2);
          ctx.fill();

          // Top threshold label
          ctx.fillStyle = state.vLoop >= vMin ? '#34d399' : '#f43f5e';
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Topo: v_min = √(gR) = ${vMin.toFixed(1)} m/s`, cx, cy - state.loopR - 14);

          // Speedometer arc gauge (top-left)
          const gx = 88, gy = 98, gr = 42;
          const vMaxG = 20;
          const minFrac = Math.min(1, vMin / vMaxG);
          const curFrac = Math.min(1, state.vLoop / vMaxG);
          ctx.save();
          ctx.lineWidth = 8; ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
          ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI, Math.PI + Math.PI * minFrac); ctx.stroke();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
          ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI + Math.PI * minFrac, Math.PI * 2); ctx.stroke();
          const needleAng = Math.PI + Math.PI * curFrac;
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(needleAng) * (gr - 6), gy + Math.sin(needleAng) * (gr - 6)); ctx.stroke();
          ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(`${state.vLoop.toFixed(1)} m/s`, gx, gy + 18);
          ctx.restore();

          // Weight & Normal arrows
          drawArrow(ctx, bx, by, bx, by + 36, '#f59e0b', 2.4);
          ctx.fillStyle = '#f59e0b'; ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.fillText('P', bx + 12, by + 34);
          if (!state.loopFell) {
            const nx = (cx - bx) * 0.35;
            const ny = (cy - by) * 0.35;
            drawArrow(ctx, bx, by, bx + nx, by + ny, '#a855f7', 2.4);
            ctx.fillStyle = '#a855f7';
            ctx.fillText('N', bx + nx + 10, by + ny);
          }

          setTelemetry(telemetryEl, [
            ['Raio R', `${R_m.toFixed(1)} m`],
            ['v atual', `${state.vLoop.toFixed(1)} m/s`],
            ['v_mínima √(gR)', `${vMin.toFixed(2)} m/s`],
            ['Normal no topo', nTop >= 0 ? `${nTop.toFixed(1)} N` : '0 N (cai!)'],
            ['Status', state.vLoop >= vMin ? 'Completa o looping ✓' : 'Perde contato no topo!'],
          ]);
        }
      },
      destroy() {},
    };
  },
};
