import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const hydrodynamicsSim = {
  id: 'hydrodynamics',
  year: 1,
  yearLabel: '1º Ano • Hidrodinâmica',
  cap: 'Cap. 20 (Extensão) — Continuidade, Venturi e Bernoulli',
  title: 'Hidrodinâmica: Tubo de Venturi e Bernoulli',
  desc: 'Estreite o tubo de Venturi para ver o fluido acelerar e a pressão cair (Equação de Bernoulli), ou teste o teorema de Torricelli com furos em diferentes alturas.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'venturi', // 'venturi' | 'torricelli'
      playing: true,
      // Venturi
      flowRate: 0.08, // m³/s
      constriction: 0.45, // ratio r2/r1
      density: 1000, // kg/m³
      probeX: W * 0.5,
      particles: Array.from({ length: 75 }, () => ({ x: Math.random() * W, lane: (Math.random() - 0.5) * 1.7 })),
      // Torricelli
      waterLevel: 8.0, // m
      holeHeight: 2.5, // m from bottom
      // Airfoil
      aoaDeg: 8, // angle of attack
      airSpeed: 65, // m/s
      airPhase: 0,
      dragging: null,
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };
    actionsEl.append(btnPlay);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Experimento',
      value: state.mode,
      columns: 3,
      options: [
        { value: 'venturi', label: 'Venturi' },
        { value: 'torricelli', label: 'Torricelli' },
        { value: 'airfoil', label: 'Asa (Avião)' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'venturi') {
        addSlider(dynWrap, { label: 'Vazão (Q)', min: 0.02, max: 0.16, step: 0.01, value: state.flowRate, format: (v) => `${(v * 1000).toFixed(0)} L/s`, onChange: (v) => { state.flowRate = v; } });
        addSlider(dynWrap, { label: 'Estreitamento (r₂/r₁)', min: 0.30, max: 0.90, step: 0.05, value: state.constriction, format: (v) => `${Math.round(v * 100)}%`, onChange: (v) => { state.constriction = v; } });
        addSlider(dynWrap, { label: 'Densidade (ρ)', min: 700, max: 1400, step: 50, value: state.density, unit: ' kg/m³', onChange: (v) => { state.density = v; } });
        addFormulaBox(dynWrap, [
          'Continuidade: Q = A₁·v₁ = A₂·v₂',
          'Bernoulli: P₁ + ½ρv₁² = P₂ + ½ρv₂²',
          'Onde o tubo estreita, v aumenta e a pressão P cai!',
        ]);
      } else if (state.mode === 'torricelli') {
        addSlider(dynWrap, { label: 'Nível da água (H)', min: 3, max: 10, step: 0.5, value: state.waterLevel, unit: ' m', onChange: (v) => { state.waterLevel = v; if (state.holeHeight >= v) state.holeHeight = v - 0.5; } });
        addSlider(dynWrap, { label: 'Altura do furo (y)', min: 0.5, max: 9, step: 0.5, value: state.holeHeight, unit: ' m', onChange: (v) => { state.holeHeight = Math.min(state.waterLevel - 0.5, v); } });
        addFormulaBox(dynWrap, [
          'Teorema de Torricelli: v = √(2·g·h)  (h = H − y)',
          'Alcance horizontal: X = 2·√(h · y)',
          'Arraste o furo diretamente na parede do tanque!',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Ângulo de Ataque (α)', min: -4, max: 18, step: 1, value: state.aoaDeg, unit: '°', onChange: (v) => { state.aoaDeg = v; } });
        addSlider(dynWrap, { label: 'Velocidade do Ar (v)', min: 20, max: 120, step: 5, value: state.airSpeed, unit: ' m/s', onChange: (v) => { state.airSpeed = v; } });
        addFormulaBox(dynWrap, [
          'Bernoulli na Asa: ar acelera no extradorso → P_sup < P_inf',
          'Sustentação: L = ½ · ρ · v² · S · C_L(α)',
          'Acima de ~15° ocorre estol (perda de sustentação)!',
        ]);
      }
    }
    buildControls();

    const pipeY = H * 0.62;
    const baseR = 92;

    function pipeHalfHeight(x) {
      const mid = W * 0.5;
      const dist = (x - mid) / 145;
      const dip = Math.exp(-dist * dist);
      const minR = baseR * state.constriction;
      return baseR - (baseR - minR) * dip;
    }

    function fluidAt(x) {
      const rPx = pipeHalfHeight(x);
      const rM = (rPx / baseR) * 0.14; // 0.14 m radius
      const A = Math.PI * rM * rM;
      const v = state.flowRate / A;
      const r1 = 0.14;
      const v1 = state.flowRate / (Math.PI * r1 * r1);
      const P1 = 140000; // Pa
      const P = Math.max(10000, P1 + 0.5 * state.density * (v1 * v1 - v * v));
      return { rPx, A, v, P };
    }

    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };
    const onDown = (e) => {
      const p = getPointer(e);
      if (state.mode === 'venturi' && Math.hypot(p.x - state.probeX, p.y - pipeY) < 35) state.dragging = 'probe';
      else if (state.mode === 'torricelli') {
        const floorY = H - 65, pxPerM = 36;
        const holeY = floorY - state.holeHeight * pxPerM;
        if (Math.hypot(p.x - 310, p.y - holeY) < 28) state.dragging = 'hole';
      }
    };
    const onMove = (e) => {
      const p = getPointer(e);
      if (state.dragging === 'probe') {
        state.probeX = Math.max(90, Math.min(W - 90, p.x));
      } else if (state.dragging === 'hole') {
        const floorY = H - 65, pxPerM = 36;
        const ym = (floorY - p.y) / pxPerM;
        state.holeHeight = Math.max(0.5, Math.min(state.waterLevel - 0.5, Math.round(ym * 2) / 2));
      }
    };
    const onUp = () => { state.dragging = null; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    return {
      update(dt) {
        if (!state.playing) return;
        if (state.mode === 'airfoil') {
          state.airPhase += dt * state.airSpeed * 2.4;
          return;
        }
        if (state.mode !== 'venturi') return;
        for (const pt of state.particles) {
          const { v } = fluidAt(pt.x);
          pt.x += v * dt * 42;
          if (pt.x > W - 40) {
            pt.x = 40;
            pt.lane = (Math.random() - 0.5) * 1.75;
          }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        if (state.mode === 'venturi') {
          // Pipe interior
          ctx.beginPath();
          for (let x = 40; x <= W - 40; x += 6) {
            const y = pipeY - pipeHalfHeight(x);
            if (x === 40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          for (let x = W - 40; x >= 40; x -= 6) {
            ctx.lineTo(x, pipeY + pipeHalfHeight(x));
          }
          ctx.closePath();
          const pGrad = ctx.createLinearGradient(40, 0, W - 40, 0);
          pGrad.addColorStop(0, 'rgba(37, 99, 235, 0.36)');
          pGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.28)');
          pGrad.addColorStop(1, 'rgba(37, 99, 235, 0.36)');
          ctx.fillStyle = pGrad;
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Manometer columns at x = 160, W/2, W-160
          const cols = [170, W * 0.5, W - 170];
          cols.forEach((cx) => {
            const f = fluidAt(cx);
            const topWall = pipeY - f.rPx;
            const colH = Math.max(18, ((f.P - 20000) / 130000) * 185);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = 1.6;
            ctx.fillRect(cx - 10, topWall - 195, 20, 195);
            ctx.strokeRect(cx - 10, topWall - 195, 20, 195);

            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(cx - 8, topWall - colH, 16, colH);

            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${(f.P / 1000).toFixed(0)} kPa`, cx, topWall - 204);
          });

          // Flowing fluid particles
          for (const pt of state.particles) {
            const { rPx, v } = fluidAt(pt.x);
            const py = pipeY + pt.lane * (rPx - 10) * 0.55;
            const speedFrac = Math.min(1, v / 10);
            ctx.fillStyle = speedFrac > 0.5 ? '#fbbf24' : '#7dd3fc';
            ctx.beginPath();
            ctx.arc(pt.x, py, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Draggable sensor probe
          const fProbe = fluidAt(state.probeX);
          drawHandle(ctx, state.probeX, pipeY, state.dragging === 'probe', '#34d399', 8);
          drawArrow(ctx, state.probeX, pipeY, state.probeX + Math.min(95, fProbe.v * 14), pipeY, '#34d399', 2.8);

          const f1 = fluidAt(170);
          const f2 = fluidAt(W * 0.5);
          ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(`v₁ = ${f1.v.toFixed(1)} m/s (Alta P)`, 170, pipeY + baseR + 24);
          ctx.fillStyle = '#fbbf24';
          ctx.fillText(`v₂ = ${f2.v.toFixed(1)} m/s (Baixa P)`, W * 0.5, pipeY + baseR + 24);
          setTelemetry(telemetryEl, [
            ['Sonda: Vel. v', `${fProbe.v.toFixed(2)} m/s`],
            ['Sonda: Pressão P', `${(fProbe.P / 1000).toFixed(1)} kPa`],
            ['v₁ (largo) → v₂ (estreito)', `${f1.v.toFixed(2)} → ${f2.v.toFixed(2)} m/s`],
            ['ΔP (P₁ − P₂)', `${((f1.P - f2.P) / 1000).toFixed(1)} kPa`],
          ]);
        } else if (state.mode === 'torricelli') {
          // Torricelli tank
          const tankX = 120, tankW = 190, floorY = H - 65, pxPerM = 36;
          const tankH = 10.5 * pxPerM;
          const waterH = state.waterLevel * pxPerM;
          const holeY = floorY - state.holeHeight * pxPerM;
          const hDepth = Math.max(0.2, state.waterLevel - state.holeHeight);
          const vExit = Math.sqrt(2 * 9.8 * hDepth);
          const rangeM = 2 * Math.sqrt(hDepth * state.holeHeight);

          // Ground
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, floorY, W, H - floorY);

          // Water inside tank
          ctx.fillStyle = 'rgba(14, 165, 233, 0.42)';
          ctx.fillRect(tankX, floorY - waterH, tankW, waterH);

          // Tank walls
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(tankX, floorY - tankH);
          ctx.lineTo(tankX, floorY);
          ctx.lineTo(tankX + tankW, floorY);
          ctx.lineTo(tankX + tankW, floorY - tankH);
          ctx.stroke();

          // Hole
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(tankX + tankW - 3, holeY - 6, 8, 12);
          drawHandle(ctx, tankX + tankW, holeY, state.dragging === 'hole', '#fbbf24', 5.5);

          // Ghost dashed max-range jet at y = H/2
          const yMid = state.waterLevel / 2;
          const vMid = Math.sqrt(2 * 9.8 * yMid);
          const tMid = Math.sqrt((2 * yMid) / 9.8);
          ctx.save();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const ti = (i / 40) * tMid;
            const sx = tankX + tankW + (vMid * ti) * pxPerM;
            const sy = floorY - (yMid - 0.5 * 9.8 * ti * ti) * pxPerM;
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          ctx.restore();

          // Parabolic water jet
          const tFlight = Math.sqrt((2 * state.holeHeight) / 9.8);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i <= 50; i++) {
            const ti = (i / 50) * tFlight;
            const xm = vExit * ti;
            const ym = state.holeHeight - 0.5 * 9.8 * ti * ti;
            const sx = tankX + tankW + xm * pxPerM;
            const sy = floorY - ym * pxPerM;
            if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          // Range marker
          const hitX = tankX + tankW + rangeM * pxPerM;
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.arc(hitX, floorY, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = 'bold 12px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`X = ${rangeM.toFixed(2)} m`, hitX, floorY + 22);

          setTelemetry(telemetryEl, [
            ['Profundidade h', `${hDepth.toFixed(1)} m`],
            ['Vel. saída (√2gh)', `${vExit.toFixed(2)} m/s`],
            ['Tempo de queda', `${tFlight.toFixed(2)} s`],
            ['Alcance X', `${rangeM.toFixed(2)} m`],
            ['Alcance máx (H/2)', `${state.waterLevel.toFixed(2)} m`],
          ]);
        } else {
          // Airfoil Lift (Bernoulli)
          const cx = W * 0.48, cy = H * 0.52;
          const stall = state.aoaDeg > 15;
          const cl = stall ? 0.55 : Math.max(-0.2, 0.25 + state.aoaDeg * 0.095);
          const liftN = 0.5 * 1.225 * state.airSpeed * state.airSpeed * 12 * cl;

          // Streamlines
          for (let row = -5; row <= 5; row++) {
            const baseY = cy + row * 32;
            ctx.strokeStyle = row < 0 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = row < 0 ? 2 : 1.5;
            ctx.beginPath();
            for (let x = 20; x <= W - 20; x += 12) {
              const dx = (x - cx) / 140;
              const bump = Math.exp(-dx * dx);
              const defl = row < 0 ? -bump * (38 + state.aoaDeg * 1.8) / (1 + Math.abs(row) * 0.4) : bump * 16 / (1 + Math.abs(row) * 0.4);
              const turb = stall && row < 0 && x > cx ? Math.sin(x * 0.12 - state.airPhase * 0.15) * 14 : 0;
              const y = baseY + defl + turb;
              if (x === 20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Moving air dots (faster on top!)
            const topMult = row < 0 ? 1.45 : 0.9;
            for (let k = 0; k < 4; k++) {
              const px = ((state.airPhase * topMult + k * (W / 4) + Math.abs(row) * 40) % (W - 40)) + 20;
              const dx = (px - cx) / 140;
              const bump = Math.exp(-dx * dx);
              const defl = row < 0 ? -bump * (38 + state.aoaDeg * 1.8) / (1 + Math.abs(row) * 0.4) : bump * 16 / (1 + Math.abs(row) * 0.4);
              ctx.fillStyle = row < 0 ? '#38bdf8' : '#cbd5e1';
              ctx.beginPath();
              ctx.arc(px, baseY + defl, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Airfoil profile
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((-state.aoaDeg * Math.PI) / 180);
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-110, 4);
          ctx.quadraticCurveTo(-40, -48, 120, 4);
          ctx.quadraticCurveTo(-20, 18, -110, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Lift arrow
          const lLen = Math.max(-60, Math.min(130, liftN * 0.004));
          drawArrow(ctx, cx, cy, cx, cy - lLen, stall ? '#f43f5e' : '#34d399', 3.6);
          ctx.fillStyle = stall ? '#f43f5e' : '#34d399';
          ctx.font = 'bold 13px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(stall ? 'ESTOL! (Turbulência)' : `Sustentação L = ${(liftN / 1000).toFixed(1)} kN`, cx + 14, cy - lLen);

          setTelemetry(telemetryEl, [
            ['Velocidade do Ar', `${state.airSpeed} m/s (${Math.round(state.airSpeed * 3.6)} km/h)`],
            ['Ângulo de Ataque α', `${state.aoaDeg}°`],
            ['Coef. Sustentação C_L', `${cl.toFixed(2)}`],
            ['Sustentação L', `${(liftN / 1000).toFixed(2)} kN`],
            ['Regime', stall ? '⚠️ Estol (turbulento)' : 'Laminar ✓'],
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
