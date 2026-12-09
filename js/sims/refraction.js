import { addSlider, addSelect, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';

const MEDIA = {
  air:     { name: 'Ar (n = 1,00)', n: 1.00, color: 'rgba(15, 23, 42, 0.25)' },
  water:   { name: 'Água (n = 1,33)', n: 1.33, color: 'rgba(14, 165, 233, 0.22)' },
  glass:   { name: 'Vidro (n = 1,52)', n: 1.52, color: 'rgba(129, 140, 248, 0.24)' },
  diamond: { name: 'Diamante (n = 2,42)', n: 2.42, color: 'rgba(244, 114, 182, 0.24)' },
};

const RAINBOW = [
  { name: 'Vermelho', color: '#ef4444', dn: -0.025 },
  { name: 'Laranja',  color: '#f97316', dn: -0.015 },
  { name: 'Amarelo',  color: '#eab308', dn: -0.006 },
  { name: 'Verde',    color: '#22c55e', dn:  0.005 },
  { name: 'Ciano',    color: '#06b6d4', dn:  0.016 },
  { name: 'Azul',     color: '#3b82f6', dn:  0.028 },
  { name: 'Violeta',  color: '#a855f7', dn:  0.042 },
];

// 2D ray-segment intersection helper for exact Prism ray tracing
function intersectRaySeg(ox, oy, dx, dy, ax, ay, bx, by) {
  const sx = bx - ax, sy = by - ay;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const t = ((ax - ox) * sy - (ay - oy) * sx) / denom;
  const u = ((ax - ox) * dy - (ay - oy) * dx) / denom;
  if (t > 1e-3 && u >= 0 && u <= 1) {
    return { t, x: ox + dx * t, y: oy + dy * t };
  }
  return null;
}

// Vector Snell refraction (d = unit incident dir, nVec = unit normal opposing d)
function refract2D(dx, dy, nx, ny, n1, n2) {
  let dot = dx * nx + dy * ny;
  if (dot > 0) { nx = -nx; ny = -ny; dot = -dot; }
  const cosI = -dot;
  const ratio = n1 / n2;
  const sinT2 = ratio * ratio * (1 - cosI * cosI);
  if (sinT2 > 1) {
    // Total Internal Reflection!
    return { tir: true, dx: dx + 2 * cosI * nx, dy: dy + 2 * cosI * ny };
  }
  const cosT = Math.sqrt(1 - sinT2);
  return {
    tir: false,
    dx: ratio * dx + (ratio * cosI - cosT) * nx,
    dy: ratio * dy + (ratio * cosI - cosT) * ny,
  };
}

export const refractionSim = {
  id: 'refraction',
  year: 2,
  yearLabel: '2º Ano • Óptica Geométrica',
  cap: 'Cap. 13 — Refração, Reflexão Total e Dispersão',
  title: 'Refração: Lei de Snell, Prisma e Fibra Óptica',
  desc: 'Arraste o laser na tela para testar a Lei de Snell e o Ângulo Limite (Reflexão Total), gire o Prisma para dispersar luz branca em arco-íris ou guie feixes na Fibra Óptica!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'snell', // 'snell' | 'prism' | 'fiber' | 'diopter' | 'atomic'
      atomicPhase: 0,
      theta1: 42,
      n1: 1.52,
      n2: 1.00,
      prismAngle: 0,
      prismBaseN: 1.54,
      fiberAngle: 22,
      fiberCoreN: 1.52,
      fiberCladN: 1.38,
      // Mode 4: Flat Diopter (Apparent Depth of Fish in Pool!)
      fish: { x: 460, y: 400 },
      obsEye: { x: 250, y: 92 },
      poolN: 1.33,
      showNormals: true,
      dragging: null,
    };

    const syncDerivedN = () => {
      state.prismBaseN = state.n1;
      state.fiberCoreN = state.n1;
      state.fiberCladN = Math.min(state.n2, state.n1 - 0.02);
    };

    const swapBtn = document.createElement('button');
    swapBtn.className = 'btn';
    swapBtn.textContent = '⇅ Inverter Meios (n₁ ↔ n₂)';
    swapBtn.onclick = () => {
      const tmp = state.n1;
      state.n1 = state.n2;
      state.n2 = tmp;
      syncDerivedN();
      n1Slider.setDisplayValue(Number(state.n1.toFixed(2)));
      n2Slider.setDisplayValue(Number(state.n2.toFixed(2)));
    };
    actionsEl.appendChild(swapBtn);

    addButtonGroup(controlsEl, {
      label: 'Experimento Óptico',
      columns: 2,
      value: state.mode,
      options: [
        { value: 'snell', label: 'Lei de Snell' },
        { value: 'prism', label: 'Prisma 🌈' },
        { value: 'fiber', label: 'Fibra Óptica' },
        { value: 'diopter', label: 'Dioptro (Peixe 🐟)' },
        { value: 'atomic', label: '⚛️ Visão Atômica (v=c/n)' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addSelect(controlsEl, {
      label: 'Preset Meio 1 (Superior)',
      value: 'glass',
      options: Object.entries(MEDIA).map(([k, m]) => ({ value: k, label: m.name })),
      onChange: (k) => { state.n1 = MEDIA[k].n; syncDerivedN(); n1Slider.setDisplayValue(state.n1); },
    });

    addSelect(controlsEl, {
      label: 'Preset Meio 2 (Inferior)',
      value: 'air',
      options: Object.entries(MEDIA).map(([k, m]) => ({ value: k, label: m.name })),
      onChange: (k) => { state.n2 = MEDIA[k].n; syncDerivedN(); n2Slider.setDisplayValue(state.n2); },
    });

    const n1Slider = addSlider(controlsEl, {
      label: 'Índice n₁ (ou Núcleo/Prisma)',
      min: 1.00, max: 2.42, step: 0.02, value: state.n1, unit: '',
      onChange: (v) => { state.n1 = v; state.prismBaseN = v; state.fiberCoreN = v; },
    });

    const n2Slider = addSlider(controlsEl, {
      label: 'Índice n₂ (ou Casca da Fibra)',
      min: 1.00, max: 2.42, step: 0.02, value: state.n2, unit: '',
      onChange: (v) => { state.n2 = v; state.fiberCladN = Math.min(v, state.fiberCoreN - 0.02); },
    });

    const angSlider = addSlider(controlsEl, {
      label: 'Ângulo do Laser (θ₁)',
      min: 0, max: 88, step: 1, value: state.theta1, unit: '°',
      onChange: (v) => { state.theta1 = v; state.fiberAngle = Math.min(68, v); },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar retas Normais',
      checked: state.showNormals,
      onChange: (v) => { state.showNormals = v; },
    });

    addFormulaBox(controlsEl, [
      'n₁·sen(θ₁) = n₂·sen(θ₂)   [Lei de Snell]',
      'Ângulo Limite: sen(θ_L) = n₂ / n₁  (n₁ > n₂)',
      'Arraste o laser (ou gire o prisma) direto na tela!'
    ]);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    const getLaserPos = () => {
      if (state.mode === 'snell') {
        const rad = (state.theta1 * Math.PI) / 180;
        return { x: cx - Math.sin(rad) * 195, y: cy - Math.cos(rad) * 195 };
      } else if (state.mode === 'prism') {
        const rad = ((state.theta1 - 35) * Math.PI) / 180;
        return { x: 115, y: cy + 25 + Math.sin(rad) * 120 };
      } else {
        const rad = (state.fiberAngle * Math.PI) / 180;
        return { x: 140 - Math.cos(rad) * 95, y: cy + Math.sin(rad) * 95 };
      }
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const lp = getLaserPos();

      if (state.mode === 'diopter') {
        if (Math.hypot(mx - state.fish.x, my - state.fish.y) < 34) state.dragging = 'fish';
        else if (Math.hypot(mx - state.obsEye.x, my - state.obsEye.y) < 34) state.dragging = 'obsEye';
        return;
      }
      if (Math.hypot(mx - lp.x, my - lp.y) < 34) {
        state.dragging = 'laser';
      } else if (state.mode === 'prism' && Math.hypot(mx - cx, my - cy) < 145) {
        state.dragging = 'prism';
      } else if (state.mode === 'snell' && my < cy) {
        state.dragging = 'laser';
        updateDrag(mx, my);
      } else if (state.mode === 'fiber' && mx < 190) {
        state.dragging = 'laser';
        updateDrag(mx, my);
      }
    };

    const updateDrag = (mx, my) => {
      if (state.dragging === 'laser') {
        if (state.mode === 'snell') {
          const dx = Math.max(0, cx - mx);
          const dy = Math.max(5, cy - my);
          state.theta1 = Math.round(Math.max(0, Math.min(88, (Math.atan2(dx, dy) * 180) / Math.PI)));
          angSlider.setDisplayValue(state.theta1);
        } else if (state.mode === 'prism') {
          const frac = Math.max(-1, Math.min(1, (my - (cy + 25)) / 120));
          state.theta1 = Math.round(35 + (Math.asin(frac) * 180) / Math.PI);
          angSlider.setDisplayValue(Math.max(0, Math.min(88, state.theta1)));
        } else if (state.mode === 'fiber') {
          const deg = Math.round(Math.max(-68, Math.min(68, (Math.atan2(my - cy, 140 - mx) * 180) / Math.PI)));
          state.fiberAngle = deg;
          angSlider.setDisplayValue(Math.abs(deg));
        }
      } else if (state.dragging === 'prism') {
        state.prismAngle = Math.atan2(my - cy, mx - cx) + Math.PI / 2;
      } else if (state.dragging === 'fish') {
        state.fish.x = Math.max(120, Math.min(canvas.width - 120, mx));
        state.fish.y = Math.max(cy + 42, Math.min(canvas.height - 32, my));
      } else if (state.dragging === 'obsEye') {
        state.obsEye.x = Math.max(90, Math.min(canvas.width - 90, mx));
        state.obsEye.y = Math.max(48, Math.min(cy - 45, my));
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      updateDrag((e.clientX - rect.left) * (canvas.width / rect.width), (e.clientY - rect.top) * (canvas.height / rect.height));
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update() {
      if (state.mode === 'snell') {
        const rad1 = (state.theta1 * Math.PI) / 180;
        const sin2 = (state.n1 / state.n2) * Math.sin(rad1);
        const tir = sin2 >= 1;
        const deg2 = tir ? null : (Math.asin(sin2) * 180) / Math.PI;
        const thetaL = state.n1 > state.n2 ? (Math.asin(state.n2 / state.n1) * 180) / Math.PI : null;

        const v1 = 3.0 / state.n1;
        const v2 = 3.0 / state.n2;
        setTelemetry(telemetryEl, [
          ['n₁ / n₂', `${state.n1.toFixed(2)} / ${state.n2.toFixed(2)}`],
          ['v₁ / v₂ (×10⁸ m/s)', `${v1.toFixed(2)} / ${v2.toFixed(2)}`],
          ['θ₁ / θ₂', tir ? `${state.theta1}° / REFLEXÃO TOTAL!` : `${state.theta1}° / ${deg2.toFixed(1)}°`],
          ['Ângulo Limite θ_L', thetaL ? `${thetaL.toFixed(1)}°` : 'Não há (n₁ ≤ n₂)'],
        ]);
      } else if (state.mode === 'diopter') {
        const nLiq = Math.max(1.05, state.n1 > 1.05 ? state.n1 : 1.33);
        const hReal = (state.fish.y - cy) / 50; // meters
        const hApp = hReal * (1.0 / nLiq);
        setTelemetry(telemetryEl, [
          ['Meio Líquido', `n = ${nLiq.toFixed(2)} (v = ${(3.0 / nLiq).toFixed(2)}×10⁸ m/s)`],
          ['Prof. Real (h)', `${hReal.toFixed(2)} m`],
          ['Prof. Aparente (h\')', `${hApp.toFixed(2)} m (mais raso!)`],
          ['Razão h\'/h', `${(1 / nLiq).toFixed(2)} (= n_ar / n_liq)`],
        ]);
      } else if (state.mode === 'prism') {
        setTelemetry(telemetryEl, [
          ['Meio', `Prisma (n_médio = ${state.prismBaseN.toFixed(2)})`],
          ['Dispersão', 'n_violeta > n_vermelho (violeta desvia mais!)'],
          ['Interação', 'Arraste o laser ou gire o prisma com o mouse!'],
        ]);
      } else {
        const coreN = Math.max(1.1, state.fiberCoreN);
        const cladN = Math.min(coreN - 0.02, Math.max(1.0, state.fiberCladN));
        const thetaL = (Math.asin(cladN / coreN) * 180) / Math.PI;
        const inRad = Math.asin(Math.min(0.999, Math.sin((Math.abs(state.fiberAngle) * Math.PI) / 180) / coreN));
        const wallIncDeg = 90 - (inRad * 180) / Math.PI;
        const guided = wallIncDeg >= thetaL;
        setTelemetry(telemetryEl, [
          ['n_núcleo / n_casca', `${coreN.toFixed(2)} / ${cladN.toFixed(2)}`],
          ['θ_parede / θ_L', `${wallIncDeg.toFixed(1)}° / ${thetaL.toFixed(1)}°`],
          ['Status', guided ? '✅ Sinal Guiado (Reflexão Total)' : '⚠️ Luz escapando pela casca!'],
        ]);
      }
    }

    function drawSnell(w, h) {
      // Top & bottom media backgrounds
      const colForN = (n) => (n <= 1.05 ? 'rgba(15, 23, 42, 0.2)' : n <= 1.4 ? 'rgba(14, 165, 233, 0.18)' : n <= 1.8 ? 'rgba(129, 140, 248, 0.22)' : 'rgba(244, 114, 182, 0.22)');
      ctx.fillStyle = colForN(state.n1);
      ctx.fillRect(0, 0, w, cy);
      ctx.fillStyle = colForN(state.n2);
      ctx.fillRect(0, cy, w, h - cy);

      // Interface & Normal
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();

      if (state.showNormals) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(cx, 20); ctx.lineTo(cx, h - 20); ctx.stroke();
        ctx.setLineDash([]);
      }

      // Graduated Circular Protractor around incidence point (ticks every 15°, labels at 30° & 60°)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, 130, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      for (let deg = 15; deg < 90; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const rIn = deg % 30 === 0 ? 120 : 124;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          ctx.beginPath();
          ctx.moveTo(cx + sx * Math.sin(rad) * rIn, cy + sy * Math.cos(rad) * rIn);
          ctx.lineTo(cx + sx * Math.sin(rad) * 130, cy + sy * Math.cos(rad) * 130);
          ctx.stroke();
        }
        if (deg === 30 || deg === 60) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
          ctx.fillText(`${deg}°`, cx - Math.sin(rad) * 110, cy - Math.cos(rad) * 110 + 4);
          ctx.fillText(`${deg}°`, cx + Math.sin(rad) * 110, cy + Math.cos(rad) * 110 + 4);
        }
      }

      // Mark Critical Angle θ_L on protractor if n1 > n2
      if (state.n1 > state.n2) {
        const radL = Math.asin(state.n2 / state.n1);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - Math.sin(radL) * 145, cy - Math.cos(radL) * 145);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`θ_L=${((radL * 180) / Math.PI).toFixed(0)}°`, cx - Math.sin(radL) * 148, cy - Math.cos(radL) * 148);
      }

      // Incident Laser Ray
      const lp = getLaserPos();
      const rad1 = (state.theta1 * Math.PI) / 180;
      const sin2 = (state.n1 / state.n2) * Math.sin(rad1);
      const tir = sin2 >= 1;

      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(lp.x, lp.y); ctx.lineTo(cx, cy); ctx.stroke();

      // Reflected Ray (100% intense in TIR, partial otherwise)
      ctx.globalAlpha = tir ? 1.0 : 0.35 + 0.5 * Math.pow(Math.sin(rad1), 3);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(rad1) * 280, cy - Math.cos(rad1) * 280);
      ctx.stroke();

      // Refracted Ray (if not TIR)
      if (!tir) {
        const rad2 = Math.asin(sin2);
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.sin(rad2) * 280, cy + Math.cos(rad2) * 280);
        ctx.stroke();
      }
      ctx.restore();

      // Draggable Laser Pointer Body
      ctx.save();
      ctx.translate(lp.x, lp.y);
      ctx.rotate(Math.atan2(cy - lp.y, cx - lp.x));
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-24, -10, 44, 20, 6); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Meio 1: n₁ = ${state.n1.toFixed(2)}`, 18, 28);
      ctx.fillText(`Meio 2: n₂ = ${state.n2.toFixed(2)}`, 18, cy + 28);
      if (tir) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚡ REFLEXÃO TOTAL INTERNA (θ₁ ≥ θ_L)', cx, h - 26);
      }
    }

    function drawPrism(w, h) {
      // Equilateral glass prism centered at (cx, cy), rotatable!
      const R = 128;
      const verts = [0, 1, 2].map((k) => {
        const a = state.prismAngle - Math.PI / 2 + (k * Math.PI * 2) / 3;
        return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R };
      });
      const edges = [
        [verts[0], verts[1]],
        [verts[1], verts[2]],
        [verts[2], verts[0]],
      ];

      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      ctx.lineTo(verts[1].x, verts[1].y);
      ctx.lineTo(verts[2].x, verts[2].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Visual rotation handle on top prism vertex
      drawHandle(ctx, verts[0].x, verts[0].y, state.dragging === 'prism', '#38bdf8', 8);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('↻ girar', verts[0].x, verts[0].y - 16);

      // White Light Source on left
      const lp = getLaserPos();
      const tx = cx - 22, ty = cy - 5;
      const dLen = Math.hypot(tx - lp.x, ty - lp.y) || 1;
      const dx0 = (tx - lp.x) / dLen, dy0 = (ty - lp.y) / dLen;

      // Find first face hit
      let bestHit = null, bestEdgeIdx = -1;
      edges.forEach(([a, b], idx) => {
        const hit = intersectRaySeg(lp.x, lp.y, dx0, dy0, a.x, a.y, b.x, b.y);
        if (hit && (!bestHit || hit.t < bestHit.t)) { bestHit = hit; bestEdgeIdx = idx; }
      });

      // Draw incoming white beam
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y);
      ctx.lineTo(bestHit ? bestHit.x : lp.x + dx0 * 700, bestHit ? bestHit.y : lp.y + dy0 * 700);
      ctx.stroke();
      ctx.restore();

      // Trace all 7 monochromatic rays through the prism!
      if (bestHit) {
        const [ea, eb] = edges[bestEdgeIdx];
        const elen = Math.hypot(eb.x - ea.x, eb.y - ea.y) || 1;
        const n1x = -(eb.y - ea.y) / elen, n1y = (eb.x - ea.x) / elen;

        if (state.showNormals) {
          ctx.save();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(bestHit.x - n1x * 46, bestHit.y - n1y * 46);
          ctx.lineTo(bestHit.x + n1x * 46, bestHit.y + n1y * 46);
          ctx.stroke();
          ctx.restore();
        }

        for (const band of RAINBOW) {
          const nGlass = Math.max(1.08, state.prismBaseN + band.dn * 1.4);
          const r1 = refract2D(dx0, dy0, n1x, n1y, 1.0, nGlass);
          // Find exit edge hit
          let hit2 = null, e2Idx = -1;
          edges.forEach(([a, b], idx) => {
            if (idx === bestEdgeIdx) return;
            const h2 = intersectRaySeg(bestHit.x, bestHit.y, r1.dx, r1.dy, a.x, a.y, b.x, b.y);
            if (h2 && (!hit2 || h2.t < hit2.t)) { hit2 = h2; e2Idx = idx; }
          });

          ctx.save();
          ctx.strokeStyle = band.color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(bestHit.x, bestHit.y);
          if (hit2) {
            ctx.lineTo(hit2.x, hit2.y);
            const [a2, b2] = edges[e2Idx];
            const len2 = Math.hypot(b2.x - a2.x, b2.y - a2.y) || 1;
            const n2x = -(b2.y - a2.y) / len2, n2y = (b2.x - a2.x) / len2;
            const r2 = refract2D(r1.dx, r1.dy, n2x, n2y, nGlass, 1.0);
            if (r2.tir) {
              // Internal reflection to 3rd face (Porro prism!)
              let hit3 = null, e3Idx = -1;
              edges.forEach(([a, b], idx) => {
                if (idx === e2Idx) return;
                const h3 = intersectRaySeg(hit2.x, hit2.y, r2.dx, r2.dy, a.x, a.y, b.x, b.y);
                if (h3 && (!hit3 || h3.t < hit3.t)) { hit3 = h3; e3Idx = idx; }
              });
              if (hit3) {
                ctx.lineTo(hit3.x, hit3.y);
                const [a3, b3] = edges[e3Idx];
                const len3 = Math.hypot(b3.x - a3.x, b3.y - a3.y) || 1;
                const n3x = -(b3.y - a3.y) / len3, n3y = (b3.x - a3.x) / len3;
                const r3 = refract2D(r2.dx, r2.dy, n3x, n3y, nGlass, 1.0);
                ctx.lineTo(hit3.x + r3.dx * 460, hit3.y + r3.dy * 460);
              } else {
                ctx.lineTo(hit2.x + r2.dx * 460, hit2.y + r2.dy * 460);
              }
            } else {
              ctx.lineTo(hit2.x + r2.dx * 460, hit2.y + r2.dy * 460);
            }
          } else {
            ctx.lineTo(bestHit.x + r1.dx * 300, bestHit.y + r1.dy * 300);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draggable White Lamp
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lp.x, lp.y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Dispersão da Luz Branca — Arraste a fonte ou gire o prisma!', cx, 32);
    }

    function drawFiber(w, h) {
      const coreTop = cy - 48, coreBot = cy + 48;
      const cladTop = cy - 86, cladBot = cy + 86;
      const fStart = 145, fEnd = w - 40;

      // Cladding (casca) & Core (núcleo)
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.fillRect(fStart, cladTop, fEnd - fStart, cladBot - cladTop);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(fStart, coreTop, fEnd - fStart, coreBot - coreTop);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(fStart, coreTop, fEnd - fStart, coreBot - coreTop);

      const coreN = Math.max(1.1, state.fiberCoreN);
      const cladN = Math.min(coreN - 0.02, Math.max(1.0, state.fiberCladN));
      const lp = getLaserPos();

      // Incident air ray to fiber entry face (x = fStart, y = cy)
      const dxAir = fStart - lp.x, dyAir = cy - lp.y;
      const dLen = Math.hypot(dxAir, dyAir) || 1;
      const uxAir = dxAir / dLen, uyAir = dyAir / dLen;

      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y);
      ctx.lineTo(fStart, cy);

      // Refract into fiber core (normal = (-1, 0))
      const rIn = refract2D(uxAir, uyAir, -1, 0, 1.0, coreN);
      let rx = fStart, ry = cy, rdx = rIn.dx, rdy = rIn.dy;
      let escaped = false;

      for (let bounce = 0; bounce < 10; bounce++) {
        if (Math.abs(rdy) < 1e-4) {
          ctx.lineTo(fEnd, ry);
          break;
        }
        const targetY = rdy > 0 ? coreBot : coreTop;
        const tHit = (targetY - ry) / rdy;
        const hitX = rx + rdx * tHit;
        if (hitX >= fEnd) {
          const tEnd = (fEnd - rx) / rdx;
          ctx.lineTo(fEnd, ry + rdy * tEnd);
          break;
        }
        ctx.lineTo(hitX, targetY);
        rx = hitX; ry = targetY;
        const ny = targetY === coreTop ? 1 : -1;
        const rWall = refract2D(rdx, rdy, 0, ny, coreN, cladN);
        if (rWall.tir) {
          rdx = rWall.dx; rdy = rWall.dy;
        } else {
          // Escapes through cladding!
          escaped = true;
          ctx.stroke();
          ctx.strokeStyle = '#f87171';
          ctx.shadowColor = '#f87171';
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + rWall.dx * 160, ry + rWall.dy * 160);
          ctx.stroke();
          break;
        }
      }
      if (!escaped) ctx.stroke();
      ctx.restore();

      // Draggable entry laser
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lp.x, lp.y, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Fibra Óptica (n_núcleo = ${coreN.toFixed(2)} | n_casca = ${cladN.toFixed(2)}) — Arraste o laser de entrada!`, cx, 36);
    }

    function drawDiopterFish(w, h) {
      const nLiq = Math.max(1.05, state.n1 > 1.05 ? state.n1 : 1.33);
      const hPx = state.fish.y - cy;
      const hAppPx = hPx / nLiq;
      const appY = cy + hAppPx;

      // Water region below cy
      ctx.fillStyle = 'rgba(14, 165, 233, 0.24)';
      ctx.fillRect(0, cy, w, h - cy);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();

      // Trace 2 real refracted rays from real fish -> water surface -> eye, plus dashed extensions to Apparent Fish!
      const offsets = [-22, +22];
      for (const off of offsets) {
        // Approximate refraction interface crossing point xSurf aligned between Apparent Fish and Observer Eye!
        const tSurf = (cy - appY) / (state.obsEye.y - appY);
        const xSurf = state.fish.x + (state.obsEye.x - state.fish.x) * tSurf + off * 0.45;

        // Real ray: Real Fish -> Surface -> Observer Eye
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(state.fish.x, state.fish.y);
        ctx.lineTo(xSurf, cy);
        ctx.lineTo(state.obsEye.x, state.obsEye.y);
        ctx.stroke();

        // Virtual straight dashed extension backward from Eye through Surface to Apparent Fish!
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xSurf, cy);
        ctx.lineTo(state.fish.x, appY);
        ctx.stroke();
        ctx.restore();
      }

      // Depth dimension guides h and h'
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(state.fish.x + 56, cy); ctx.lineTo(state.fish.x + 56, state.fish.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`h real = ${(hPx / 50).toFixed(2)} m`, state.fish.x + 64, state.fish.y);
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(`h' aparente = ${(hAppPx / 50).toFixed(2)} m`, state.fish.x + 64, appY);

      // Apparent Translucent Fish (shallower!) + crisp label
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.font = '32px Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🐟', state.fish.x, appY);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText('Peixe aparente', state.fish.x, appY - 22);
      ctx.restore();

      // Real Draggable Fish & Observer Eye
      ctx.font = '32px Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🐟', state.fish.x, state.fish.y);
      ctx.font = '28px Inter, sans-serif';
      ctx.fillText('👁️', state.obsEye.x, state.obsEye.y);
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Dioptro Plano (n = ${nLiq.toFixed(2)}): h' = h·(n_ar / n_água) — Arraste o peixe 🐟 ou o olho 👁️!`, w / 2, 30);
    }

    function drawAtomicRefraction(w, h) {
      const nMat = Math.max(1.0, state.n1);
      const slabL = w * 0.28, slabR = w * 0.72, cy = h * 0.50;
      const vFrac = 1 / nMat;

      // Transparent Material Slab (Glass / Water / Diamond)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.fillRect(slabL, 74, slabR - slabL, h - 148);
      ctx.strokeRect(slabL, 74, slabR - slabL, h - 148);

      // Labels for regions
      ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText('Vácuo (v = c)', slabL / 2, 62);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`Meio Transparente (n = ${nMat.toFixed(2)} → v = ${(vFrac * 100).toFixed(0)}% c)`, w / 2, 62);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Vácuo (volta a v = c!)', (slabR + w) / 2, 62);

      // Atomic lattice inside material: nuclei + oscillating electron clouds!
      const kVac = 0.045;
      const kMat = kVac * nMat; // shorter wavelength lambda = lambda0 / n!
      const omega = 5.2;
      const phaseAt = (x) => {
        if (x < slabL) return kVac * x - omega * state.atomicPhase;
        if (x <= slabR) return kVac * slabL + kMat * (x - slabL) - omega * state.atomicPhase;
        return kVac * slabL + kMat * (slabR - slabL) + kVac * (x - slabR) - omega * state.atomicPhase;
      };

      for (let gx = slabL + 34; gx <= slabR - 30; gx += 46) {
        const osc = Math.sin(phaseAt(gx)) * 14;
        for (let gy = 130; gy <= h - 130; gy += 68) {
          // Secondary wavelet ripple around oscillating electron
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.18)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(gx, gy + osc, 16 + Math.abs(osc) * 0.5, 0, Math.PI * 2); ctx.stroke();
          // Positive atomic nucleus (fixed)
          ctx.fillStyle = '#f87171';
          ctx.beginPath(); ctx.arc(gx, gy, 4, 0, Math.PI * 2); ctx.fill();
          // Electron cloud oscillating driven by the electric field!
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(gx, gy + osc, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Superposed Resulting Light Wave (wavelength compresses & phase speed slows inside!)
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let x = 20; x <= w - 20; x += 3) {
        const y = cy + Math.sin(phaseAt(x)) * 52;
        if (x === 20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#e2e8f0'; ctx.font = '600 12px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('A onda incidente faz os elétrons oscilarem; a superposição das ondas secundárias reduz a velocidade de fase para v = c/n!', w / 2, h - 26);

      setTelemetry(telemetryEl, [
        ['Índice de Refração n', `${nMat.toFixed(2)}`],
        ['Velocidade no Meio', `${(3e5 / nMat).toFixed(0)} km/s (${(vFrac * 100).toFixed(1)}% de c)`],
        ['Comprimento λ / λ₀', `${(vFrac * 100).toFixed(1)}%`],
        ['Frequência f', 'Constante (não muda!)'],
      ]);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      if (state.mode === 'snell') drawSnell(w, h);
      else if (state.mode === 'prism') drawPrism(w, h);
      else if (state.mode === 'fiber') drawFiber(w, h);
      else if (state.mode === 'atomic') drawAtomicRefraction(w, h);
      else drawDiopterFish(w, h);
    }

    const origUpdate = update;
    function updateWithAtomic(dt = 0.016) {
      state.atomicPhase += dt;
      if (state.mode !== 'atomic') origUpdate(dt);
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update: updateWithAtomic, draw, destroy };
  },
};
