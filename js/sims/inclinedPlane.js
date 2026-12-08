import { addSlider, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const inclinedPlaneSim = {
  id: 'inclined-plane',
  year: 1,
  yearLabel: '1º Ano • Dinâmica',
  cap: 'Caps. 11 e 12 — Leis de Newton e Atrito',
  title: 'Plano Inclinado, Decomposição e Atrito',
  desc: 'Arraste o vértice superior da rampa para variar o ângulo θ ao vivo e descubra o ângulo crítico (θ = arctg μₑ) em que o bloco vence o atrito estático!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      angle: 25,   // degrees (5..60)
      mass: 5,     // kg
      muS: 0.55,   // static friction coeff
      muK: 0.35,   // kinetic friction coeff (always <= muS)
      fExt: 0,     // applied force parallel to ramp (+ up-ramp, - down-ramp)
      g: 9.8,
      decomposeWeight: true,
      showResultant: true,
      vecScale: 1.0,
      playing: true,
      s: 0.72,     // position along ramp [0 = bottom, 1 = top], meters scale = 10m ramp
      v: 0,        // m/s along ramp (+ up-ramp, - down-ramp)
      dragging: null, // 'ramp' | 'block' | null
    };

    const baseRightX = 690;
    const baseY = 435;
    const rampLenPx = 480;
    const rampLenM = 10.0;

    const resetTop = () => {
      state.s = 0.78;
      state.v = 0;
      state.playing = true;
      pauseBtn.textContent = 'Pausar';
    };

    const topBtn = document.createElement('button');
    topBtn.className = 'btn primary';
    topBtn.textContent = '↻ Soltar do Topo';
    topBtn.onclick = resetTop;

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    actionsEl.append(topBtn, pauseBtn);

    const angSlider = addSlider(controlsEl, {
      label: 'Ângulo da Rampa (θ)',
      min: 5, max: 60, step: 1, value: state.angle, unit: '°',
      onChange: (v) => { state.angle = v; },
    });
    addSlider(controlsEl, {
      label: 'Massa do Bloco (m)',
      min: 1, max: 20, step: 1, value: state.mass, unit: ' kg',
      onChange: (v) => { state.mass = v; },
    });
    const muSSlider = addSlider(controlsEl, {
      label: 'Atrito Estático (μₑ)',
      min: 0, max: 1.0, step: 0.05, value: state.muS, unit: '',
      onChange: (v) => {
        state.muS = v;
        if (state.muK > state.muS) {
          state.muK = state.muS;
          muKSlider.setDisplayValue(state.muK);
        }
      },
    });
    const muKSlider = addSlider(controlsEl, {
      label: 'Atrito Cinético (μc)',
      min: 0, max: 0.9, step: 0.05, value: state.muK, unit: '',
      onChange: (v) => {
        state.muK = Math.min(v, state.muS);
        muKSlider.setDisplayValue(state.muK);
      },
    });
    addSlider(controlsEl, {
      label: 'Força Externa (F ∥ rampa)',
      min: -100, max: 100, step: 5, value: state.fExt, unit: ' N',
      onChange: (v) => { state.fExt = v; },
    });
    addSlider(controlsEl, {
      label: 'Escala dos Vetores',
      min: 0.5, max: 1.8, step: 0.1, value: state.vecScale, unit: '×',
      onChange: (v) => { state.vecScale = v; },
    });
    addCheckbox(controlsEl, {
      label: 'Decompor Peso (Pₓ e Pᵧ)',
      checked: state.decomposeWeight,
      onChange: (v) => { state.decomposeWeight = v; },
    });
    addCheckbox(controlsEl, {
      label: 'Mostrar Resultante (F_R)',
      checked: state.showResultant,
      onChange: (v) => { state.showResultant = v; },
    });
    addFormulaBox(controlsEl, [
      'Pₓ = m·g·sen(θ)   |   N = Pᵧ = m·g·cos(θ)',
      'f_at,máx = μₑ·N   |   θ_crítico = arctg(μₑ)',
      'Arraste o topo da rampa ou o próprio bloco!'
    ]);

    const getRampGeom = () => {
      const rad = (state.angle * Math.PI) / 180;
      const topX = baseRightX - Math.cos(rad) * rampLenPx;
      const topY = baseY - Math.sin(rad) * rampLenPx;
      // Unit vector going UP-RAMP (from bottom-right to top-left)
      const ux = -Math.cos(rad), uy = -Math.sin(rad);
      // Outward normal perpendicular to ramp surface (pointing up-right)
      const nx = Math.sin(rad), ny = -Math.cos(rad);
      const bx = baseRightX + ux * (state.s * rampLenPx) + nx * 24;
      const by = baseY + uy * (state.s * rampLenPx) + ny * 24;
      return { rad, topX, topY, ux, uy, nx, ny, bx, by };
    };

    const computeForces = () => {
      const rad = (state.angle * Math.PI) / 180;
      const P = state.mass * state.g;
      const Px = P * Math.sin(rad); // pulls DOWN-RAMP (- direction)
      const Py = P * Math.cos(rad);
      const N = Py;
      const fStaticMax = state.muS * N;
      const fDrive = state.fExt - Px; // net non-friction force (+ up-ramp, - down-ramp)

      let fAt = 0;
      let a = 0;
      let sliding = false;

      if (Math.abs(state.v) < 0.01 && Math.abs(fDrive) <= fStaticMax) {
        // Static equilibrium!
        fAt = -fDrive;
        a = 0;
        sliding = false;
      } else {
        sliding = true;
        const dir = Math.abs(state.v) >= 0.01 ? Math.sign(state.v) : Math.sign(fDrive);
        fAt = -dir * state.muK * N;
        a = (fDrive + fAt) / state.mass;
      }
      const fRes = fDrive + fAt;
      const thetaCrit = (Math.atan(state.muS) * 180) / Math.PI;
      return { P, Px, Py, N, fStaticMax, fAt, fRes, a, sliding, thetaCrit };
    };

    // Canvas direct interaction
    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const g = getRampGeom();

      if (Math.hypot(mx - g.topX, my - g.topY) < 28) {
        state.dragging = 'ramp';
      } else if (Math.hypot(mx - g.bx, my - g.by) < 34) {
        state.dragging = 'block';
        state.v = 0;
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.dragging === 'ramp') {
        const dx = Math.max(40, baseRightX - mx);
        const dy = Math.max(10, baseY - my);
        const deg = Math.round(Math.max(5, Math.min(60, (Math.atan2(dy, dx) * 180) / Math.PI)));
        state.angle = deg;
        angSlider.setDisplayValue(deg);
      } else if (state.dragging === 'block') {
        const g = getRampGeom();
        const proj = ((mx - baseRightX) * g.ux + (my - baseY) * g.uy) / rampLenPx;
        state.s = Math.max(0.08, Math.min(0.9, proj));
        state.v = 0;
      }
    };

    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      const f = computeForces();
      if (state.playing && !state.dragging) {
        const prevV = state.v;
        state.v += f.a * dt;
        // Stop cleanly if friction reverses sign through zero
        if (prevV !== 0 && Math.sign(state.v) !== Math.sign(prevV) && Math.abs(state.fExt - f.Px) <= f.fStaticMax) {
          state.v = 0;
        }
        state.s += (state.v * dt) / rampLenM;
        if (state.s <= 0.08) { state.s = 0.08; if (state.v < 0) state.v = 0; }
        if (state.s >= 0.92) { state.s = 0.92; if (state.v > 0) state.v = 0; }
      }

      setTelemetry(telemetryEl, [
        ['θ / θ_crit', `${state.angle}° / ${f.thetaCrit.toFixed(1)}°`],
        ['Pₓ / N', `${f.Px.toFixed(1)}N / ${f.N.toFixed(1)}N`],
        ['f_at', `${Math.abs(f.fAt).toFixed(1)} N (${f.sliding ? 'cin.' : 'est.'})`],
        ['a', `${f.a.toFixed(2)} m/s²`],
        ['v', `${Math.abs(state.v).toFixed(2)} m/s`],
      ]);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      const g = getRampGeom();
      const f = computeForces();

      // Floor
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, baseY, w, h - baseY);

      // Inclined Plane Triangle
      ctx.fillStyle = 'rgba(51, 65, 85, 0.72)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(baseRightX, baseY);
      ctx.lineTo(g.topX, baseY);
      ctx.lineTo(g.topX, g.topY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Angle arc at bottom-right corner
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(baseRightX, baseY, 54, Math.PI, Math.PI + g.rad);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`θ = ${state.angle}°`, baseRightX - 64, baseY - 12);

      // Draggable Top Vertex Handle
      drawHandle(ctx, g.topX, g.topY, state.dragging === 'ramp', '#38bdf8', 9);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('Arraste θ', g.topX - 16, Math.max(18, g.topY + 4));

      // Block sitting on ramp
      ctx.save();
      ctx.translate(g.bx, g.by);
      ctx.rotate(g.rad);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = f.sliding ? '#fbbf24' : '#34d399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-34, -22, 68, 44, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${state.mass} kg`, 0, 0);
      ctx.restore();

      // Proportional Force Vectors originating from block center (auto-clamped + user scale)
      const fScale = Math.min(1.65, 110 / Math.max(1, f.P)) * state.vecScale;
      const drawLabeledVec = (dx, dy, col, label, ox = 8, oy = 0, align = 'left', sx = g.bx, sy = g.by, lw = 2.8) => {
        if (Math.hypot(dx, dy) < 4) return;
        drawArrow(ctx, sx, sy, sx + dx, sy + dy, col, lw);
        const tx = sx + dx + ox, ty = sy + dy + oy;
        ctx.save();
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        const tw = ctx.measureText(label).width;
        const bx0 = align === 'right' ? tx - tw - 4 : align === 'center' ? tx - tw / 2 - 4 : tx - 4;
        ctx.fillStyle = 'rgba(7, 11, 23, 0.72)';
        ctx.fillRect(bx0, ty - 11, tw + 8, 15);
        ctx.fillStyle = col;
        ctx.textAlign = align;
        ctx.fillText(label, tx, ty);
        ctx.restore();
      };

      // Weight P (straight down)
      drawLabeledVec(0, f.P * fScale, '#f87171', `P=${f.P.toFixed(0)}N`, 0, 14, 'center');
      // Normal N (along outward normal)
      drawLabeledVec(g.nx * f.N * fScale, g.ny * f.N * fScale, '#34d399', `N=${f.N.toFixed(0)}N`, 8, -4, 'left');
      // Friction f_at (along ramp)
      drawLabeledVec(g.ux * f.fAt * fScale, g.uy * f.fAt * fScale, '#fbbf24', `f_at=${Math.abs(f.fAt).toFixed(0)}N`, -8, -8, 'right');
      // Applied Force F
      if (Math.abs(state.fExt) > 0.5) {
        drawLabeledVec(g.ux * state.fExt * fScale, g.uy * state.fExt * fScale, '#c084fc', `F=${state.fExt}N`, 8, -10, 'left');
      }
      // Weight decomposition (Px, Py)
      if (state.decomposeWeight) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        drawLabeledVec(-g.ux * f.Px * fScale, -g.uy * f.Px * fScale, '#fca5a5', `Pₓ=${f.Px.toFixed(0)}N`, 8, 12, 'left');
        drawLabeledVec(-g.nx * f.Py * fScale, -g.ny * f.Py * fScale, '#93c5fd', `Pᵧ=${f.Py.toFixed(0)}N`, -8, 12, 'right');
        ctx.restore();
      }
      // Net Resultant Force F_R (offset slightly along normal so it never overlaps Px/f_at!)
      if (state.showResultant && Math.abs(f.fRes) > 0.5) {
        const offX = g.bx + g.nx * 28, offY = g.by + g.ny * 28;
        drawLabeledVec(g.ux * f.fRes * fScale, g.uy * f.fRes * fScale, '#22d3ee', `F_R=${Math.abs(f.fRes).toFixed(0)}N`, 8, -6, 'left', offX, offY, 3.4);
      }

      // Status Badge at top-left (compact & clear of ramp)
      const isMoving = f.sliding && (Math.abs(state.v) > 0.02 || Math.abs(f.a) > 0.02);
      ctx.fillStyle = isMoving ? 'rgba(251, 191, 36, 0.16)' : 'rgba(52, 211, 153, 0.16)';
      ctx.strokeStyle = isMoving ? '#fbbf24' : '#34d399';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(16, 14, 248, 52, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isMoving ? '#fbbf24' : '#34d399';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(isMoving ? '⚡ DESLIZANDO (Cinético)' : '🛑 REPOUSO (Estático)', 28, 35);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(`f_máx=${f.fStaticMax.toFixed(1)}N | θ_crit=${f.thetaCrit.toFixed(1)}°`, 28, 54);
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
