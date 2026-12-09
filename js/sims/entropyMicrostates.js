import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const entropyMicrostatesSim = {
  id: 'entropy-microstates',
  year: 2,
  yearLabel: '2º Ano • Termodinâmica Estatística',
  cap: 'Cap. 9 — 2ª Lei da Termodinâmica, Entropia e Seta do Tempo',
  title: 'Entropia Estatística e Demônio de Maxwell',
  desc: 'Abra a divisória para ver a expansão espontânea e o equilíbrio térmico com a curva de Entropia S = k·ln(Ω), ou controle a portinha no modo Demônio de Maxwell.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const box = { x: 50, y: 55, w: W - 100, h: 270 };
    const midX = box.x + box.w / 2;

    const state = {
      mode: 'expansion', // 'expansion' | 'thermal' | 'demon'
      nParticles: 80,
      doorOpen: false,
      doorOps: 0,
      playing: true,
      particles: [],
      entropyHistory: [],
    };

    function initParticles() {
      state.particles = [];
      state.entropyHistory = [];
      state.doorOpen = false;
      state.doorOps = 0;
      for (let i = 0; i < state.nParticles; i++) {
        const isHot = state.mode === 'expansion' ? true : i < state.nParticles / 2;
        const onLeft = state.mode === 'expansion' ? true : isHot;
        const speed = state.mode === 'expansion' ? 140 : (isHot ? 215 : 75);
        const ang = Math.random() * Math.PI * 2;
        state.particles.push({
          x: onLeft ? box.x + 14 + Math.random() * (box.w / 2 - 28) : midX + 14 + Math.random() * (box.w / 2 - 28),
          y: box.y + 14 + Math.random() * (box.h - 28),
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          hot: isHot,
        });
      }
    }
    initParticles();

    const btnDoor = document.createElement('button');
    btnDoor.className = 'btn btn-primary';
    const syncDoor = () => { btnDoor.textContent = state.doorOpen ? '🚪 Fechar Porta' : '🚪 Abrir Porta'; };
    syncDoor();
    btnDoor.onclick = () => { state.doorOpen = !state.doorOpen; state.doorOps++; syncDoor(); };

    const btnReverse = document.createElement('button');
    btnReverse.className = 'btn';
    btnReverse.textContent = '⏪ Reverter (t→−t)';
    btnReverse.onclick = () => {
      for (const p of state.particles) { p.vx = -p.vx; p.vy = -p.vy; }
    };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Reiniciar';
    btnReset.onclick = () => { initParticles(); syncDoor(); };
    actionsEl.append(btnDoor, btnReverse, btnReset);

    addButtonGroup(controlsEl, {
      label: 'Experimento',
      value: state.mode,
      columns: 3,
      options: [
        { value: 'expansion', label: 'Expansão' },
        { value: 'thermal', label: 'Quente/Frio' },
        { value: 'demon', label: 'Maxwell' },
      ],
      onChange: (v) => { state.mode = v; initParticles(); syncDoor(); },
    });
    addSlider(controlsEl, { label: 'Nº de Partículas (N)', min: 20, max: 160, step: 10, value: state.nParticles, onChange: (v) => { state.nParticles = v; initParticles(); } });
    addFormulaBox(controlsEl, [
      'Fórmula de Boltzmann: S = k_B · ln(Ω)',
      '2ª Lei: em sistemas isolados, ΔS ≥ 0 (seta do tempo)',
      'Clique na porta central (ou no botão) para abrir/fechar!',
    ]);

    const onDown = (e) => {
      const r = canvas.getBoundingClientRect();
      const px = (e.clientX - r.left) * (W / r.width);
      const py = (e.clientY - r.top) * (H / r.height);
      if (Math.abs(px - midX) < 35 && py >= box.y && py <= box.y + box.h) {
        state.doorOpen = !state.doorOpen;
        state.doorOps++;
        syncDoor();
      }
    };
    canvas.addEventListener('pointerdown', onDown);

    function computeEntropyFrac() {
      const n = state.particles.length;
      if (!n) return 0;
      const nL = state.particles.filter((p) => p.x < midX).length;
      const pL = nL / n;
      const pR = 1 - pL;
      // Normalized Shannon/Boltzmann spatial entropy in [0, 1]
      const hSpatial = (pL > 0 ? -pL * Math.log2(pL) : 0) + (pR > 0 ? -pR * Math.log2(pR) : 0);
      return hSpatial;
    }

    let sampleTimer = 0;

    return {
      update(dt) {
        if (!state.playing) return;
        const doorTop = box.y + box.h * 0.32;
        const doorBot = box.y + box.h * 0.68;

        for (const p of state.particles) {
          const prevX = p.x;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          if (p.x < box.x + 6) { p.x = box.x + 6; p.vx = Math.abs(p.vx); }
          if (p.x > box.x + box.w - 6) { p.x = box.x + box.w - 6; p.vx = -Math.abs(p.vx); }
          if (p.y < box.y + 6) { p.y = box.y + 6; p.vy = Math.abs(p.vy); }
          if (p.y > box.y + box.h - 6) { p.y = box.y + box.h - 6; p.vy = -Math.abs(p.vy); }

          // Central partition
          const crossed = (prevX <= midX && p.x > midX) || (prevX >= midX && p.x < midX);
          if (crossed) {
            const inDoor = state.doorOpen && p.y >= doorTop && p.y <= doorBot;
            if (!inDoor) {
              p.vx = -p.vx;
              p.x = prevX <= midX ? midX - 2 : midX + 2;
            }
          }
        }

        // Elastic particle-particle collisions in thermal mode for real heat exchange
        if (state.mode === 'thermal') {
          const pts = state.particles;
          for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
              const a = pts[i], b = pts[j];
              const dx = b.x - a.x, dy = b.y - a.y;
              const d2 = dx * dx + dy * dy;
              if (d2 > 0.1 && d2 < 81) {
                const d = Math.sqrt(d2);
                const nx = dx / d, ny = dy / d;
                const dv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
                if (dv < 0) {
                  a.vx += dv * nx; a.vy += dv * ny;
                  b.vx -= dv * nx; b.vy -= dv * ny;
                }
              }
            }
          }
        }

        sampleTimer += dt;
        if (sampleTimer > 0.12) {
          sampleTimer = 0;
          state.entropyHistory.push(computeEntropyFrac());
          if (state.entropyHistory.length > 180) state.entropyHistory.shift();
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        // Chamber box
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(box.x, box.y, box.w, box.h, 10);
        ctx.fill();
        ctx.stroke();

        // Central wall & door
        const doorTop = box.y + box.h * 0.32;
        const doorBot = box.y + box.h * 0.68;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(midX, box.y); ctx.lineTo(midX, doorTop);
        ctx.moveTo(midX, doorBot); ctx.lineTo(midX, box.y + box.h);
        ctx.stroke();

        ctx.strokeStyle = state.doorOpen ? 'rgba(52, 211, 153, 0.35)' : '#f59e0b';
        ctx.lineWidth = state.doorOpen ? 2 : 5;
        if (state.doorOpen) ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(midX, doorTop); ctx.lineTo(midX, doorBot);
        ctx.stroke();
        ctx.setLineDash([]);

        // Particles
        let nL = 0, keL = 0, keR = 0;
        for (const p of state.particles) {
          const v2 = p.vx * p.vx + p.vy * p.vy;
          if (p.x < midX) { nL++; keL += v2; } else { keR += v2; }
          const spd = Math.sqrt(v2);
          ctx.fillStyle = state.mode === 'expansion' ? '#38bdf8' : (spd > 175 ? '#f43f5e' : spd > 120 ? '#fbbf24' : '#38bdf8');
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Entropy graph at bottom
        const gx = 50, gy = 355, gw = W - 100, gh = H - gy - 32;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(gx, gy, gw, gh, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Entropia Espacial Relativa  S(t) / S_máx  (S = k_B · ln Ω)', gx + 12, gy + 18);

        if (state.entropyHistory.length > 1) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          state.entropyHistory.forEach((s, i) => {
            const px = gx + 12 + (i / 179) * (gw - 24);
            const py = gy + gh - 12 - s * (gh - 36);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.stroke();
        }

        const nR = state.particles.length - nL;
        const tL = nL > 0 ? Math.round((keL / nL) * 0.012) : 0;
        const tR = nR > 0 ? Math.round((keR / nR) * 0.012) : 0;
        const sFrac = computeEntropyFrac();

        setTelemetry(telemetryEl, [
          ['Esquerda / Direita', `${nL} / ${nR} partículas`],
          ['T_esq / T_dir', `${tL} K / ${tR} K`],
          ['Entropia S / S_máx', `${(sFrac * 100).toFixed(1)}%`],
          ['Porta / Landauer', `${state.doorOpen ? 'Aberta' : 'Fechada'} (${state.doorOps} bits)`],
        ]);
      },
      destroy() {
        canvas.removeEventListener('pointerdown', onDown);
      },
    };
  },
};
