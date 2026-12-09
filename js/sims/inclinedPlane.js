import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const inclinedPlaneSim = {
  id: 'inclined-plane',
  year: 1,
  yearLabel: '1º Ano • Dinâmica',
  cap: 'Caps. 11 e 12 — Leis de Newton, Polias e Atrito',
  title: 'Dinâmica: Plano Inclinado, Polias, Carrinho e Avião',
  desc: 'Explore o diagrama de forças em 5 situações reais: Plano Inclinado, Polia Fixa (Atwood), Polia Móvel, Carrinho de Mercado (Puxar vs. Empurrar) e Voo de Avião. Ative o Modo DCL para isolar apenas as forças na grade.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      scenario: 'ramp', // 'ramp' | 'atwood' | 'movable' | 'cart' | 'plane'
      playing: true,
      showVectors: true,
      dclOnly: false,
      decomposeWeight: true,
      vecScale: 1.0,
      g: 9.8,
      // Ramp
      angle: 25, mass: 5, muS: 0.55, muK: 0.35, fExt: 0, s: 0.72, v: 0,
      // Atwood / Movable pulley
      m1: 4, m2: 7, pulY: 0, pulV: 0,
      // Shopping cart (pull vs push)
      cartMode: 'pull', // 'pull' | 'push'
      cartF: 45, cartAng: 30, cartMu: 0.25, cartX: 180, cartV: 0,
      // Airplane
      thrust: 50, drag: 35, lift: 50, weightP: 50, planeX: W * 0.35, planeY: H * 0.52, planeVx: 0, planeVy: 0,
      dragging: null,
    };

    const baseRightX = 690, baseY = 435, rampLenPx = 480, rampLenM = 10.0;

    // Prominent, visual time controls
    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn btn-primary';
    const syncPlay = () => { pauseBtn.textContent = state.playing ? '⏸ Pausar' : '▶ Iniciar'; };
    syncPlay();
    pauseBtn.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const stepBtn = document.createElement('button');
    stepBtn.className = 'btn';
    stepBtn.textContent = '⏭ +0,1s';
    stepBtn.onclick = () => { state.playing = false; syncPlay(); stepPhysics(0.1); };

    const resetBtn = document.createElement('button');
    resetBtn.className = 'btn';
    resetBtn.textContent = '↺ Reiniciar';
    resetBtn.onclick = () => {
      state.s = 0.78; state.v = 0;
      state.pulY = 0; state.pulV = 0;
      state.cartX = 180; state.cartV = 0;
      state.planeX = W * 0.35; state.planeY = H * 0.52; state.planeVx = 0; state.planeVy = 0;
      state.playing = true; syncPlay();
    };
    actionsEl.append(pauseBtn, stepBtn, resetBtn);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Situação-Problema (Forças)',
      value: state.scenario,
      columns: 2,
      options: [
        { value: 'ramp', label: '📐 Plano Inclinado' },
        { value: 'atwood', label: '⚙️ Polia Fixa' },
        { value: 'movable', label: '🏗️ Polia Móvel' },
        { value: 'cart', label: '🛒 Carrinho (Puxar/Emp.)' },
        { value: 'plane', label: '✈️ Voo de Avião' },
      ],
      onChange: (v) => { state.scenario = v; resetBtn.click(); buildControls(); },
    });
    addCheckbox(controlsEl, { label: 'Mostrar vetores de força', checked: state.showVectors, onChange: (v) => { state.showVectors = v; } });
    addCheckbox(controlsEl, { label: 'Modo Apenas DCL (Grade + Forças)', checked: state.dclOnly, onChange: (v) => { state.dclOnly = v; } });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.scenario === 'ramp') {
        addSlider(dynWrap, { label: 'Ângulo da Rampa (θ)', min: 5, max: 60, step: 1, value: state.angle, unit: '°', onChange: (v) => { state.angle = v; } });
        addSlider(dynWrap, { label: 'Massa do Bloco (m)', min: 1, max: 20, step: 1, value: state.mass, unit: ' kg', onChange: (v) => { state.mass = v; } });
        addSlider(dynWrap, { label: 'Atrito Estático (μₑ)', min: 0, max: 1.0, step: 0.05, value: state.muS, onChange: (v) => { state.muS = v; if (state.muK > v) state.muK = v; } });
        addSlider(dynWrap, { label: 'Atrito Cinético (μc)', min: 0, max: 0.9, step: 0.05, value: state.muK, onChange: (v) => { state.muK = Math.min(v, state.muS); } });
        addSlider(dynWrap, { label: 'Força Externa (F ∥ rampa)', min: -100, max: 100, step: 5, value: state.fExt, unit: ' N', onChange: (v) => { state.fExt = v; } });
        addCheckbox(dynWrap, { label: 'Decompor Peso (Pₓ e Pᵧ)', checked: state.decomposeWeight, onChange: (v) => { state.decomposeWeight = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'P_x = m g \\sin\\theta \\quad|\\quad N = P_y = m g \\cos\\theta' },
          { tex: 'f_{\\text{at,máx}} = \\mu_e N \\quad|\\quad \\theta_{\\text{crítico}} = \\arctan(\\mu_e)' },
        ]);
      } else if (state.scenario === 'atwood') {
        addSlider(dynWrap, { label: 'Massa Esquerda (m₁)', min: 1, max: 15, step: 1, value: state.m1, unit: ' kg', onChange: (v) => { state.m1 = v; } });
        addSlider(dynWrap, { label: 'Massa Direita (m₂)', min: 1, max: 15, step: 1, value: state.m2, unit: ' kg', onChange: (v) => { state.m2 = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'a = \\frac{m_2 - m_1}{m_1 + m_2} g' },
          { tex: 'T = \\frac{2 m_1 m_2}{m_1 + m_2} g' },
        ]);
      } else if (state.scenario === 'movable') {
        addSlider(dynWrap, { label: 'Massa da Carga (m)', min: 2, max: 30, step: 1, value: state.mass, unit: ' kg', onChange: (v) => { state.mass = v; } });
        addSlider(dynWrap, { label: 'Força Aplicada (F)', min: 0, max: 220, step: 5, value: state.cartF, unit: ' N', onChange: (v) => { state.cartF = v; } });
        addFormulaBox(dynWrap, [
          { tex: '2T = P \\Rightarrow F_{\\text{equilíbrio}} = \\frac{P}{2} = \\frac{m g}{2}' },
          { tex: 'a = \\frac{2F - m g}{m}' },
        ]);
      } else if (state.scenario === 'cart') {
        addButtonGroup(dynWrap, {
          label: 'Ação no Carrinho',
          value: state.cartMode,
          columns: 2,
          options: [{ value: 'pull', label: 'Puxar (↗ reduz N)' }, { value: 'push', label: 'Empurrar (↘ aumenta N)' }],
          onChange: (v) => { state.cartMode = v; },
        });
        addSlider(dynWrap, { label: 'Força F', min: 0, max: 120, step: 5, value: state.cartF, unit: ' N', onChange: (v) => { state.cartF = v; } });
        addSlider(dynWrap, { label: 'Ângulo da Alça (α)', min: 0, max: 60, step: 5, value: state.cartAng, unit: '°', onChange: (v) => { state.cartAng = v; } });
        addSlider(dynWrap, { label: 'Massa (m)', min: 2, max: 20, step: 1, value: state.mass, unit: ' kg', onChange: (v) => { state.mass = v; } });
        addSlider(dynWrap, { label: 'Atrito (μ)', min: 0, max: 0.7, step: 0.05, value: state.cartMu, onChange: (v) => { state.cartMu = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'F_x = F\\cos\\alpha \\quad|\\quad F_y = F\\sin\\alpha' },
          { tex: 'N_{\\text{puxar}} = P - F_y \\quad|\\quad N_{\\text{empurrar}} = P + F_y' },
        ]);
      } else {
        addSlider(dynWrap, { label: 'Empuxo (Motores E)', min: 0, max: 100, step: 5, value: state.thrust, unit: ' kN', onChange: (v) => { state.thrust = v; } });
        addSlider(dynWrap, { label: 'Arrasto do Ar (D)', min: 0, max: 100, step: 5, value: state.drag, unit: ' kN', onChange: (v) => { state.drag = v; } });
        addSlider(dynWrap, { label: 'Sustentação (Asas L)', min: 0, max: 100, step: 5, value: state.lift, unit: ' kN', onChange: (v) => { state.lift = v; } });
        addSlider(dynWrap, { label: 'Peso do Avião (P)', min: 10, max: 100, step: 5, value: state.weightP, unit: ' kN', onChange: (v) => { state.weightP = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'F_{Rx} = E - D \\quad|\\quad F_{Ry} = L - P' },
          'Voo de cruzeiro constante: E = D e L = P (1ª Lei de Newton)!',
        ]);
      }
    }
    buildControls();

    const getRampGeom = () => {
      const rad = (state.angle * Math.PI) / 180;
      const topX = baseRightX - Math.cos(rad) * rampLenPx;
      const topY = baseY - Math.sin(rad) * rampLenPx;
      const ux = -Math.cos(rad), uy = -Math.sin(rad);
      const nx = Math.sin(rad), ny = -Math.cos(rad);
      const bx = baseRightX + ux * (state.s * rampLenPx) + nx * 24;
      const by = baseY + uy * (state.s * rampLenPx) + ny * 24;
      return { rad, topX, topY, ux, uy, nx, ny, bx, by };
    };

    const computeRampForces = () => {
      const rad = (state.angle * Math.PI) / 180;
      const P = state.mass * state.g;
      const Px = P * Math.sin(rad);
      const Py = P * Math.cos(rad);
      const N = Py;
      const fDrive = state.fExt - Px;
      const fMaxS = state.muS * N;
      const fKin = state.muK * N;
      let fat = 0, a = 0, regime = 'Repouso';
      if (Math.abs(state.v) < 0.03) {
        if (Math.abs(fDrive) <= fMaxS + 1e-6) {
          fat = -fDrive; a = 0; regime = 'Atrito Estático (Parado)';
        } else {
          fat = -Math.sign(fDrive) * fKin;
          a = (fDrive + fat) / state.mass;
          regime = fDrive > 0 ? 'Subindo' : 'Deslizando';
        }
      } else {
        fat = -Math.sign(state.v) * fKin;
        a = (fDrive + fat) / state.mass;
        regime = state.v > 0 ? 'Subindo (Cinético)' : 'Deslizando (Cinético)';
      }
      return { P, Px, Py, N, fat, a, fRes: fDrive + fat, regime };
    };

    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };
    const onDown = (e) => {
      if (state.scenario !== 'ramp' || state.dclOnly) return;
      const p = getPointer(e);
      const g = getRampGeom();
      if (Math.hypot(p.x - g.topX, p.y - g.topY) < 24) state.dragging = 'ramp';
      else if (Math.hypot(p.x - g.bx, p.y - g.by) < 34) { state.dragging = 'block'; state.v = 0; }
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const p = getPointer(e);
      if (state.dragging === 'ramp') {
        const ang = Math.atan2(baseY - p.y, baseRightX - p.x) * (180 / Math.PI);
        state.angle = Math.max(5, Math.min(60, Math.round(ang)));
      } else if (state.dragging === 'block') {
        const g = getRampGeom();
        const proj = ((p.x - baseRightX) * g.ux + (p.y - baseY) * g.uy) / rampLenPx;
        state.s = Math.max(0.08, Math.min(0.92, proj));
        state.v = 0;
      }
    };
    const onUp = () => { state.dragging = null; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    function stepPhysics(dt) {
      if (state.scenario === 'ramp' && state.dragging !== 'block') {
        const f = computeRampForces();
        state.v += f.a * dt;
        if (Math.abs(f.a) < 0.01 && Math.abs(state.v) < 0.05) state.v = 0;
        state.s += (state.v / rampLenM) * dt;
        if (state.s < 0.07) { state.s = 0.07; state.v = 0; }
        if (state.s > 0.93) { state.s = 0.93; state.v = 0; }
      } else if (state.scenario === 'atwood') {
        const a = ((state.m2 - state.m1) / (state.m1 + state.m2)) * state.g;
        state.pulV += a * dt * 0.45;
        state.pulY += state.pulV * dt * 28;
        if (state.pulY > 95) { state.pulY = 95; state.pulV = 0; }
        if (state.pulY < -95) { state.pulY = -95; state.pulV = 0; }
      } else if (state.scenario === 'movable') {
        const a = (2 * state.cartF - state.mass * state.g) / state.mass;
        state.pulV += a * dt * 0.35;
        state.pulY = Math.max(-70, Math.min(70, state.pulY - state.pulV * dt * 18));
        if (Math.abs(state.pulY) >= 70) state.pulV = 0;
      } else if (state.scenario === 'cart') {
        const rad = (state.cartAng * Math.PI) / 180;
        const Fx = state.cartF * Math.cos(rad);
        const Fy = state.cartF * Math.sin(rad);
        const P = state.mass * state.g;
        const N = Math.max(0, state.cartMode === 'pull' ? P - Fy : P + Fy);
        const fMax = state.cartMu * N;
        const a = Fx > fMax ? (Fx - fMax) / state.mass : 0;
        state.cartV = a > 0 ? Math.min(18, state.cartV + a * dt) : state.cartV * Math.exp(-dt * 4);
        state.cartX += state.cartV * dt * 28;
        if (state.cartX > W - 90) { state.cartX = 120; }
      } else if (state.scenario === 'plane') {
        const ax = (state.thrust - state.drag) * 0.25;
        const ay = (state.weightP - state.lift) * 0.25;
        state.planeVx = Math.max(-140, Math.min(180, state.planeVx + ax * dt * 12));
        state.planeVy = Math.max(-90, Math.min(90, state.planeVy + ay * dt * 12));
        state.planeX += state.planeVx * dt;
        state.planeY += state.planeVy * dt;
        if (state.planeX > W - 70) state.planeX = 80;
        if (state.planeX < 60) state.planeX = W - 80;
        state.planeY = Math.max(70, Math.min(H - 70, state.planeY));
      }
    }

    function drawVecLabel(x, y, text, color) {
      ctx.save();
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      const tw = ctx.measureText(text).width + 10;
      ctx.fillStyle = 'rgba(7, 11, 23, 0.82)';
      ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 9, tw, 17, 4); ctx.fill();
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y);
      ctx.restore();
    }

    function drawStatusPill() {
      ctx.save();
      const col = state.playing ? '#34d399' : '#fbbf24';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(16, 16, 118, 26, 13); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.font = 'bold 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(state.playing ? '▶ RODANDO' : '⏸ PAUSADO', 75, 33);
      if (state.dclOnly) {
        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'left';
        ctx.fillText('MODO DCL ISOLADO (SOMENTE FORÇAS)', 148, 33);
      }
      ctx.restore();
    }

    return {
      update(dt) {
        if (state.playing) stepPhysics(dt);
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 36);
        drawStatusPill();

        if (state.scenario === 'ramp') {
          const g = getRampGeom();
          const f = computeRampForces();
          const fScale = 1.65 * state.vecScale;
          const bx = state.dclOnly ? W * 0.5 : g.bx;
          const by = state.dclOnly ? H * 0.5 : g.by;

          if (!state.dclOnly) {
            // Ramp triangle
            ctx.fillStyle = 'rgba(30, 58, 95, 0.42)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(baseRightX, baseY);
            ctx.lineTo(g.topX, baseY);
            ctx.lineTo(g.topX, g.topY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Angle label
            ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'right';
            ctx.fillText(`θ = ${state.angle}°`, baseRightX - 42, baseY - 10);
            drawHandle(ctx, g.topX, g.topY, state.dragging === 'ramp', '#38bdf8', 7);
          }

          // 1) DRAW VECTORS FIRST (BEHIND THE BLOCK!) so they NEVER overlap "5 kg"
          if (state.showVectors) {
            const pLen = Math.min(135, f.P * fScale);
            const nLen = Math.min(135, f.N * fScale);
            const pxLen = Math.min(125, f.Px * fScale);
            const pyLen = Math.min(125, f.Py * fScale);
            const fatLen = Math.min(125, Math.abs(f.fat) * fScale);

            // Weight P (down)
            drawArrow(ctx, bx, by, bx, by + pLen, '#f43f5e', 3);
            drawVecLabel(bx, by + pLen + 14, `P=${f.P.toFixed(0)}N`, '#f43f5e');

            // Normal N (perpendicular out of ramp)
            drawArrow(ctx, bx, by, bx + g.nx * nLen, by + g.ny * nLen, '#34d399', 3);
            drawVecLabel(bx + g.nx * (nLen + 18), by + g.ny * (nLen + 18), `N=${f.N.toFixed(0)}N`, '#34d399');

            if (state.decomposeWeight) {
              ctx.save(); ctx.setLineDash([4, 4]);
              drawArrow(ctx, bx, by, bx - g.ux * pxLen, by - g.uy * pxLen, '#fb7185', 2.4);
              drawArrow(ctx, bx, by, bx - g.nx * pyLen, by - g.ny * pyLen, '#93c5fd', 2.4);
              ctx.restore();
              drawVecLabel(bx - g.ux * (pxLen + 26), by - g.uy * (pxLen + 26), `Pₓ=${f.Px.toFixed(0)}N`, '#fb7185');
              drawVecLabel(bx - g.nx * (pyLen + 18), by - g.ny * (pyLen + 18), `Pᵧ=${f.Py.toFixed(0)}N`, '#93c5fd');
            }
            if (Math.abs(f.fat) > 0.5) {
              const sgn = Math.sign(f.fat);
              drawArrow(ctx, bx, by, bx + g.ux * sgn * fatLen, by + g.uy * sgn * fatLen, '#fbbf24', 3);
              drawVecLabel(bx + g.ux * sgn * (fatLen + 26), by + g.uy * sgn * (fatLen + 26) - 10, `f_at=${Math.abs(f.fat).toFixed(0)}N`, '#fbbf24');
            }
            if (Math.abs(state.fExt) > 0.5) {
              const fLen = Math.min(125, Math.abs(state.fExt) * fScale);
              const sgn = Math.sign(state.fExt);
              drawArrow(ctx, bx, by, bx + g.ux * sgn * fLen, by + g.uy * sgn * fLen, '#c084fc', 3);
              drawVecLabel(bx + g.ux * sgn * (fLen + 24), by + g.uy * sgn * (fLen + 24) + 12, `F=${Math.abs(state.fExt)}N`, '#c084fc');
            }
          }

          // 2) DRAW BLOCK ON TOP OF VECTOR ROOTS so "5 kg" is 100% crisp and legible!
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(g.rad);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.roundRect(-30, -21, 60, 42, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px JetBrains Mono, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${state.mass} kg`, 0, 0);
          ctx.restore();

          setTelemetry(telemetryEl, [
            ['P / Pₓ / N', `${f.P.toFixed(1)} / ${f.Px.toFixed(1)} / ${f.N.toFixed(1)} N`],
            ['Atrito f_at', `${Math.abs(f.fat).toFixed(1)} N`],
            ['Aceleração a', `${f.a.toFixed(2)} m/s²`],
            ['Velocidade v', `${state.v.toFixed(2)} m/s`],
            ['Regime', f.regime],
          ]);
        } else if (state.scenario === 'atwood') {
          const px = W * 0.5, py = 115, pr = 36;
          const y1 = 275 - state.pulY, y2 = 275 + state.pulY;
          const a = ((state.m2 - state.m1) / (state.m1 + state.m2)) * state.g;
          const T = (2 * state.m1 * state.m2 * state.g) / (state.m1 + state.m2);

          if (!state.dclOnly) {
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(px - pr, py); ctx.lineTo(px - pr, y1); ctx.moveTo(px + pr, py); ctx.lineTo(px + pr, y2); ctx.stroke();
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }

          const drawAtwoodBlock = (x, y, m, col) => {
            if (state.showVectors) {
              drawArrow(ctx, x, y, x, y - Math.min(115, T * 1.1), '#34d399', 3);
              drawVecLabel(x, y - Math.min(115, T * 1.1) - 14, `T=${T.toFixed(0)}N`, '#34d399');
              drawArrow(ctx, x, y, x, y + Math.min(125, m * state.g * 1.1), '#f43f5e', 3);
              drawVecLabel(x, y + Math.min(125, m * state.g * 1.1) + 14, `P=${(m * state.g).toFixed(0)}N`, '#f43f5e');
            }
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = col; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(x - 28, y - 22, 56, 44, 8); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(`${m} kg`, x, y);
          };
          drawAtwoodBlock(px - (state.dclOnly ? 120 : pr), state.dclOnly ? H * 0.5 : y1, state.m1, '#38bdf8');
          drawAtwoodBlock(px + (state.dclOnly ? 120 : pr), state.dclOnly ? H * 0.5 : y2, state.m2, '#f59e0b');

          setTelemetry(telemetryEl, [
            ['Tração T', `${T.toFixed(1)} N`],
            ['Aceleração a', `${a.toFixed(2)} m/s²`],
            ['P₁ / P₂', `${(state.m1 * state.g).toFixed(1)} / ${(state.m2 * state.g).toFixed(1)} N`],
          ]);
        } else if (state.scenario === 'movable') {
          const cx = W * 0.5, cy = state.dclOnly ? H * 0.5 : 270 + state.pulY;
          const P = state.mass * state.g;
          const a = (2 * state.cartF - P) / state.mass;
          if (!state.dclOnly) {
            ctx.fillStyle = '#334155'; ctx.fillRect(cx - 120, 60, 240, 12);
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(cx - 32, 72); ctx.lineTo(cx - 32, cy); ctx.moveTo(cx + 32, cy); ctx.lineTo(cx + 32, 95); ctx.stroke();
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(cx, cy, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
          if (state.showVectors) {
            const fL = Math.min(110, state.cartF * 0.85);
            drawArrow(ctx, cx - 24, cy, cx - 24, cy - fL, '#34d399', 3);
            drawArrow(ctx, cx + 24, cy, cx + 24, cy - fL, '#34d399', 3);
            drawVecLabel(cx, cy - fL - 14, `2F = ${(2 * state.cartF).toFixed(0)}N`, '#34d399');
            drawArrow(ctx, cx, cy + 48, cx, cy + 48 + Math.min(115, P * 0.55), '#f43f5e', 3);
            drawVecLabel(cx, cy + 48 + Math.min(115, P * 0.55) + 14, `P = ${P.toFixed(0)}N`, '#f43f5e');
          }
          ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.roundRect(cx - 32, cy + 36, 64, 42, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${state.mass} kg`, cx, cy + 57);

          setTelemetry(telemetryEl, [
            ['Peso P', `${P.toFixed(1)} N`],
            ['Força Equilíbrio (P/2)', `${(P / 2).toFixed(1)} N`],
            ['Força Aplicada F', `${state.cartF} N (2F = ${2 * state.cartF} N)`],
            ['Aceleração a', `${a.toFixed(2)} m/s²`],
          ]);
        } else if (state.scenario === 'cart') {
          const floorY = H - 105;
          const cx = state.dclOnly ? W * 0.5 : state.cartX;
          const cy = state.dclOnly ? H * 0.5 : floorY - 34;
          const rad = (state.cartAng * Math.PI) / 180;
          const Fx = state.cartF * Math.cos(rad);
          const Fy = state.cartF * Math.sin(rad);
          const P = state.mass * state.g;
          const N = Math.max(0, state.cartMode === 'pull' ? P - Fy : P + Fy);
          const fat = Math.min(Fx, state.cartMu * N);
          const a = (Fx - fat) / state.mass;

          if (!state.dclOnly) {
            ctx.fillStyle = '#1e293b'; ctx.fillRect(0, floorY, W, H - floorY);
          }
          if (state.showVectors) {
            const fyDir = state.cartMode === 'pull' ? -1 : 1;
            drawArrow(ctx, cx, cy, cx + Fx * 1.5, cy + fyDir * Fy * 1.5, '#c084fc', 3.2);
            drawVecLabel(cx + Fx * 1.5 + 14, cy + fyDir * Fy * 1.5 - 12, `F=${state.cartF}N`, '#c084fc');
            drawArrow(ctx, cx, cy, cx, cy - Math.min(130, N * 0.9), '#34d399', 3);
            drawVecLabel(cx, cy - Math.min(130, N * 0.9) - 14, `N=${N.toFixed(0)}N`, '#34d399');
            drawArrow(ctx, cx, cy, cx, cy + Math.min(130, P * 0.9), '#f43f5e', 3);
            drawVecLabel(cx, cy + Math.min(130, P * 0.9) + 14, `P=${P.toFixed(0)}N`, '#f43f5e');
            if (fat > 0.5) {
              drawArrow(ctx, cx, cy, cx - fat * 1.8, cy, '#fbbf24', 3);
              drawVecLabel(cx - fat * 1.8 - 22, cy - 14, `f_at=${fat.toFixed(0)}N`, '#fbbf24');
            }
          }
          // Cart body on top
          ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.roundRect(cx - 38, cy - 22, 76, 44, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${state.mass} kg`, cx, cy);

          setTelemetry(telemetryEl, [
            ['Ação', state.cartMode === 'pull' ? 'Puxar (N = P − F_y)' : 'Empurrar (N = P + F_y)'],
            ['Normal N', `${N.toFixed(1)} N`],
            ['Atrito f_at', `${fat.toFixed(1)} N`],
            ['Aceleração a', `${a.toFixed(2)} m/s²`],
          ]);
        } else {
          // Airplane 4 forces
          const px = state.dclOnly ? W * 0.5 : state.planeX;
          const py = state.dclOnly ? H * 0.5 : state.planeY;
          if (state.showVectors) {
            drawArrow(ctx, px, py, px + state.thrust * 1.5, py, '#38bdf8', 3.2);
            drawVecLabel(px + state.thrust * 1.5 + 16, py - 12, `Empuxo=${state.thrust}kN`, '#38bdf8');
            drawArrow(ctx, px, py, px - state.drag * 1.5, py, '#fbbf24', 3.2);
            drawVecLabel(px - state.drag * 1.5 - 16, py - 12, `Arrasto=${state.drag}kN`, '#fbbf24');
            drawArrow(ctx, px, py, px, py - state.lift * 1.5, '#34d399', 3.2);
            drawVecLabel(px, py - state.lift * 1.5 - 14, `Sustent.=${state.lift}kN`, '#34d399');
            drawArrow(ctx, px, py, px, py + state.weightP * 1.5, '#f43f5e', 3.2);
            drawVecLabel(px, py + state.weightP * 1.5 + 14, `Peso=${state.weightP}kN`, '#f43f5e');
          }
          ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + 44, py);
          ctx.lineTo(px - 36, py - 10);
          ctx.lineTo(px - 44, py - 24);
          ctx.lineTo(px - 24, py - 8);
          ctx.lineTo(px - 36, py + 10);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          const frx = state.thrust - state.drag, fry = state.lift - state.weightP;
          setTelemetry(telemetryEl, [
            ['F_Rx (E − D)', `${frx > 0 ? '+' : ''}${frx} kN`],
            ['F_Ry (L − P)', `${fry > 0 ? '+' : ''}${fry} kN`],
            ['Regime de Voo', frx === 0 && fry === 0 ? 'Voo de Cruzeiro (MRU ✓)' : `${fry > 0 ? 'Subindo' : fry < 0 ? 'Descendo' : 'Nivelado'} • ${frx > 0 ? 'Acelerando' : frx < 0 ? 'Freando' : 'v constante'}`],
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
