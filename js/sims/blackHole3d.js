import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawHandle } from '../ui.js';
import { createCamera3D } from '../engine3d.js';

export const blackHole3dSim = {
  id: 'black-hole-lensing-3d',
  year: 4,
  yearLabel: 'Astronomia • Relatividade Geral 3D',
  cap: 'Astronomia — Buracos Negros, Raio de Schwarzschild e Lente Gravitacional',
  title: 'Buraco Negro 3D e Lente Gravitacional',
  desc: 'Gire o disco de acreção relativístico em 3D, dispare raios de luz para ver a deflexão gravitacional ou arraste uma galáxia atrás da lente para formar o Anel de Einstein.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'accretion', // 'accretion' | 'lensing' | 'tidal'
      massSolar: 10, // Solar masses
      showJets: true,
      impactB: 95, // photon impact parameter
      playing: true,
      phase: 0,
      photons: [],
      // Lensing
      galX: W * 0.5 + 45,
      galY: H * 0.5 - 25,
      // Tidal
      probeDist: 175,
      dragging: false,
    };

    const cam = createCamera3D(canvas, { rotX: 0.28, rotY: 0.3, autoSpin: 0.12, canDrag: () => state.mode === 'accretion' });

    function firePhotonBeam() {
      state.photons = [];
      for (let b = -180; b <= 180; b += 30) {
        if (Math.abs(b) < 10) continue;
        state.photons.push({ x: 40, y: H * 0.5 + b, vx: 320, vy: 0, trail: [], captured: false });
      }
    }

    const btnFire = document.createElement('button');
    btnFire.className = 'btn btn-primary';
    btnFire.textContent = '✨ Disparar Fótons';
    btnFire.onclick = () => { state.mode = 'accretion'; firePhotonBeam(); };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };
    actionsEl.append(btnFire, btnPlay);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Visualização',
      value: state.mode,
      columns: 3,
      options: [
        { value: 'accretion', label: 'Disco & Luz' },
        { value: 'lensing', label: 'Lente (Anel)' },
        { value: 'tidal', label: 'Maré (Roche)' },
      ],
      onChange: (v) => { state.mode = v; buildControls(); },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      addSlider(dynWrap, { label: 'Massa do Buraco Negro', min: 3, max: 40, step: 1, value: state.massSolar, unit: ' M☉', onChange: (v) => { state.massSolar = v; } });
      if (state.mode === 'accretion') {
        addCheckbox(dynWrap, { label: 'Jatos Relativísticos Polares (Quasar)', checked: state.showJets, onChange: (v) => { state.showJets = v; } });
      }
      if (state.mode === 'lensing') {
        addButtonGroup(dynWrap, {
          label: 'Alinhamento da Galáxia',
          value: '',
          columns: 2,
          options: [
            { value: 'ring', label: '🎯 Anel de Einstein' },
            { value: 'arcs', label: '🌙 Arcos Múltiplos' },
          ],
          onChange: (p) => {
            if (p === 'ring') { state.galX = W * 0.5; state.galY = H * 0.5; }
            else { state.galX = W * 0.5 + 55; state.galY = H * 0.5 - 28; }
          },
        });
      }
      if (state.mode === 'tidal') {
        addSlider(dynWrap, { label: 'Distância da Sonda (r)', min: 65, max: 280, step: 5, value: state.probeDist, format: (v) => `${(v / 20).toFixed(1)} R_s`, onChange: (v) => { state.probeDist = v; } });
      }
      addFormulaBox(dynWrap, [
        'Raio de Schwarzschild: R_s = 2·G·M / c²  (≈ 3 km por M☉)',
        state.mode === 'tidal'
          ? 'Força de Maré: Δa = (2·G·M / r³) · Δr (espaguetificação!)'
          : state.mode === 'lensing'
          ? 'Arraste a galáxia de fundo para o centro para ver o Anel de Einstein!'
          : 'Clique em "Disparar Fótons" para ver a curvatura da luz e captura!',
      ]);
    }
    buildControls();

    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };
    const onDown = (e) => {
      if (state.mode !== 'lensing') return;
      const p = getPointer(e);
      if (Math.hypot(p.x - state.galX, p.y - state.galY) < 40) state.dragging = true;
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const p = getPointer(e);
      state.galX = Math.max(80, Math.min(W - 80, p.x));
      state.galY = Math.max(80, Math.min(H - 80, p.y));
    };
    const onUp = () => { state.dragging = false; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const diskParticles = Array.from({ length: 160 }, () => ({
      r: 55 + Math.random() * 145,
      ang: Math.random() * Math.PI * 2,
      spd: 0.6 + Math.random() * 1.1,
    }));

    return {
      update(dt) {
        if (state.mode === 'accretion') {
          cam.update(dt, state.playing);
          if (!state.playing) return;
          state.phase += dt;
          for (const dp of diskParticles) {
            dp.ang += (dp.spd * 75 / dp.r) * dt;
          }
          // Photon geodesic approximation in 2D overlay
          const cx = W * 0.5, cy = H * 0.5;
          const rsPx = 18 + state.massSolar * 1.1;
          for (const ph of state.photons) {
            if (ph.captured) continue;
            const dx = cx - ph.x, dy = cy - ph.y;
            const dist = Math.hypot(dx, dy);
            if (dist < rsPx * 1.15) { ph.captured = true; continue; }
            // Deflection acceleration ~ GM / r^2 (enhanced near photon sphere)
            const gm = state.massSolar * 1.2e5;
            const acc = gm / (dist * dist);
            ph.vx += (dx / dist) * acc * dt;
            ph.vy += (dy / dist) * acc * dt;
            const spd = Math.hypot(ph.vx, ph.vy) || 1;
            ph.vx = (ph.vx / spd) * 320;
            ph.vy = (ph.vy / spd) * 320;
            ph.x += ph.vx * dt;
            ph.y += ph.vy * dt;
            ph.trail.push({ x: ph.x, y: ph.y });
            if (ph.trail.length > 140) ph.trail.shift();
          }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.5;
        const rsKm = 2.95 * state.massSolar;
        const rsPx = 18 + state.massSolar * 1.1;

        if (state.mode === 'accretion') {
          // Accretion disk particles (Doppler blue on approaching side, red/orange on receding)
          const back = [], front = [];
          for (const dp of diskParticles) {
            const p = cam.project(Math.cos(dp.ang) * dp.r, 0, Math.sin(dp.ang) * dp.r, cx, cy, 1);
            const item = { p, dp };
            if (p.z < 0) back.push(item); else front.push(item);
          }

          const drawDiskList = (list) => {
            for (const { p, dp } of list) {
              const hot = 1 - (dp.r - 55) / 145;
              const col = p.sx < cx ? `rgba(254, 240, 138, ${0.45 + hot * 0.5})` : `rgba(249, 115, 22, ${0.35 + hot * 0.55})`;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, (1.8 + hot * 2.5) * p.scale, 0, Math.PI * 2);
              ctx.fill();
            }
          };

          drawDiskList(back);

          // Polar Relativistic Jets (Quasar / M87*)
          if (state.showJets) {
            const jTop = cam.project(0, -230, 0, cx, cy, 1);
            const jBot = cam.project(0, 230, 0, cx, cy, 1);
            ctx.save();
            const jetGrad = ctx.createLinearGradient(jTop.sx, jTop.sy, jBot.sx, jBot.sy);
            jetGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            jetGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.72)');
            jetGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.95)');
            jetGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.72)');
            jetGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.strokeStyle = jetGrad;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 18;
            ctx.lineWidth = 8;
            ctx.beginPath(); ctx.moveTo(jTop.sx, jTop.sy); ctx.lineTo(jBot.sx, jBot.sy); ctx.stroke();
            ctx.restore();
          }

          // Photon sphere glow + Event Horizon
          ctx.save();
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 32;
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.arc(cx, cy, rsPx, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(254, 215, 170, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();

          // Photon sphere dashed circle
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(cx, cy, rsPx * 1.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          drawDiskList(front);

          // Deflected photon rays
          for (const ph of state.photons) {
            if (ph.trail.length < 2) continue;
            ctx.strokeStyle = ph.captured ? '#f43f5e' : '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ph.trail.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
            ctx.stroke();
          }

          setTelemetry(telemetryEl, [
            ['Massa M', `${state.massSolar} M☉`],
            ['Raio Schwarzschild R_s', `${rsKm.toFixed(1)} km`],
            ['Esfera de Fótons (1,5 R_s)', `${(rsKm * 1.5).toFixed(1)} km`],
            ['Vel. Escape no Horizonte', 'c = 299.792 km/s'],
          ]);
        } else if (state.mode === 'lensing') {
          // Gravitational Lensing (Einstein Ring)
          const einsteinR = 55 + state.massSolar * 2.1;
          const dx = state.galX - cx;
          const dy = state.galY - cy;
          const beta = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);

          // Central massive galaxy / black hole lens
          ctx.save();
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 26;
          ctx.fillStyle = '#020617';
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // True background galaxy position (draggable)
          ctx.save();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.beginPath();
          ctx.arc(state.galX, state.galY, 12, 0, Math.PI * 2);
          ctx.fill();
          drawHandle(ctx, state.galX, state.galY, state.dragging, '#38bdf8', 6);
          ctx.restore();

          // Lensed arcs (solution of theta^2 - beta*theta - theta_E^2 = 0)
          const disc = Math.sqrt(beta * beta + 4 * einsteinR * einsteinR);
          const rPlus = (beta + disc) / 2;
          const rMinus = (beta - disc) / 2; // negative -> opposite side

          const arcSpread = beta < 12 ? Math.PI : Math.min(Math.PI * 0.92, (einsteinR / Math.max(15, beta)) * 0.55);

          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 16;
          ctx.lineWidth = beta < 14 ? 9 : 7;
          ctx.lineCap = 'round';
          // Primary arc
          ctx.beginPath();
          ctx.arc(cx, cy, rPlus, ang - arcSpread, ang + arcSpread);
          ctx.stroke();
          // Secondary inverted arc on opposite side
          if (beta >= 12) {
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(cx, cy, Math.abs(rMinus), ang + Math.PI - arcSpread * 0.75, ang + Math.PI + arcSpread * 0.75);
            ctx.stroke();
          }
          ctx.restore();

          ctx.fillStyle = beta < 14 ? '#34d399' : '#cbd5e1';
          ctx.font = 'bold 14px Space Grotesk, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(beta < 14 ? '✨ ANEL DE EINSTEIN PERFEITO (alinhamento exato!)' : 'Arraste a galáxia azul para o centro da lente gravitacional!', cx, 46);

          setTelemetry(telemetryEl, [
            ['Raio de Einstein θ_E', `${(einsteinR / 25).toFixed(2)}″`],
            ['Desalinhamento β', `${(beta / 25).toFixed(2)}″`],
            ['Status da Imagem', beta < 14 ? 'Anel de Einstein completo' : 'Arcos múltiplos distorcidos'],
          ]);
        } else {
          // Tidal Force / Spaghettification
          const bhX = W * 0.28, bhY = H * 0.52;
          const rocheR = 125 + state.massSolar * 1.4;

          // Roche limit ring
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
          ctx.setLineDash([6, 5]);
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(bhX, bhY, rocheR, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#f43f5e'; ctx.font = '10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText('Limite de Roche', bhX, bhY - rocheR - 8);

          // Black hole
          ctx.save();
          ctx.shadowColor = '#f97316'; ctx.shadowBlur = 28;
          ctx.fillStyle = '#000';
          ctx.beginPath(); ctx.arc(bhX, bhY, rsPx, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fed7aa'; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();

          // Stretched star/probe
          const px = bhX + state.probeDist;
          const py = bhY;
          const tidalFactor = Math.min(4.8, (state.massSolar * 1.4e5) / Math.pow(state.probeDist, 3) * 1.6);
          const rx = 24 * (1 + tidalFactor * 0.85);
          const ry = Math.max(5, 24 / (1 + tidalFactor * 0.65));

          ctx.save();
          ctx.fillStyle = tidalFactor > 1.2 ? 'rgba(249, 115, 22, 0.85)' : 'rgba(56, 189, 248, 0.85)';
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();

          const insideRoche = state.probeDist < rocheR;
          ctx.fillStyle = insideRoche ? '#f43f5e' : '#34d399';
          ctx.font = 'bold 14px Space Grotesk, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(insideRoche ? '⚠️ ESPAGUETIFICAÇÃO! (Estiramento radial extremo)' : 'Estrela/Sonda íntegra fora do Limite de Roche', W * 0.56, 48);

          const rRatio = Math.max(1.05, state.probeDist / 20);
          const timeDil = Math.sqrt(Math.max(0.01, 1 - 1 / rRatio));
          setTelemetry(telemetryEl, [
            ['Distância r', `${rRatio.toFixed(1)} R_s`],
            ['Relógio Local (√(1−R_s/r))', `${(timeDil * 100).toFixed(1)}% do tempo distante`],
            ['Fator de Estiramento', `${(rx / ry).toFixed(2)}×`],
            ['Status', insideRoche ? 'Dentro do Limite de Roche!' : 'Fora do Limite de Roche'],
          ]);
        }
      },
      destroy() {
        cam.destroy();
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      },
    };
  },
};
