import { addSlider, addSelect, addCheckbox, addButtonGroup, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';

const PARTICLES = {
  proton: { label: 'Próton (p⁺)', q: +1, m: 1.0, color: '#f87171' },
  electron: { label: 'Elétron (e⁻)', q: -1, m: 0.25, color: '#38bdf8' }, // scaled m for clear classroom comparison
  alpha: { label: 'Partícula Alfa (α²⁺)', q: +2, m: 4.0, color: '#fbbf24' },
  neutron: { label: 'Nêutron (n⁰)', q: 0, m: 1.0, color: '#94a3b8' },
};

export const magneticForceSim = {
  id: 'magnetic-force',
  year: 3,
  yearLabel: '3º Ano • Eletromagnetismo',
  cap: 'Cap. 14 — Força Magnética (Força de Lorentz)',
  title: 'Força Magnética e Trajetória Circular',
  desc: 'Dispare partículas carregadas em um campo magnético uniforme B⃗ e observe a Regra da Mão Esquerda/Direita, o raio ciclotrônico R = mv/(|q|B) e o Seletor de Velocidades.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      particleKey: 'proton',
      q: 1,
      m: 1.0,
      v0: 180, // px/s (represents 10^6 m/s)
      B: 1.5,  // Tesla
      bDir: 1, // +1 = into page (⊗), -1 = out of page (⊙)
      E: 0,    // Electric field upward/downward for Velocity Selector!
      showVectors: true,
      playing: true,
      fieldStartX: 210,
      pos: { x: 60, y: canvas.height / 2 },
      vel: { x: 180, y: 0 },
      trail: [],
    };

    const launch = () => {
      state.pos = { x: 60, y: canvas.height / 2 };
      state.vel = { x: state.v0, y: 0 };
      state.trail = [{ x: state.pos.x, y: state.pos.y }];
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const launchBtn = document.createElement('button');
    launchBtn.className = 'btn primary';
    launchBtn.textContent = 'Disparar Partícula';
    launchBtn.onclick = launch;

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    const balanceBtn = document.createElement('button');
    balanceBtn.className = 'btn';
    balanceBtn.textContent = 'Equilibrar (v = E/B)';
    balanceBtn.onclick = () => {
      // Exact Lorentz balance: q(E + v x B) = 0 -> Ey = -vx * Bz (in screen coords)
      const neededE = Math.max(-450, Math.min(450, state.v0 * state.B * state.bDir));
      state.E = neededE;
      eSlider.setDisplayValue(Math.round(neededE));
      launch();
    };

    actionsEl.append(launchBtn, pauseBtn, balanceBtn);

    addSelect(controlsEl, {
      label: 'Partícula',
      value: state.particleKey,
      options: Object.entries(PARTICLES).map(([k, p]) => ({ value: k, label: p.label })),
      onChange: (k) => {
        state.particleKey = k;
        state.q = PARTICLES[k].q;
        state.m = PARTICLES[k].m;
        launch();
      },
    });

    addButtonGroup(controlsEl, {
      label: 'Sentido do Campo B⃗',
      columns: 2,
      value: '1',
      options: [
        { value: '1', label: 'Entrando (⊗)' },
        { value: '-1', label: 'Saindo (⊙)' },
      ],
      onChange: (v) => { state.bDir = Number(v); launch(); },
    });

    addSlider(controlsEl, {
      label: 'Campo Magnético (B)',
      min: 0.2, max: 3.5, step: 0.1, value: state.B, unit: ' T',
      onChange: (v) => { state.B = v; launch(); },
    });

    addSlider(controlsEl, {
      label: 'Velocidade inicial (v)',
      min: 80, max: 320, step: 10, value: state.v0,
      format: (v) => `${(v / 100).toFixed(1)}×10⁶ m/s`,
      onChange: (v) => { state.v0 = v; launch(); },
    });

    const eSlider = addSlider(controlsEl, {
      label: 'Campo Elétrico Cruzado (E)',
      min: -450, max: 450, step: 15, value: state.E,
      format: (v) => `${(v / 100).toFixed(2)} MV/m`,
      onChange: (v) => { state.E = v; launch(); },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar vetores (v⃗, F⃗m, F⃗e)',
      checked: state.showVectors,
      onChange: (v) => { state.showVectors = v; },
    });

    addFormulaBox(controlsEl, [
      'F⃗ = q·(E⃗ + v⃗ × B⃗)',
      'Fm = |q|·v·B·sen(90°)',
      'R = m·v / (|q|·B)   |   v_sel = E / B'
    ]);

    launch();

    function getForces(x, vx, vy) {
      if (x < state.fieldStartX || state.q === 0) {
        return { fmx: 0, fmy: 0, fex: 0, fey: 0 };
      }
      // Screen coords: +x right, +y down, +z into screen (bDir = +1)
      // Cross product v x B in right-handed (x right, y down, z into screen):
      // i x k = -j (upward on screen!), j x k = +i (rightward)
      const bz = state.B * state.bDir;
      const fmx = state.q * (vy * bz);
      const fmy = state.q * (-vx * bz);
      // Electric field E along +y (downward when E > 0, so positive E opposes upward Fm for +q and B into page)
      const fex = 0;
      const fey = state.q * state.E;
      return { fmx, fmy, fex, fey };
    }

    function update(dt) {
      if (state.playing) {
        const sub = 8;
        const hDt = dt / sub;
        for (let i = 0; i < sub; i++) {
          const { fmx, fmy, fex, fey } = getForces(state.pos.x, state.vel.x, state.vel.y);
          const ax = (fmx + fex) / state.m;
          const ay = (fmy + fey) / state.m;
          state.vel.x += ax * hDt;
          state.vel.y += ay * hDt;
          state.pos.x += state.vel.x * hDt;
          state.pos.y += state.vel.y * hDt;
        }
        state.trail.push({ x: state.pos.x, y: state.pos.y });
        if (state.trail.length > 900) state.trail.shift();

        // Pause if exits bounds far away
        if (state.pos.x > canvas.width + 30 || state.pos.x < -30 || state.pos.y > canvas.height + 30 || state.pos.y < -30) {
          state.playing = false;
          pauseBtn.textContent = 'Continuar';
        }
      }

      const speed = Math.hypot(state.vel.x, state.vel.y);
      const R = state.q !== 0 ? (state.m * state.v0) / (Math.abs(state.q) * state.B) : Infinity;
      const fmMag = Math.abs(state.q) * (speed / 100) * state.B;
      const vSel = Math.abs(state.E / state.B) / 100;

      setTelemetry(telemetryEl, [
        ['Carga q', `${state.q > 0 ? '+' : ''}${state.q}e`],
        ['|v⃗|', `${(speed / 100).toFixed(2)}×10⁶ m/s`],
        ['|F⃗m|', `${fmMag.toFixed(2)} (rel.)`],
        ['Raio R', Number.isFinite(R) ? `${(R / 50).toFixed(2)} cm` : '∞ (linha reta)'],
        ['v = E/B', `${vSel.toFixed(2)}×10⁶ m/s`],
      ]);
    }

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);

      // Magnetic field region background
      ctx.fillStyle = state.bDir > 0 ? 'rgba(56, 189, 248, 0.06)' : 'rgba(129, 140, 248, 0.07)';
      ctx.fillRect(state.fieldStartX, 0, w - state.fieldStartX, h);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(state.fieldStartX, 0);
      ctx.lineTo(state.fieldStartX, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw B field symbols (⊗ or ⊙)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1.5;
      for (let x = state.fieldStartX + 42; x < w - 20; x += 64) {
        for (let y = 42; y < h - 20; y += 64) {
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.stroke();
          if (state.bDir > 0) {
            ctx.beginPath();
            ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5);
            ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(x, y, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw crossed E field plates & subtle arrows if E != 0
      if (Math.abs(state.E) > 1) {
        const topPos = state.E > 0;
        ctx.fillStyle = topPos ? 'rgba(248, 113, 113, 0.35)' : 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(state.fieldStartX, 0, w - state.fieldStartX, 12);
        ctx.fillStyle = topPos ? 'rgba(56, 189, 248, 0.35)' : 'rgba(248, 113, 113, 0.35)';
        ctx.fillRect(state.fieldStartX, h - 12, w - state.fieldStartX, 12);

        for (let x = state.fieldStartX + 80; x < w - 40; x += 120) {
          if (state.E > 0) drawArrow(ctx, x, 24, x, 76, 'rgba(251, 191, 36, 0.35)', 1.5);
          else drawArrow(ctx, x, h - 24, x, h - 76, 'rgba(251, 191, 36, 0.35)', 1.5);
        }
      }

      // Emitter gun
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(18, h / 2 - 18, 42, 36, 6);
      ctx.fill();
      ctx.stroke();

      // Trail
      const pInfo = PARTICLES[state.particleKey];
      if (state.trail.length > 1) {
        ctx.strokeStyle = pInfo.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        state.trail.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
      }

      // Particle
      ctx.fillStyle = pInfo.color;
      ctx.shadowColor = pInfo.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(state.pos.x, state.pos.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Vectors
      if (state.showVectors) {
        const vScale = 0.28;
        drawArrow(ctx, state.pos.x, state.pos.y, state.pos.x + state.vel.x * vScale, state.pos.y + state.vel.y * vScale, '#34d399', 2.4);

        const { fmx, fmy, fex, fey } = getForces(state.pos.x, state.vel.x, state.vel.y);
        const fScale = 0.14;
        if (Math.hypot(fmx, fmy) > 2) {
          drawArrow(ctx, state.pos.x, state.pos.y, state.pos.x + fmx * fScale, state.pos.y + fmy * fScale, '#f87171', 2.6);
        }
        if (Math.hypot(fex, fey) > 2) {
          drawArrow(ctx, state.pos.x, state.pos.y, state.pos.x + fex * fScale, state.pos.y + fey * fScale, '#fbbf24', 2.4);
        }
      }

      // Legend
      ctx.fillStyle = 'rgba(18, 25, 48, 0.85)';
      ctx.fillRect(14, 14, 182, 74);
      ctx.strokeStyle = '#26335c';
      ctx.strokeRect(14, 14, 182, 74);
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#34d399'; ctx.fillText('→ v⃗  Velocidade', 24, 34);
      ctx.fillStyle = '#f87171'; ctx.fillText('→ F⃗m Força Magnética', 24, 54);
      ctx.fillStyle = '#fbbf24'; ctx.fillText('→ F⃗e Força Elétrica', 24, 74);
    }

    return { update, draw, destroy() {} };
  },
};
