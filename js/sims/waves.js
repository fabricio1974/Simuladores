import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawGrid } from '../ui.js';

export const wavesSim = {
  id: 'waves',
  year: 2,
  yearLabel: '2º Ano • Ondulatória',
  cap: 'Caps. 17 e 18 — Pulso em Corda, Interferência 2D, Som e Fenda de Young',
  title: 'Ondas: Pulso (Fixo/Móvel), Interferência, Som 2D e Young',
  desc: 'Dispare um único pulso na corda (extremidade fixa vs. móvel), observe interferência construtiva/destrutiva na água, simule som atravessando portas/materiais visto de cima e varie o nº de fendas em Young!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width, H = canvas.height;

    const state = {
      mode: 'pulse', // 'pulse' | 'water2d' | 'sound2d' | 'young'
      playing: true,
      t: 0,
      // Single Pulse on String
      endType: 'fixed', // 'fixed' | 'free'
      pulsePos: 0.12, // 0..1 along string
      pulseDir: 1,
      pulseSign: 1,
      pulseSpeed: 0.42,
      // 2D Water Interference
      lamWater: 42,
      srcSep: 150,
      probe: { x: W * 0.62, y: H * 0.42 },
      // 2D Sound Top-Down Room
      doorWidth: 72,
      wallMat: 'concrete', // 'concrete' | 'wood' | 'foam'
      // Young N-Slit Diffraction Grating
      nSlits: 2,
      slitD: 32,
      lamNm: 530,
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnPulse = document.createElement('button');
    btnPulse.className = 'btn';
    btnPulse.textContent = '⚡ Disparar Pulso';
    btnPulse.onclick = () => {
      state.mode = 'pulse';
      state.pulsePos = 0.08;
      state.pulseDir = 1;
      state.pulseSign = 1;
      state.playing = true;
      syncPlay();
    };
    actionsEl.append(btnPlay, btnPulse);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Fenômeno Ondulatório',
      value: state.mode,
      columns: 2,
      options: [
        { value: 'pulse', label: '〰️ Pulso (Fixo/Móvel)' },
        { value: 'water2d', label: '💧 Interferência 2D' },
        { value: 'sound2d', label: '🚪 Som 2D (Porta)' },
        { value: 'young', label: '🌈 Young (N Fendas)' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === 'pulse') {
        addButtonGroup(dynWrap, {
          label: 'Extremidade da Corda',
          value: state.endType,
          columns: 2,
          options: [
            { value: 'fixed', label: '🔒 Ponto Fixo (Inverte)' },
            { value: 'free', label: '⭕ Ponto Móvel (Anel)' },
          ],
          onChange: (v) => { state.endType = v; state.pulsePos = 0.08; state.pulseDir = 1; state.pulseSign = 1; },
        });
        addSlider(dynWrap, { label: 'Velocidade do Pulso', min: 0.15, max: 0.85, step: 0.05, value: state.pulseSpeed, format: (v) => `${(v * 20).toFixed(1)} m/s`, onChange: (v) => { state.pulseSpeed = v; } });
        addFormulaBox(dynWrap, [
          { tex: '\\text{Ponto Fixo: reflexão com inversão de fase } (\\Delta\\phi = \\pi)' },
          { tex: '\\text{Ponto Móvel (Anel): reflexão sem inversão } (\\Delta\\phi = 0)' },
        ]);
      } else if (state.mode === 'water2d') {
        addSlider(dynWrap, { label: 'Comprimento de Onda (λ)', min: 24, max: 76, step: 2, value: state.lamWater, unit: ' px', onChange: (v) => { state.lamWater = v; } });
        addSlider(dynWrap, { label: 'Separação das Fontes (d)', min: 60, max: 260, step: 10, value: state.srcSep, unit: ' px', onChange: (v) => { state.srcSep = v; } });
        addFormulaBox(dynWrap, [
          { tex: '\\text{Construtiva: } \\Delta d = n \\cdot \\lambda \\quad|\\quad \\text{Destrutiva: } \\Delta d = (n + \\tfrac{1}{2})\\lambda' },
          'Clique na água para posicionar a sonda e medir Δd!',
        ]);
      } else if (state.mode === 'sound2d') {
        addSlider(dynWrap, { label: 'Abertura da Porta / Fenda', min: 24, max: 180, step: 8, value: state.doorWidth, unit: ' cm', onChange: (v) => { state.doorWidth = v; } });
        addButtonGroup(dynWrap, {
          label: 'Material da Parede',
          value: state.wallMat,
          columns: 3,
          options: [
            { value: 'concrete', label: 'Concreto' },
            { value: 'wood', label: 'Madeira' },
            { value: 'foam', label: 'Espuma' },
          ],
          onChange: (v) => { state.wallMat = v; },
        });
        addFormulaBox(dynWrap, [
          'Difração: o som contorna a abertura da porta e se espalha pelo outro cômodo!',
          'Concreto reflete quase todo o som; madeira transmite parte; espuma acústica absorve.',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Número de Fendas (N)', min: 2, max: 8, step: 1, value: state.nSlits, onChange: (v) => { state.nSlits = v; } });
        addSlider(dynWrap, { label: 'Espaçamento (d)', min: 18, max: 60, step: 2, value: state.slitD, unit: ' µm', onChange: (v) => { state.slitD = v; } });
        addSlider(dynWrap, { label: 'Comprimento de Onda (λ)', min: 400, max: 700, step: 10, value: state.lamNm, unit: ' nm', onChange: (v) => { state.lamNm = v; } });
        addFormulaBox(dynWrap, [
          { tex: 'd \\sin\\theta = m \\lambda \\quad|\\quad I(\\theta) \\propto \\left(\\frac{\\sin(N\\beta/2)}{\\sin(\\beta/2)}\\right)^2' },
          'Aumente N para ver os máximos principais ficarem mais finos e intensos (Rede de Difração)!',
        ]);
      }
    }
    buildControls();

    const onDown = (e) => {
      if (state.mode !== 'water2d') return;
      const r = canvas.getBoundingClientRect();
      state.probe.x = (e.clientX - r.left) * (W / r.width);
      state.probe.y = (e.clientY - r.top) * (H / r.height);
    };
    canvas.addEventListener('pointerdown', onDown);

    function nmToColor(nm) {
      if (nm < 450) return '#6366f1';
      if (nm < 495) return '#38bdf8';
      if (nm < 570) return '#22c55e';
      if (nm < 600) return '#facc15';
      return '#f43f5e';
    }

    return {
      update(dt) {
        if (!state.playing) return;
        state.t += dt;
        if (state.mode === 'pulse') {
          state.pulsePos += state.pulseDir * state.pulseSpeed * dt;
          if (state.pulsePos >= 0.96) {
            state.pulsePos = 0.96;
            state.pulseDir = -1;
            state.pulseSign = state.endType === 'fixed' ? -state.pulseSign : state.pulseSign;
          } else if (state.pulsePos <= 0.04) {
            state.pulsePos = 0.04;
            state.pulseDir = 1;
            state.pulseSign = -state.pulseSign;
          }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 38);

        if (state.mode === 'pulse') {
          const x0 = 65, x1 = W - 85, midY = H * 0.52, len = x1 - x0;
          // Dashed equilibrium line
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)'; ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.moveTo(x0, midY); ctx.lineTo(x1, midY); ctx.stroke();
          ctx.setLineDash([]);

          // Right boundary pole (fixed clamp vs sliding ring)
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(x1, midY - 115); ctx.lineTo(x1, midY + 115); ctx.stroke();

          // Gaussian single pulse on string
          const pX = x0 + state.pulsePos * len;
          const sigma = 34;
          const amp = 88 * state.pulseSign;
          const yAt = (x) => {
            const d = x - pX;
            return midY - amp * Math.exp(-(d * d) / (2 * sigma * sigma));
          };

          ctx.strokeStyle = state.pulseSign > 0 ? '#38bdf8' : '#f43f5e';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let x = x0; x <= x1; x += 3) {
            const y = state.endType === 'fixed' && Math.abs(x - x1) < 3 ? midY : yAt(x);
            if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Clamp or Free Ring visual
          const endY = state.endType === 'fixed' ? midY : yAt(x1);
          ctx.fillStyle = state.endType === 'fixed' ? '#f43f5e' : '#34d399';
          ctx.beginPath(); ctx.arc(x1, endY, 10, 0, Math.PI * 2); ctx.fill();

          ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px Space Grotesk, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(state.endType === 'fixed' ? 'Extremidade FIXA: pulso reflete INVERTIDO (Δφ = π)' : 'Extremidade MÓVEL (Anel): pulso reflete SEM INVERTER (Δφ = 0)', W / 2, 42);

          setTelemetry(telemetryEl, [
            ['Extremidade', state.endType === 'fixed' ? 'Fixa (inverte fase)' : 'Móvel (mantém fase)'],
            ['Sentido', state.pulseDir > 0 ? 'Incidente (→)' : 'Refletido (←)'],
            ['Fase Atual', state.pulseSign > 0 ? 'Crista (+A)' : 'Vale (−A)'],
          ]);
        } else if (state.mode === 'water2d') {
          // High-contrast 2D Water Interference highlighting Constructive vs Destructive nodal lines!
          const s1 = { x: W * 0.24, y: H * 0.5 - state.srcSep / 2 };
          const s2 = { x: W * 0.24, y: H * 0.5 + state.srcSep / 2 };
          const k = (2 * Math.PI) / state.lamWater;
          const step = 7;

          for (let y = 36; y < H - 36; y += step) {
            for (let x = 36; x < W - 36; x += step) {
              const d1 = Math.hypot(x - s1.x, y - s1.y);
              const d2 = Math.hypot(x - s2.x, y - s2.y);
              const val = Math.sin(k * d1 - state.t * 5.5) + Math.sin(k * d2 - state.t * 5.5); // -2..+2
              const env = Math.abs(Math.cos(k * (d1 - d2) * 0.5)); // 1 = constructive antinode, 0 = destructive node!
              if (env < 0.18) {
                ctx.fillStyle = 'rgba(244, 63, 94, 0.35)'; // Highlight destructive nodal line subtly in dark crimson
              } else {
                const bright = (val + 2) / 4;
                ctx.fillStyle = `rgba(56, 189, 248, ${(bright * 0.78).toFixed(2)})`;
              }
              ctx.fillRect(x, y, step, step);
            }
          }

          // Sources
          [s1, s2].forEach((s, i) => {
            ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 10px JetBrains Mono, monospace'; ctx.textAlign = 'right';
            ctx.fillText(`F${i + 1}`, s.x - 10, s.y + 4);
          });

          // Clickable probe
          const d1 = Math.hypot(state.probe.x - s1.x, state.probe.y - s1.y);
          const d2 = Math.hypot(state.probe.x - s2.x, state.probe.y - s2.y);
          const ddLam = Math.abs(d1 - d2) / state.lamWater;
          const isConst = Math.abs(ddLam - Math.round(ddLam)) < 0.22;
          ctx.strokeStyle = isConst ? '#34d399' : '#f43f5e'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(state.probe.x, state.probe.y, 10, 0, Math.PI * 2); ctx.stroke();

          ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Brilho Ciano = Interferência Construtiva (Ventres)  |  Faixas Vermelho-Escuro = Destrutiva (Nós)', W / 2, 22);

          setTelemetry(telemetryEl, [
            ['Sonda Δd = |d₁−d₂|', `${ddLam.toFixed(2)} λ`],
            ['Tipo no Ponto', isConst ? '✓ CONSTRUTIVA (Ventre)' : '✗ DESTRUTIVA (Linha Nodal)'],
            ['Separação d / λ', `${(state.srcSep / state.lamWater).toFixed(2)} λ`],
          ]);
        } else if (state.mode === 'sound2d') {
          // Top-down 2D Sound Propagation through a Door/Slit & Solid Wall!
          const wallX = W * 0.44, cy = H * 0.5;
          const gapHalf = state.doorWidth * 0.55;
          const srcX = 115, srcY = cy;
          const matProps = {
            concrete: { name: 'Concreto', refl: 0.92, trans: 0.05, col: '#64748b' },
            wood: { name: 'Madeira', refl: 0.55, trans: 0.30, col: '#a16207' },
            foam: { name: 'Espuma Acústica', refl: 0.12, trans: 0.08, col: '#4f46e5' },
          }[state.wallMat];

          // Incident waves on left room
          for (let r = (state.t * 110) % 36; r < 340; r += 36) {
            ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0.08, 0.78 - r / 420)})`;
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(srcX, srcY, r, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
          }
          // Reflected waves off wall (strong for concrete, weak for foam!)
          if (matProps.refl > 0.15) {
            for (let r = (state.t * 110) % 36; r < 240; r += 36) {
              ctx.strokeStyle = `rgba(244, 63, 94, ${Math.max(0.04, matProps.refl * (0.55 - r / 360))})`;
              ctx.lineWidth = 1.8;
              ctx.beginPath(); ctx.arc(wallX * 2 - srcX, srcY, r + 90, Math.PI * 0.65, Math.PI * 1.35); ctx.stroke();
            }
          }
          // Diffracted circular waves emerging from the door slit into the right room!
          for (let r = (state.t * 110) % 36; r < 440; r += 36) {
            ctx.strokeStyle = `rgba(52, 211, 153, ${Math.max(0.08, 0.85 - r / 480)})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(wallX, cy, r, -Math.PI * 0.49, Math.PI * 0.49); ctx.stroke();
          }
          // Transmitted sound through solid wall (if wood)
          if (matProps.trans > 0.12) {
            for (let r = (state.t * 110) % 44; r < 320; r += 44) {
              ctx.strokeStyle = `rgba(251, 191, 36, ${matProps.trans * 0.6})`;
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(wallX + 18 + r, 55); ctx.lineTo(wallX + 18 + r, H - 55); ctx.stroke();
            }
          }

          // Top-down Room Wall with Door Opening
          ctx.fillStyle = matProps.col;
          ctx.fillRect(wallX - 9, 45, 18, cy - gapHalf - 45);
          ctx.fillRect(wallX - 9, cy + gapHalf, 18, H - 45 - (cy + gapHalf));
          // Speaker source
          ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(srcX, srcY, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('🔊 Fonte Sonora (Vista de Cima)', srcX + 20, 32);
          ctx.fillText(`Porta (${state.doorWidth} cm) — Difração`, wallX + 95, 32);

          setTelemetry(telemetryEl, [
            ['Material da Parede', matProps.name],
            ['Reflexão / Absorção', `${Math.round(matProps.refl * 100)}% refl. / ${Math.round((1 - matProps.refl - matProps.trans) * 100)}% abs.`],
            ['Transmissão no Sólido', `${Math.round(matProps.trans * 100)}%`],
            ['Abertura da Porta', `${state.doorWidth} cm`],
          ]);
        } else {
          // Young N-Slit Diffraction Grating (N = 2..8!)
          const barrierX = 210, screenX = W - 180, cy = H * 0.5;
          const col = nmToColor(state.lamNm);

          // Barrier with N slits
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(barrierX, 45); ctx.lineTo(barrierX, H - 45); ctx.stroke();
          const slitSpacingPx = Math.min(26, 170 / state.nSlits);
          for (let i = 0; i < state.nSlits; i++) {
            const sy = cy + (i - (state.nSlits - 1) / 2) * slitSpacingPx;
            ctx.fillStyle = '#070b17'; ctx.fillRect(barrierX - 4, sy - 3, 8, 6);
            ctx.fillStyle = col; ctx.beginPath(); ctx.arc(barrierX, sy, 2.5, 0, Math.PI * 2); ctx.fill();
          }

          // Interference Intensity Pattern I(y) on screen + intensity curve on right!
          const N = state.nSlits;
          const kFactor = (state.slitD / state.lamNm) * 0.95;
          for (let y = 50; y <= H - 50; y += 2) {
            const dy = y - cy;
            const beta = dy * kFactor;
            let I;
            if (Math.abs(Math.sin(beta / 2)) < 1e-4) I = 1;
            else {
              const r = Math.sin((N * beta) / 2) / (N * Math.sin(beta / 2));
              I = r * r;
            }
            // Screen glow strip
            ctx.fillStyle = col;
            ctx.globalAlpha = Math.min(1, I * 0.95);
            ctx.fillRect(screenX - 8, y, 16, 2.5);
            ctx.globalAlpha = 1;
          }
          // Intensity graph curve to the right of screen
          ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath();
          for (let y = 50; y <= H - 50; y += 2) {
            const beta = (y - cy) * kFactor;
            const r = Math.abs(Math.sin(beta / 2)) < 1e-4 ? 1 : Math.sin((N * beta) / 2) / (N * Math.sin(beta / 2));
            const gx = screenX + 20 + r * r * 125;
            if (y === 50) ctx.moveTo(gx, y); else ctx.lineTo(gx, y);
          }
          ctx.stroke();

          ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(`Experimento de Young / Rede de Difração com N = ${N} fendas`, W / 2, 28);

          setTelemetry(telemetryEl, [
            ['Nº de Fendas (N)', `${N}`],
            ['Comprimento λ', `${state.lamNm} nm`],
            ['Espaçamento d', `${state.slitD} µm`],
            ['Largura dos Máximos', `∝ 1/N (${N > 2 ? 'mais estreitos e nítidos!' : 'padrão cosseno²'})`],
          ]);
        }
      },
      destroy() {
        canvas.removeEventListener('pointerdown', onDown);
      },
    };
  },
};
