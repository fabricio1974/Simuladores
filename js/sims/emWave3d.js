import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow } from '../ui.js';
import { createCamera3D } from '../engine3d.js';

const EM_BANDS = [
  { id: 'radio', name: 'Rádio',       lam: '10 m',     freq: '30 MHz',    ev: '1,2×10⁻⁷ eV', kVis: 0.016, col: '#f87171', app: 'Rádio FM, TV, Comunicação' },
  { id: 'micro', name: 'Micro-ondas', lam: '12 cm',    freq: '2,45 GHz',  ev: '1,0×10⁻⁵ eV', kVis: 0.024, col: '#fb923c', app: 'Wi-Fi, Bluetooth, Forno, Radar' },
  { id: 'ir',    name: 'Infraverm.',  lam: '10 μm',    freq: '30 THz',    ev: '0,12 eV',     kVis: 0.034, col: '#facc15', app: 'Controle Remoto, Câmera Térmica' },
  { id: 'vis',   name: 'Visível 🌈',  lam: '530 nm',   freq: '566 THz',   ev: '2,34 eV',     kVis: 0.046, col: '#34d399', app: 'Visão Humana, Fotossíntese, Fibra' },
  { id: 'uv',    name: 'Ultravioleta',lam: '250 nm',   freq: '1,2 PHz',   ev: '4,96 eV',     kVis: 0.060, col: '#818cf8', app: 'Esterilização, Luz Negra, Vit. D' },
  { id: 'xray',  name: 'Raios X',     lam: '0,1 nm',   freq: '3 EHz',     ev: '12,4 keV',    kVis: 0.076, col: '#a855f7', app: 'Radiografia Médica, Aeroportos' },
  { id: 'gamma', name: 'Raios Gama',  lam: '1 pm',     freq: '300 EHz',   ev: '1,24 MeV',    kVis: 0.094, col: '#e879f9', app: 'Radioterapia, Medicina Nuclear' },
];

export const emWave3dSim = {
  id: 'em-wave-3d',
  year: 3,
  yearLabel: '3º Ano • Eletromagnetismo 3D',
  cap: 'Cap. 17 — Ondas Eletromagnéticas, Polarização e Espectro',
  title: 'Onda Eletromagnética 3D, Polarizador e Espectro',
  desc: 'Arraste para girar a onda EM em 3D (observe E, B e c a 90° entre si!), ative o Filtro Polarizador 3D (Lei de Malus) e clique nas 7 faixas do Espectro Eletromagnético na base!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      bandIdx: 3, // Visible light
      polMode: 'linear', // 'linear' | 'circular'
      usePolarizer: true,
      polAngle: 45, // degrees (0..180)
      showB: true,
      envelopesOnly: false,
      playing: true,
      t: 0,
      draggingBar: false,
    };

    const barRect = { x: 34, y: canvas.height - 56, w: canvas.width - 68, h: 32 };
    const isOverBar = (mx, my) => my >= barRect.y - 10 && mx >= barRect.x - 10 && mx <= barRect.x + barRect.w + 10;

    const cam = createCamera3D(canvas, {
      rotX: 0.34,
      rotY: -0.52,
      autoSpin: 0,
      focal: 740,
      canDrag: (mx, my) => !isOverBar(mx, my),
    });

    const frontBtn = document.createElement('button');
    frontBtn.className = 'btn';
    frontBtn.textContent = '👁️ Vista Frontal (E x B = 90°)';
    frontBtn.onclick = () => { cam.rotX = 0.05; cam.rotY = -1.52; };

    const isoBtn = document.createElement('button');
    isoBtn.className = 'btn';
    isoBtn.textContent = '🧊 Vista 3D';
    isoBtn.onclick = () => { cam.rotX = 0.34; cam.rotY = -0.52; };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn primary';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    actionsEl.append(pauseBtn, isoBtn, frontBtn);

    addButtonGroup(controlsEl, {
      label: 'Polarização da Onda',
      columns: 2,
      value: state.polMode,
      options: [
        { value: 'linear', label: 'Linear (eixo Y)' },
        { value: 'circular', label: 'Circular (Hélice)' },
      ],
      onChange: (v) => { state.polMode = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Ativar Filtro Polarizador 3D (Malus)',
      checked: state.usePolarizer,
      onChange: (v) => { state.usePolarizer = v; },
    });

    addSlider(controlsEl, {
      label: 'Ângulo do Polarizador (α)',
      min: 0, max: 180, step: 5, value: state.polAngle, unit: '°',
      onChange: (v) => { state.polAngle = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar Campo Magnético B (ciano)',
      checked: state.showB,
      onChange: (v) => { state.showB = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar apenas envoltórias (sem setas)',
      checked: state.envelopesOnly,
      onChange: (v) => { state.envelopesOnly = v; },
    });

    addFormulaBox(controlsEl, [
      'c = λ · f = 3,0×10⁸ m/s  (no vácuo)',
      'E, B e c perpendiculares (90° • transversal)',
      'Lei de Malus: I = I₀ · cos²(α)  (90° = bloqueio!)'
    ]);

    const pickBandFromX = (mx) => {
      const frac = Math.max(0, Math.min(0.999, (mx - barRect.x) / barRect.w));
      state.bandIdx = Math.floor(frac * EM_BANDS.length);
    };

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (isOverBar(mx, my)) {
        state.draggingBar = true;
        pickBandFromX(mx);
      }
    };
    const onMove = (e) => {
      if (!state.draggingBar) return;
      const rect = canvas.getBoundingClientRect();
      pickBandFromX((e.clientX - rect.left) * (canvas.width / rect.width));
    };
    const onUp = () => { state.draggingBar = false; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function update(dt) {
      cam.update(dt, false);
      if (state.playing) state.t += dt;

      const band = EM_BANDS[state.bandIdx];
      const rad = (state.polAngle * Math.PI) / 180;
      const malusPct = state.usePolarizer
        ? (state.polMode === 'circular' ? 50 : Math.cos(rad) ** 2 * 100)
        : 100;

      setTelemetry(telemetryEl, [
        ['Faixa', band.name],
        ['λ / f', `${band.lam} / ${band.freq}`],
        ['E fóton', band.ev],
        ['Malus (I/I₀)', `${malusPct.toFixed(0)}%`],
        ['Uso', band.app],
      ]);
    }

    function drawPolarizerPlate(cx, cy, alphaRad) {
      // Translucent 3D square frame at x = 0 in the YZ plane
      const s = 108;
      const corners = [
        [0, -s, -s], [0, s, -s], [0, s, s], [0, -s, s],
      ].map(([x, y, z]) => cam.project(x, y, z, cx, cy, 1));

      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      corners.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Transmission axis slits rotated by alpha in YZ plane (0 deg = along Y)
      const uy = Math.cos(alphaRad), uz = Math.sin(alphaRad);
      const py = -uz, pz = uy;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.4;
      for (let off = -75; off <= 75; off += 25) {
        const a = cam.project(0, py * off - uy * 82, pz * off - uz * 82, cx, cy, 1);
        const b = cam.project(0, py * off + uy * 82, pz * off + uz * 82, cx, cy, 1);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      }
      ctx.restore();
    }

    function drawSpectrumBar() {
      const { x, y, w, h } = barRect;
      const segW = w / EM_BANDS.length;
      EM_BANDS.forEach((b, idx) => {
        const sx = x + idx * segW;
        const active = idx === state.bandIdx;
        ctx.fillStyle = active ? b.col : 'rgba(18, 25, 48, 0.92)';
        ctx.strokeStyle = active ? '#ffffff' : b.col;
        ctx.lineWidth = active ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.roundRect(sx + 2, y, segW - 4, h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = active ? '#071222' : '#e8eefc';
        ctx.font = active ? 'bold 11px Inter, sans-serif' : '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.name, sx + segW / 2, y + h / 2);
      });
      ctx.textBaseline = 'alphabetic';
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createRadialGradient(w / 2, h / 2 - 20, 20, w / 2, h / 2, 460);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#050811');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2, cy = h / 2 - 24;
      const band = EM_BANDS[state.bandIdx];
      const amp = 84;
      const k = band.kVis;
      const omega = 4.2;
      const polRad = (state.polAngle * Math.PI) / 180;

      // 3D Propagation Axis X (c vector)
      const ax1 = cam.project(-285, 0, 0, cx, cy, 1);
      const ax2 = cam.project(295, 0, 0, cx, cy, 1);
      drawArrow(ctx, ax1.sx, ax1.sy, ax2.sx, ax2.sy, 'rgba(148, 163, 184, 0.55)', 2);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      const lblX = Math.max(14, Math.min(w - 118, ax2.sx - 35));
      const lblY = Math.max(46, Math.min(barRect.y - 12, ax2.sy - 10));
      ctx.fillText('c (propagação)', lblX, lblY);

      // Compute E and B field vector at any x along [-265, 265]
      const sampleField = (x) => {
        const ph = k * x - omega * state.t;
        let ey = 0, ez = 0;
        if (state.polMode === 'linear') {
          ey = amp * Math.sin(ph);
          ez = 0;
        } else {
          ey = amp * Math.sin(ph);
          ez = amp * Math.cos(ph);
        }

        // Apply 3D Polarizer at x > 0 (projects E onto polarizer transmission axis!)
        if (state.usePolarizer && x > 0) {
          const uy = Math.cos(polRad), uz = Math.sin(polRad);
          const proj = ey * uy + ez * uz;
          ey = proj * uy;
          ez = proj * uz;
        }
        // B = (x_hat × E) / c  =>  by = -ez, bz = ey (exact right-handed E ⊥ B ⊥ c!)
        return { ey, ez, by: -ez * 0.85, bz: ey * 0.85 };
      };

      const drawWaveSegment = (xMin, xMax) => {
        const eCurve = [], bCurve = [];
        for (let x = xMin; x <= xMax; x += 6) {
          const f = sampleField(x);
          eCurve.push(cam.project(x, -f.ey, f.ez, cx, cy, 1));
          bCurve.push(cam.project(x, -f.by, f.bz, cx, cy, 1));
        }

        // Periodic field arrows
        if (!state.envelopesOnly) {
          for (let x = xMin; x <= xMax; x += 18) {
            const f = sampleField(x);
            const base = cam.project(x, 0, 0, cx, cy, 1);
            const eTip = cam.project(x, -f.ey, f.ez, cx, cy, 1);
            if (Math.hypot(eTip.sx - base.sx, eTip.sy - base.sy) > 3) {
              drawArrow(ctx, base.sx, base.sy, eTip.sx, eTip.sy, band.col, 1.7);
            }
            if (state.showB) {
              const bTip = cam.project(x, -f.by, f.bz, cx, cy, 1);
              if (Math.hypot(bTip.sx - base.sx, bTip.sy - base.sy) > 3) {
                drawArrow(ctx, base.sx, base.sy, bTip.sx, bTip.sy, 'rgba(56, 189, 248, 0.72)', 1.5);
              }
            }
          }
        }

        // Smooth 3D envelope curves
        ctx.strokeStyle = band.col;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        eCurve.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.stroke();

        if (state.showB) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          bCurve.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.stroke();
        }
      };

      // 360° Painter's algorithm z-sorting of incoming wave, polarizer plate, and outgoing wave
      const renderBlocks = [
        { z: cam.project(-130, 0, 0, cx, cy, 1).z, draw: () => drawWaveSegment(-264, -2) },
        { z: cam.project(130, 0, 0, cx, cy, 1).z, draw: () => drawWaveSegment(2, 264) },
      ];
      if (state.usePolarizer) {
        renderBlocks.push({
          z: cam.project(0, 0, 0, cx, cy, 1).z,
          draw: () => drawPolarizerPlate(cx, cy, polRad),
        });
      }
      renderBlocks.sort((a, b) => a.z - b.z);
      for (const blk of renderBlocks) blk.draw();

      // Legend & Title
      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Onda EM 3D (${band.name} • λ = ${band.lam}) — Arraste para girar • Clique na faixa abaixo`, cx, 26);

      ctx.fillStyle = 'rgba(18, 25, 48, 0.85)';
      ctx.fillRect(16, 40, 178, 52);
      ctx.strokeStyle = '#26335c';
      ctx.strokeRect(16, 40, 178, 52);
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = band.col; ctx.fillText('→ E Campo Elétrico', 24, 59);
      ctx.fillStyle = '#38bdf8'; ctx.fillText('→ B Campo Magnético', 24, 78);

      drawSpectrumBar();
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
