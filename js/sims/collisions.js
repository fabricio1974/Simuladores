import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const collisionsSim = {
  id: 'collisions',
  year: 1,
  yearLabel: '1º Ano • Impulso & Colisões',
  cap: 'Cap. 16 — Impulso, Quantidade de Movimento e Colisões 2D',
  title: 'Impulso e Colisões 1D/2D (Mesa de Ar)',
  desc: 'Arraste as esferas ou puxe seus vetores velocidade antes de disparar. Varie o coeficiente de restituição (e) e acompanhe o Centro de Massa, Momento e Energia.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: '2d', // '1d' | '2d'
      e: 1.0,
      m1: 3.0,
      m2: 2.0,
      playing: true,
      showCM: true,
      showVectors: true,
      balls: [],
      cmTrail: [],
      dragging: null, // { idx, type: 'pos' | 'vel' }
      keInit: 0,
      pInit: { x: 0, y: 0 },
      impactFlash: 0,
      // Ballistic pendulum
      bpBulletV: 180, // m/s
      bpPhase: 'fly', // 'fly' | 'swing'
      bpBulletX: 110,
      bpTheta: 0,
      bpOmega: 0,
      bpMaxTheta: 0,
    };

    function resetBalls() {
      state.cmTrail = [];
      state.impactFlash = 0;
      state.bpPhase = 'fly';
      state.bpBulletX = 110;
      state.bpTheta = 0;
      state.bpOmega = 0;
      state.bpMaxTheta = 0;
      if (state.mode === '1d') {
        state.balls = [
          { x: W * 0.25, y: H * 0.5, vx: 170, vy: 0, m: state.m1, r: 22 + state.m1 * 2.2, color: '#38bdf8', label: '1' },
          { x: W * 0.68, y: H * 0.5, vx: -60, vy: 0, m: state.m2, r: 22 + state.m2 * 2.2, color: '#f59e0b', label: '2' },
        ];
      } else if (state.mode === 'billiards') {
        state.balls = [
          { x: W * 0.22, y: H * 0.5, vx: 230, vy: 0, m: 2.5, r: 24, color: '#38bdf8', label: '1' },
          { x: W * 0.60, y: H * 0.5, vx: 0, vy: 0, m: 2.5, r: 24, color: '#f59e0b', label: '2' },
          { x: W * 0.65, y: H * 0.5 - 26, vx: 0, vy: 0, m: 2.5, r: 24, color: '#34d399', label: '3' },
          { x: W * 0.65, y: H * 0.5 + 26, vx: 0, vy: 0, m: 2.5, r: 24, color: '#a855f7', label: '4' },
        ];
      } else {
        state.balls = [
          { x: W * 0.22, y: H * 0.54, vx: 190, vy: -20, m: state.m1, r: 22 + state.m1 * 2.2, color: '#38bdf8', label: '1' },
          { x: W * 0.62, y: H * 0.45, vx: 0, vy: 0, m: state.m2, r: 22 + state.m2 * 2.2, color: '#f59e0b', label: '2' },
        ];
      }
      snapshotInitial();
    }

    function snapshotInitial() {
      const s = 0.05; // px/s -> m/s
      state.keInit = state.balls.reduce((acc, b) => acc + 0.5 * b.m * ((b.vx * s) ** 2 + (b.vy * s) ** 2), 0);
      state.pInit = {
        x: state.balls.reduce((acc, b) => acc + b.m * b.vx * s, 0),
        y: state.balls.reduce((acc, b) => acc + b.m * b.vy * s, 0),
      };
    }

    resetBalls();

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Reiniciar';
    btnReset.onclick = () => { resetBalls(); state.playing = true; syncPlay(); };
    actionsEl.append(btnPlay, btnReset);

    addButtonGroup(controlsEl, {
      label: 'Cenário',
      value: state.mode,
      columns: 2,
      options: [
        { value: '1d', label: '1D Frontal' },
        { value: '2d', label: '2D Oblíqua' },
        { value: 'billiards', label: 'Sinuca (4)' },
        { value: 'pendulum', label: 'Pêndulo Balístico' },
      ],
      onChange: (v) => { state.mode = v; resetBalls(); },
    });
    addSlider(controlsEl, { label: 'Restituição (e)', min: 0, max: 1, step: 0.05, value: state.e, format: (v) => `${v.toFixed(2)} ${v === 1 ? '(Elástica)' : v === 0 ? '(Inelástica)' : '(Parcial)'}`, onChange: (v) => { state.e = v; } });
    addSlider(controlsEl, { label: 'Vel. Projétil (Pêndulo)', min: 60, max: 320, step: 10, value: state.bpBulletV, unit: ' m/s', onChange: (v) => { state.bpBulletV = v; if (state.mode === 'pendulum') resetBalls(); } });
    addSlider(controlsEl, { label: 'Massa 1 (ciano)', min: 1, max: 10, step: 0.5, value: state.m1, unit: ' kg', onChange: (v) => { state.m1 = v; state.balls[0].m = v; state.balls[0].r = 22 + v * 2.2; snapshotInitial(); } });
    addSlider(controlsEl, { label: 'Massa 2 (âmbar)', min: 1, max: 10, step: 0.5, value: state.m2, unit: ' kg', onChange: (v) => { state.m2 = v; state.balls[1].m = v; state.balls[1].r = 22 + v * 2.2; snapshotInitial(); } });
    addCheckbox(controlsEl, { label: 'Mostrar Centro de Massa (CM)', checked: state.showCM, onChange: (v) => { state.showCM = v; } });
    addCheckbox(controlsEl, { label: 'Mostrar vetores velocidade', checked: state.showVectors, onChange: (v) => { state.showVectors = v; } });
    addFormulaBox(controlsEl, [
      'Conservação de Q: m₁v₁ + m₂v₂ = m₁v₁\' + m₂v₂\'',
      'Restituição: e = |v₂\' − v₁\'| / |v₁ − v₂|  (0 ≤ e ≤ 1)',
      'Pause e arraste as esferas ou as pontas das setas!',
    ]);

    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };

    const onDown = (e) => {
      const p = getPointer(e);
      for (let i = 0; i < state.balls.length; i++) {
        const b = state.balls[i];
        const vxTip = b.x + b.vx * 0.45;
        const vyTip = b.y + b.vy * 0.45;
        if (Math.hypot(p.x - vxTip, p.y - vyTip) < 18) {
          state.dragging = { idx: i, type: 'vel' };
          state.playing = false;
          syncPlay();
          return;
        }
        if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 6) {
          state.dragging = { idx: i, type: 'pos' };
          state.playing = false;
          syncPlay();
          return;
        }
      }
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const p = getPointer(e);
      const b = state.balls[state.dragging.idx];
      if (state.dragging.type === 'pos') {
        b.x = Math.max(50, Math.min(W - 50, p.x));
        if (state.mode === '2d') b.y = Math.max(50, Math.min(H - 50, p.y));
      } else {
        b.vx = Math.max(-320, Math.min(320, (p.x - b.x) / 0.45));
        b.vy = state.mode === '2d' ? Math.max(-260, Math.min(260, (p.y - b.y) / 0.45)) : 0;
      }
      snapshotInitial();
    };
    const onUp = () => { state.dragging = null; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    function resolveCollision(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.r + b.r;
      if (dist <= 0 || dist >= minDist) return;

      const nx = dx / dist;
      const ny = dy / dist;
      // Separate overlap
      const overlap = minDist - dist;
      const totalM = a.m + b.m;
      a.x -= nx * overlap * (b.m / totalM);
      a.y -= ny * overlap * (b.m / totalM);
      b.x += nx * overlap * (a.m / totalM);
      b.y += ny * overlap * (a.m / totalM);

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;
      if (velAlongNormal > 0) return;

      const j = (-(1 + state.e) * velAlongNormal) / (1 / a.m + 1 / b.m);
      a.vx -= (j * nx) / a.m;
      a.vy -= (j * ny) / a.m;
      b.vx += (j * nx) / b.m;
      b.vy += (j * ny) / b.m;
      state.impactFlash = 0.4;
    }

    const pad = 28;

    return {
      update(dt) {
        if (state.impactFlash > 0) state.impactFlash = Math.max(0, state.impactFlash - dt);
        if (!state.playing) return;
        if (state.mode === 'pendulum') {
          const pivX = W * 0.54, L = 230, Lm = 2.0;
          if (state.bpPhase === 'fly') {
            state.bpBulletX += (state.bpBulletV * 2.4) * dt;
            if (state.bpBulletX >= pivX - 28) {
              state.bpPhase = 'swing';
              state.impactFlash = 0.4;
              const mBullet = state.m1 * 0.05; // 50g..500g
              const MBlock = state.m2 * 1.5;
              const vAfter = (mBullet * state.bpBulletV) / (mBullet + MBlock);
              state.bpOmega = vAfter / Lm;
            }
          } else {
            const g = 9.8;
            const alpha = -(g / Lm) * Math.sin(state.bpTheta);
            state.bpOmega += alpha * dt;
            state.bpOmega *= Math.exp(-dt * 0.12);
            state.bpTheta += state.bpOmega * dt;
            if (Math.abs(state.bpTheta) > state.bpMaxTheta) state.bpMaxTheta = Math.abs(state.bpTheta);
          }
          return;
        }
        for (const b of state.balls) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x - b.r < pad) { b.x = pad + b.r; b.vx = Math.abs(b.vx); }
          if (b.x + b.r > W - pad) { b.x = W - pad - b.r; b.vx = -Math.abs(b.vx); }
          if (b.y - b.r < pad) { b.y = pad + b.r; b.vy = Math.abs(b.vy); }
          if (b.y + b.r > H - pad) { b.y = H - pad - b.r; b.vy = -Math.abs(b.vy); }
        }
        for (let i = 0; i < state.balls.length; i++) {
          for (let j = i + 1; j < state.balls.length; j++) {
            resolveCollision(state.balls[i], state.balls[j]);
          }
        }

        const totalM = state.balls.reduce((acc, b) => acc + b.m, 0);
        const cmX = state.balls.reduce((acc, b) => acc + b.x * b.m, 0) / totalM;
        const cmY = state.balls.reduce((acc, b) => acc + b.y * b.m, 0) / totalM;
        state.cmTrail.push({ x: cmX, y: cmY });
        if (state.cmTrail.length > 220) state.cmTrail.shift();
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        if (state.mode === 'pendulum') {
          const pivX = W * 0.54, pivY = 70, L = 230, Lm = 2.0;
          const mBullet = state.m1 * 0.05;
          const MBlock = state.m2 * 1.5;
          const vAfter = (mBullet * state.bpBulletV) / (mBullet + MBlock);
          const hTheory = (vAfter * vAfter) / (2 * 9.8);
          const bx = pivX + Math.sin(state.bpTheta) * L;
          const by = pivY + Math.cos(state.bpTheta) * L;

          // Pivot ceiling
          ctx.fillStyle = '#334155';
          ctx.fillRect(pivX - 65, pivY - 12, 130, 12);
          // Reference max height line
          const maxY = pivY + L - Math.min(L * 0.9, (hTheory / Lm) * L);
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
          ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.moveTo(pivX - 80, maxY); ctx.lineTo(pivX + 190, maxY); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#34d399'; ctx.font = '11px JetBrains Mono, monospace'; ctx.textAlign = 'left';
          ctx.fillText(`h_máx = ${hTheory.toFixed(2)} m`, pivX + 115, maxY - 6);

          // Rod
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(pivX, pivY); ctx.lineTo(bx, by); ctx.stroke();

          // Wood block
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(-state.bpTheta);
          ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-28, -20, 56, 40, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(`${MBlock.toFixed(1)}kg`, 0, 4);
          ctx.restore();

          // Bullet
          if (state.bpPhase === 'fly') {
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath(); ctx.roundRect(state.bpBulletX - 12, pivY + L - 5, 22, 10, 4); ctx.fill();
            drawArrow(ctx, state.bpBulletX + 14, pivY + L, state.bpBulletX + 68, pivY + L, '#38bdf8', 2.6);
          }

          setTelemetry(telemetryEl, [
            ['Projétil (m)', `${(mBullet * 1000).toFixed(0)} g a ${state.bpBulletV} m/s`],
            ['Bloco (M)', `${MBlock.toFixed(1)} kg`],
            ['Vel. pós-impacto', `${vAfter.toFixed(2)} m/s`],
            ['Altura máxima h', `${hTheory.toFixed(2)} m`],
            ['Ângulo máximo θ', `${((state.bpMaxTheta * 180) / Math.PI).toFixed(1)}°`],
          ]);
          return;
        }

        // Air table border
        ctx.strokeStyle = state.impactFlash > 0 ? '#34d399' : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 14);
        ctx.stroke();

        // Center of mass
        const totalM = state.balls.reduce((acc, b) => acc + b.m, 0);
        const cmX = state.balls.reduce((acc, b) => acc + b.x * b.m, 0) / totalM;
        const cmY = state.balls.reduce((acc, b) => acc + b.y * b.m, 0) / totalM;

        if (state.showCM) {
          if (state.cmTrail.length > 1) {
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            state.cmTrail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cmX - 7, cmY); ctx.lineTo(cmX + 7, cmY);
          ctx.moveTo(cmX, cmY - 7); ctx.lineTo(cmX, cmY + 7);
          ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.font = 'bold 10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('CM', cmX, cmY - 11);
        }

        for (let i = 0; i < state.balls.length; i++) {
          const b = state.balls[i];
          const grad = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 3, b.x, b.y, b.r);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.35, b.color);
          grad.addColorStop(1, '#0f172a');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${b.m.toFixed(1)}kg`, b.x, b.y);
          ctx.textBaseline = 'alphabetic';

          if (state.showVectors) {
            const vxTip = b.x + b.vx * 0.45;
            const vyTip = b.y + b.vy * 0.45;
            drawArrow(ctx, b.x, b.y, vxTip, vyTip, '#34d399', 2.8);
            if (!state.playing) {
              drawHandle(ctx, vxTip, vyTip, state.dragging?.idx === i && state.dragging?.type === 'vel', '#34d399', 5.5);
            }
          }
        }

        const s = 0.05;
        const px = state.balls.reduce((acc, b) => acc + b.m * b.vx * s, 0);
        const py = state.balls.reduce((acc, b) => acc + b.m * b.vy * s, 0);
        const ke = state.balls.reduce((acc, b) => acc + 0.5 * b.m * ((b.vx * s) ** 2 + (b.vy * s) ** 2), 0);
        const loss = Math.max(0, state.keInit - ke);

        // Live Kinetic Energy conservation bar (top right)
        const barW = 155, barX = W - pad - barW - 14, barY = pad + 14;
        const keRatio = state.keInit > 0.01 ? Math.min(1, ke / state.keInit) : 1;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(barX, barY, barW, 32, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#cbd5e1'; ctx.font = '10px JetBrains Mono, monospace'; ctx.textAlign = 'left';
        ctx.fillText(`E_c conservada: ${Math.round(keRatio * 100)}%`, barX + 8, barY + 13);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.fillRect(barX + 8, barY + 19, barW - 16, 6);
        ctx.fillStyle = keRatio > 0.96 ? '#34d399' : '#f59e0b';
        ctx.fillRect(barX + 8, barY + 19, (barW - 16) * keRatio, 6);

        setTelemetry(telemetryEl, [
          ['|Q_total|', `${Math.hypot(px, py).toFixed(2)} kg·m/s`],
          ['E_cinética atual', `${ke.toFixed(1)} J`],
          ['E_c inicial', `${state.keInit.toFixed(1)} J`],
          ['Perda térmica ΔE', `${loss.toFixed(1)} J`],
          ['v₁ / v₂', `${(Math.hypot(state.balls[0].vx, state.balls[0].vy) * s).toFixed(1)} / ${(Math.hypot(state.balls[1].vx, state.balls[1].vy) * s).toFixed(1)} m/s`],
        ]);
      },
      destroy() {
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      },
    };
  },
};
