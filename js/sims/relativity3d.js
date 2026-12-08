import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';
import { createCamera3D, depthAlpha, drawPolygon3D } from '../engine3d.js';

export const relativity3dSim = {
  id: 'relativity-3d',
  year: 3,
  yearLabel: '3º Ano • Física Moderna',
  cap: 'Cap. 18 — Relatividade Especial (Lorentz e Relógio de Luz)',
  title: 'Relatividade Especial: Nave 3D e Relógio de Luz',
  desc: 'Varie a velocidade v/c (arrastando o gráfico γ ou usando os presets) e observe a Contração de Lorentz na nave 3D e a Dilatação Temporal no Relógio de Luz (Nave vs Terra)!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      beta: 0.866, // v/c (0 to 0.98) -> at 0.866, gamma = 2.00!
      playing: true,
      tEarth: 0,
      tShip: 0,
      draggingGraph: false,
      showPythagoras: true,
      L0: 100, // proper ship length in meters
    };

    const graphBox = { x: 535, y: 245, w: 280, h: 220 };
    const clockBox = { x: 24, y: 245, w: 492, h: 220 };

    const cam = createCamera3D(canvas, {
      rotX: 0.28,
      rotY: -0.42,
      autoSpin: 0.16,
      focal: 680,
      canDrag: (mx, my) => my < 235,
    });

    const getGamma = () => 1 / Math.sqrt(Math.max(0.005, 1 - state.beta * state.beta));

    const resetClocks = () => {
      state.tEarth = 0;
      state.tShip = 0;
    };

    const pulseBtn = document.createElement('button');
    pulseBtn.className = 'btn primary';
    pulseBtn.textContent = '✨ Reiniciar Relógios / Pulso';
    pulseBtn.onclick = resetClocks;

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    actionsEl.append(pulseBtn, pauseBtn);

    const betaSlider = addSlider(controlsEl, {
      label: 'Velocidade da Nave (v / c)',
      min: 0.0, max: 0.98, step: 0.01, value: state.beta,
      format: (v) => `${v.toFixed(2)} c`,
      onChange: (v) => { state.beta = v; },
    });

    addButtonGroup(controlsEl, {
      label: 'Presets Clássicos',
      columns: 2,
      value: '0.866',
      options: [
        { value: '0', label: 'Repouso (0 c)' },
        { value: '0.6', label: '0,60 c (γ = 1,25)' },
        { value: '0.866', label: '0,866 c (γ = 2,00)' },
        { value: '0.95', label: '0,95 c (γ = 3,20)' },
      ],
      onChange: (v) => {
        state.beta = parseFloat(v);
        betaSlider.setDisplayValue(state.beta);
        resetClocks();
      },
    });

    addCheckbox(controlsEl, {
      label: 'Triângulo de Pitágoras anotado',
      checked: state.showPythagoras,
      onChange: (v) => { state.showPythagoras = v; },
    });

    addFormulaBox(controlsEl, [
      'γ = 1 / √(1 − v²/c²)',
      'Dilatação do tempo: Δt = γ · Δt₀',
      'Contração do espaço: L = L₀ / γ',
      'Arraste a nave 3D, o gráfico γ ou clique no Relógio!'
    ]);

    // Canvas interaction: drag point on gamma graph OR click light clock to restart pulse
    const updateBetaFromGraphX = (mx) => {
      const axX = graphBox.x + 36;
      const plotW = graphBox.w - 52;
      const frac = Math.max(0, Math.min(0.98, (mx - axX) / plotW));
      state.beta = Math.round(frac * 100) / 100;
      betaSlider.setDisplayValue(state.beta);
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (mx >= graphBox.x && mx <= graphBox.x + graphBox.w && my >= graphBox.y && my <= graphBox.y + graphBox.h) {
        state.draggingGraph = true;
        updateBetaFromGraphX(mx);
        return;
      }
      if (mx >= clockBox.x && mx <= clockBox.x + clockBox.w && my >= clockBox.y && my <= clockBox.y + clockBox.h) {
        resetClocks();
      }
    };

    const onMove = (e) => {
      if (!state.draggingGraph) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      updateBetaFromGraphX(mx);
    };
    const onUp = () => { state.draggingGraph = false; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // 3D Spaceship wireframe vertices (normalized along X from -160 to +160)
    const shipVerts = [
      [165, 0, 0],     // 0: nose tip
      [45, -28, -28],  // 1: body front top-left
      [45, -28, 28],   // 2: body front top-right
      [45, 28, 28],    // 3: body front bot-right
      [45, 28, -28],   // 4: body front bot-left
      [-135, -34, -34],// 5: body back top-left
      [-135, -34, 34], // 6: body back top-right
      [-135, 34, 34],  // 7: body back bot-right
      [-135, 34, -34], // 8: body back bot-left
      [-145, -72, 0],  // 9: top fin
      [-145, 0, 82],   // 10: right wing tip
      [-145, 0, -82],  // 11: left wing tip
    ];
    const shipEdges = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [1, 2], [2, 3], [3, 4], [4, 1],
      [5, 6], [6, 7], [7, 8], [8, 5],
      [1, 5], [2, 6], [3, 7], [4, 8],
      [1, 9], [5, 9], [2, 10], [6, 10], [1, 11], [5, 11],
    ];
    const shipFaces = [
      { idx: [0, 1, 2], fill: 'rgba(56, 189, 248, 0.20)' },
      { idx: [0, 2, 3], fill: 'rgba(56, 189, 248, 0.16)' },
      { idx: [0, 3, 4], fill: 'rgba(30, 64, 175, 0.22)' },
      { idx: [0, 4, 1], fill: 'rgba(56, 189, 248, 0.16)' },
      { idx: [1, 2, 6, 5], fill: 'rgba(56, 189, 248, 0.14)' },
      { idx: [2, 3, 7, 6], fill: 'rgba(30, 64, 175, 0.18)' },
      { idx: [3, 4, 8, 7], fill: 'rgba(15, 23, 42, 0.28)' },
      { idx: [4, 1, 5, 8], fill: 'rgba(30, 64, 175, 0.18)' },
      { idx: [5, 6, 7, 8], fill: 'rgba(14, 165, 233, 0.22)' },
      { idx: [1, 5, 9], fill: 'rgba(129, 140, 248, 0.24)' },
      { idx: [2, 6, 10], fill: 'rgba(129, 140, 248, 0.22)' },
      { idx: [1, 5, 11], fill: 'rgba(129, 140, 248, 0.22)' },
    ];

    function update(dt) {
      cam.update(dt, state.playing);
      const gamma = getGamma();
      if (state.playing) {
        state.tEarth += dt;
        state.tShip += dt / gamma;
      }

      const L = state.L0 / gamma;
      setTelemetry(telemetryEl, [
        ['v / c', `${state.beta.toFixed(3)} c`],
        ['Fator γ', `${gamma.toFixed(2)}`],
        ['L (Terra)', `${L.toFixed(1)} m (de 100 m)`],
        ['Nave (Δt₀)', `${state.tShip.toFixed(2)} s`],
        ['Terra (Δt)', `${state.tEarth.toFixed(2)} s`],
      ]);
    }

    function drawShip3D(w) {
      const cx = w / 2, cy = 122;
      const gamma = getGamma();

      // Starfield streaking past proportional to beta
      ctx.save();
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 97 - state.tEarth * (35 + state.beta * 420)) % w + w) % w;
        const sy = 16 + ((i * 53) % 205);
        const streak = 2 + state.beta * 24;
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + streak, sy);
        ctx.stroke();
      }
      ctx.restore();

      // Proper-length ghost reference wireframe (L0, uncontracted)
      if (state.beta > 0.05) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.2;
        for (const [i, j] of shipEdges) {
          const a = shipVerts[i], b = shipVerts[j];
          const pa = cam.project(a[0], a[1], a[2], cx, cy, 1);
          const pb = cam.project(b[0], b[1], b[2], cx, cy, 1);
          ctx.beginPath();
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Lorentz-contracted 3D Spaceship (X scaled by 1/gamma!)
      ctx.save();
      const proj = shipVerts.map(([x, y, z]) => cam.project(x / gamma, y, z, cx, cy, 1));
      // Translucent filled fuselage faces sorted back-to-front (painter's order)
      const sortedFaces = shipFaces
        .map((f) => ({
          pts: f.idx.map((k) => proj[k]),
          fill: f.fill,
          z: f.idx.reduce((acc, k) => acc + proj[k].z, 0) / f.idx.length,
        }))
        .sort((a, b) => a.z - b.z);
      for (const f of sortedFaces) {
        drawPolygon3D(ctx, f.pts, f.fill, null, 0);
      }
      // Depth-cued glowing wireframe edges
      ctx.strokeStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 7;
      ctx.lineWidth = 2.0;
      for (const [i, j] of shipEdges) {
        ctx.globalAlpha = depthAlpha((proj[i].z + proj[j].z) * 0.5, 150, 0.30, 0.95);
        ctx.beginPath();
        ctx.moveTo(proj[i].sx, proj[i].sy);
        ctx.lineTo(proj[j].sx, proj[j].sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Thruster glow at tail
      const tail = cam.project(-145 / gamma, 0, 0, cx, cy, 1);
      const tGrad = ctx.createRadialGradient(tail.sx, tail.sy, 2, tail.sx, tail.sy, 18 + state.beta * 28);
      tGrad.addColorStop(0, '#fef08a');
      tGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.5)');
      tGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.shadowBlur = 0;
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.arc(tail.sx, tail.sy, 18 + state.beta * 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Contração de Lorentz 3D: L = L₀ / γ = ${(state.L0 / gamma).toFixed(1)} m  (tracejado = L₀ = 100 m) • Arraste p/ girar`,
        cx, 24
      );
    }

    function drawLightClocks() {
      const { x, y, w, h } = clockBox;
      const gamma = getGamma();

      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();
      ctx.stroke();

      // Divider between Ship Frame (left) and Earth Frame (right)
      const midX = x + 162;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(midX, y + 12);
      ctx.lineTo(midX, y + h - 12);
      ctx.stroke();

      const mirrorTop = y + 54;
      const mirrorBot = y + h - 46;
      const mirrorH = mirrorBot - mirrorTop;

      // --- Left: Ship Reference Frame (vertical bounce, proper time Δt0) ---
      const sx = x + 81;
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Referencial da NAVE', sx, y + 22);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillText(`Δt₀ = ${state.tShip.toFixed(2)} s`, sx, y + 38);

      // Mirrors
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - 28, mirrorTop - 4, 56, 5);
      ctx.fillRect(sx - 28, mirrorBot, 56, 5);

      // Vertical photon oscillation (1 round-trip every 2.0s of ship time)
      const shipCycle = (state.tShip % 2.0) / 2.0; // 0..1
      const shipFrac = shipCycle < 0.5 ? shipCycle * 2 : (1 - shipCycle) * 2;
      const pyShip = mirrorBot - shipFrac * mirrorH;

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, mirrorBot); ctx.lineTo(sx, mirrorTop);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(sx, pyShip, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText('Trajeto vertical (c·Δt₀)', sx, y + h - 14);

      // --- Right: Earth Reference Frame (diagonal zigzag, dilated time Δt = γ·Δt0) ---
      const exStart = midX + 34;
      const exW = w - (midX - x) - 68;
      const exCenter = midX + (w - (midX - x)) / 2;

      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Referencial da TERRA (Nave em movimento →)', exCenter, y + 22);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillText(`Δt = γ·Δt₀ = ${state.tEarth.toFixed(2)} s`, exCenter, y + 38);

      // Horizontal travel per half-bounce proportional to beta
      const halfSpan = Math.min(exW * 0.46, Math.max(10, state.beta * 135));
      const p0x = exStart + (exW - halfSpan * 2) * 0.5;
      const p1x = p0x + halfSpan;
      const p2x = p0x + halfSpan * 2;

      // Annotated Pythagorean right-triangle overlay
      if (state.showPythagoras && state.beta > 0.08) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.10)';
        ctx.beginPath();
        ctx.moveTo(p0x, mirrorBot);
        ctx.lineTo(p1x, mirrorTop);
        ctx.lineTo(p1x, mirrorBot);
        ctx.closePath();
        ctx.fill();
        // 90° right-angle marker at (p1x, mirrorBot)
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(p1x - 10, mirrorBot - 10, 10, 10);
      }

      // Pythagorean zigzag path!
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p0x, mirrorBot);
      ctx.lineTo(p1x, mirrorTop);
      ctx.lineTo(p2x, mirrorBot);
      ctx.stroke();

      // Right-triangle legs (vertical d and horizontal v·Δt)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p1x, mirrorTop);
      ctx.lineTo(p1x, mirrorBot);
      ctx.moveTo(p0x, mirrorBot);
      ctx.lineTo(p1x, mirrorBot);
      ctx.stroke();
      ctx.setLineDash([]);

      if (state.showPythagoras && state.beta > 0.08) {
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'right';
        ctx.fillText('c·Δt', (p0x + p1x) * 0.5 - 6, (mirrorTop + mirrorBot) * 0.5 - 4);
        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'left';
        ctx.fillText('c·Δt₀', p1x + 5, (mirrorTop + mirrorBot) * 0.5 + 4);
        ctx.fillStyle = '#34d399';
        ctx.textAlign = 'center';
        ctx.fillText('v·Δt', (p0x + p1x) * 0.5, mirrorBot + 15);
      }

      // Moving mirrors & diagonal photon position synchronized with shipCycle!
      const curX = shipCycle < 0.5 ? p0x + (shipCycle * 2) * halfSpan : p1x + ((shipCycle - 0.5) * 2) * halfSpan;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(curX - 24, mirrorTop - 4, 48, 5);
      ctx.fillRect(curX - 24, mirrorBot, 48, 5);

      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(curX, pyShip, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Diagonal maior (c·Δt) ⇒ Δt = ${gamma.toFixed(2)}·Δt₀`, exCenter, y + h - 12);
    }

    function drawGammaGraph() {
      const { x, y, w, h } = graphBox;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = state.draggingGraph ? '#38bdf8' : '#26335c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Fator de Lorentz γ(v/c) (arraste!)', x + 12, y + 22);

      const axX = x + 36, axY = y + h - 32;
      const plotW = w - 52, plotH = h - 68;

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(axX, y + 36); ctx.lineTo(axX, axY); ctx.lineTo(axX + plotW, axY);
      ctx.stroke();

      const mapX = (b) => axX + b * plotW;
      const mapY = (g) => axY - (Math.min(4.5, g - 1) / 4.5) * plotH;

      // Asymptote v = c
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.4)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mapX(1), y + 36); ctx.lineTo(mapX(1), axY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Curve
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let b = 0; b <= 0.98; b += 0.01) {
        const g = 1 / Math.sqrt(1 - b * b);
        const px = mapX(b), py = mapY(g);
        if (b === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Current draggable handle
      const curG = getGamma();
      const cx = mapX(state.beta), cy = mapY(curG);
      drawHandle(ctx, cx, cy, state.draggingGraph, '#fbbf24', 7);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`γ = ${curG.toFixed(2)}`, axX + 10, y + 52);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('0', axX, axY + 14);
      ctx.fillText('0,5c', mapX(0.5), axY + 14);
      ctx.fillText('c', mapX(1), axY + 14);
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const bg = ctx.createRadialGradient(w / 2, 120, 20, w / 2, h / 2, w * 0.7);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#050811');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      drawShip3D(w);
      drawLightClocks();
      drawGammaGraph();
    }

    function destroy() {
      cam.destroy();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
