import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawGrid, drawHandle } from '../ui.js';

export const acousticsSim = {
  id: 'acoustics',
  year: 2,
  yearLabel: '2º Ano • Acústica',
  cap: 'Cap. 19 — Efeito Doppler, Tubos Sonoros e Batimentos',
  title: 'Acústica: Doppler (Mach), Tubos Sonoros e Batimentos',
  desc: 'Arraste o observador 👂 diante da fonte sonora (até Mach 1,6 supersônico!), estique o Tubo Sonoro (Aberto/Fechado) ou ouça Batimentos reais com Web Audio API!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'doppler', // 'doppler' | 'tubes' | 'beats'
      // Mode 1: Doppler & Mach Cone
      mach: 0.55,      // 0.0 to 1.6 (v_source / v_sound)
      f0: 440,         // Hz (A4)
      srcX: 120,
      srcY: 225,
      obs: { x: 615, y: 315 },
      fronts: [],
      emitTimer: 0,
      // Mode 2: Sound Tubes (Open vs Closed)
      tubeType: 'open', // 'open' | 'closed'
      tubeL: 0.85,      // meters (0.4..1.6 m)
      tubeN: 1,         // harmonic index (open: 1..5, closed: 1,3,5,7)
      showPressure: false,
      airDots: [],
      // Mode 3: Beats
      f1: 220,          // Hz
      f2: 224,          // Hz
      // Shared
      playing: true,
      soundOn: false,
      audioVol: 6,      // % (1..15)
      audioCtx: null,
      osc1: null,
      osc2: null,
      gainNode: null,
      dragging: null,
      t: 0,
    };

    const V_SOUND_MS = 340; // m/s
    const V_SOUND_PX = 145; // px/s visual wave speed

    // Seed longitudinal air particles inside tube
    for (let i = 0; i < 140; i++) {
      state.airDots.push({ u: Math.random(), v: Math.random() });
    }

    function stopAudio() {
      state.soundOn = false;
      soundBtn.textContent = '🔇 Ouvir Som (Web Audio)';
      if (state.osc1) { try { state.osc1.stop(); } catch {} state.osc1 = null; }
      if (state.osc2) { try { state.osc2.stop(); } catch {} state.osc2 = null; }
      if (state.audioCtx) { try { state.audioCtx.close(); } catch {} state.audioCtx = null; }
      state.gainNode = null;
    }

    function startAudio() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      stopAudio();
      const ac = new AC();
      const gain = ac.createGain();
      gain.gain.value = state.audioVol / 100; // classroom-safe configurable volume!
      gain.connect(ac.destination);

      const o1 = ac.createOscillator();
      const o2 = ac.createOscillator();
      o1.type = 'sine';
      o2.type = 'sine';
      o1.connect(gain);
      o2.connect(gain);
      o1.start();
      o2.start();

      state.audioCtx = ac;
      state.gainNode = gain;
      state.osc1 = o1;
      state.osc2 = o2;
      state.soundOn = true;
      soundBtn.textContent = '🔊 Som Ligado (Mutar)';
    }

    const soundBtn = document.createElement('button');
    soundBtn.className = 'btn';
    soundBtn.textContent = '🔇 Ouvir Som (Web Audio)';
    soundBtn.onclick = () => (state.soundOn ? stopAudio() : startAudio());

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn primary';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    actionsEl.append(pauseBtn, soundBtn);

    addButtonGroup(controlsEl, {
      label: 'Experimento de Acústica',
      columns: 3,
      value: state.mode,
      options: [
        { value: 'doppler', label: 'Doppler / Mach' },
        { value: 'tubes', label: 'Tubos Sonoros' },
        { value: 'beats', label: 'Batimentos' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addSlider(controlsEl, {
      label: 'Velocidade Fonte (Mach v/v_s)',
      min: 0.0, max: 1.6, step: 0.05, value: state.mach, unit: ' M',
      onChange: (v) => { state.mach = v; },
    });

    addButtonGroup(controlsEl, {
      label: 'Tipo de Tubo Sonoro',
      columns: 2,
      value: state.tubeType,
      options: [
        { value: 'open', label: 'Aberto (n=1,2,3...)' },
        { value: 'closed', label: 'Fechado (n=1,3,5...)' },
      ],
      onChange: (v) => {
        state.tubeType = v;
        if (v === 'closed' && state.tubeN % 2 === 0) {
          state.tubeN += 1;
          harmSlider.setDisplayValue(state.tubeN);
        }
      },
    });

    const harmSlider = addSlider(controlsEl, {
      label: 'Harmônico do Tubo (n)',
      min: 1, max: 7, step: 1, value: state.tubeN, unit: 'º',
      onChange: (v) => {
        if (state.tubeType === 'closed' && v % 2 === 0) {
          state.tubeN = Math.min(7, v + 1);
          harmSlider.setDisplayValue(state.tubeN);
        } else {
          state.tubeN = Math.min(state.tubeType === 'open' ? 5 : 7, v);
          harmSlider.setDisplayValue(state.tubeN);
        }
      },
    });

    const lenSlider = addSlider(controlsEl, {
      label: 'Comprimento do Tubo (L)',
      min: 0.4, max: 1.6, step: 0.05, value: state.tubeL, unit: ' m',
      onChange: (v) => { state.tubeL = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Onda de Pressão (defasada 90°)',
      checked: state.showPressure,
      onChange: (v) => { state.showPressure = v; },
    });

    addSlider(controlsEl, {
      label: 'Frequência f₁ (Batimentos)',
      min: 180, max: 320, step: 1, value: state.f1, unit: ' Hz',
      onChange: (v) => { state.f1 = v; },
    });

    addSlider(controlsEl, {
      label: 'Frequência f₂ (Batimentos)',
      min: 180, max: 320, step: 1, value: state.f2, unit: ' Hz',
      onChange: (v) => { state.f2 = v; },
    });

    addSlider(controlsEl, {
      label: 'Volume (Web Audio)',
      min: 1, max: 15, step: 1, value: state.audioVol, unit: '%',
      onChange: (v) => { state.audioVol = v; },
    });

    addFormulaBox(controlsEl, [
      'Doppler: f_obs = f₀ · v_s / (v_s ∓ v_r)',
      'Aberto: fₙ = n·v/(2L) | Fechado: fₙ = n·v/(4L) (ímpar)',
      'Batimentos: f_bat = |f₁ − f₂|'
    ]);

    const tubeStartX = 110;
    const getTubeEndX = () => tubeStartX + state.tubeL * 380;

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'doppler') {
        if (Math.hypot(mx - state.obs.x, my - state.obs.y) < 34) state.dragging = 'obs';
      } else if (state.mode === 'tubes') {
        if (Math.abs(mx - getTubeEndX()) < 34) state.dragging = 'tubeL';
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (state.dragging === 'obs') {
        state.obs.x = Math.max(40, Math.min(canvas.width - 40, mx));
        state.obs.y = Math.max(50, Math.min(canvas.height - 50, my));
      } else if (state.dragging === 'tubeL') {
        const newL = Math.round(Math.max(0.4, Math.min(1.6, (mx - tubeStartX) / 380)) * 20) / 20;
        state.tubeL = newL;
        lenSlider.setDisplayValue(newL);
      }
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function computeDopplerFreq() {
      const dx = state.obs.x - state.srcX;
      const dy = state.obs.y - state.srcY;
      const dist = Math.hypot(dx, dy) || 1;
      const cosAlpha = dx / dist; // source moves along +X!
      const vr = state.mach * V_SOUND_MS * cosAlpha; // radial speed toward observer
      const denom = V_SOUND_MS - vr;
      if (Math.abs(denom) < 12) return { fObs: Infinity, regime: '⚡ ESTRONDO SÔNICO!' };
      const fObs = Math.abs((state.f0 * V_SOUND_MS) / denom);
      return { fObs, regime: vr > 10 ? 'Aproximando (mais agudo ↑)' : vr < -10 ? 'Afastando (mais grave ↓)' : 'Perpendicular (f = f₀)' };
    }

    function update(dt) {
      if (state.playing) {
        state.t += dt;
        if (state.mode === 'doppler') {
          state.srcX += state.mach * V_SOUND_PX * dt;
          if (state.srcX > canvas.width + 45) {
            state.srcX = -35;
            state.fronts = [];
          }
          state.emitTimer += dt;
          if (state.emitTimer >= 0.16) {
            state.emitTimer -= 0.16;
            state.fronts.push({ x: state.srcX, y: state.srcY, r: 4 });
          }
          for (let i = state.fronts.length - 1; i >= 0; i--) {
            state.fronts[i].r += V_SOUND_PX * dt;
            if (state.fronts[i].r > 720) state.fronts.splice(i, 1);
          }
        }
      }

      // Sync live Web Audio frequencies when unmuted (and mute smoothly while paused!)
      if (state.soundOn && state.osc1 && state.osc2 && state.audioCtx && state.gainNode) {
        const now = state.audioCtx.currentTime;
        state.gainNode.gain.setTargetAtTime(state.playing ? state.audioVol / 100 : 0, now, 0.03);
        if (state.mode === 'doppler') {
          const { fObs } = computeDopplerFreq();
          const fSafe = Number.isFinite(fObs) ? Math.max(100, Math.min(1400, fObs)) : 1200;
          state.osc1.frequency.setTargetAtTime(fSafe, now, 0.04);
          state.osc2.frequency.setTargetAtTime(fSafe, now, 0.04);
        } else if (state.mode === 'tubes') {
          const fTube = state.tubeType === 'open'
            ? (state.tubeN * V_SOUND_MS) / (2 * state.tubeL)
            : (state.tubeN * V_SOUND_MS) / (4 * state.tubeL);
          const fSafe = Math.max(80, Math.min(1400, fTube));
          state.osc1.frequency.setTargetAtTime(fSafe, now, 0.04);
          state.osc2.frequency.setTargetAtTime(fSafe, now, 0.04);
        } else {
          state.osc1.frequency.setTargetAtTime(state.f1, now, 0.03);
          state.osc2.frequency.setTargetAtTime(state.f2, now, 0.03);
        }
      }

      // Telemetry
      if (state.mode === 'doppler') {
        const { fObs, regime } = computeDopplerFreq();
        const machDeg = state.mach > 1 ? ((Math.asin(1 / state.mach) * 180) / Math.PI).toFixed(1) + '°' : 'Subsônico';
        setTelemetry(telemetryEl, [
          ['Velocidade', `${(state.mach * V_SOUND_MS).toFixed(0)} m/s (Mach ${state.mach.toFixed(2)})`],
          ['f₀ (fonte)', `${state.f0} Hz`],
          ['f_obs (👂)', Number.isFinite(fObs) ? `${fObs.toFixed(0)} Hz` : '∞ (Choque!)'],
          ['Cone de Mach', machDeg],
          ['Efeito', regime],
        ]);
      } else if (state.mode === 'tubes') {
        const isOpen = state.tubeType === 'open';
        const fTube = isOpen ? (state.tubeN * V_SOUND_MS) / (2 * state.tubeL) : (state.tubeN * V_SOUND_MS) / (4 * state.tubeL);
        const lam = V_SOUND_MS / fTube;
        setTelemetry(telemetryEl, [
          ['Tubo', isOpen ? 'Aberto (V nas 2 pontas)' : 'Fechado (N no fundo, V na boca)'],
          ['Harmônico', `${state.tubeN}º`],
          ['Comprimento L', `${state.tubeL.toFixed(2)} m`],
          ['Frequência fₙ', `${fTube.toFixed(1)} Hz`],
          ['λ', `${lam.toFixed(2)} m`],
        ]);
      } else {
        const fBat = Math.abs(state.f1 - state.f2);
        const fAvg = (state.f1 + state.f2) / 2;
        setTelemetry(telemetryEl, [
          ['f₁ / f₂', `${state.f1} Hz / ${state.f2} Hz`],
          ['Batimento f_bat', `${fBat} Hz (${fBat} pulsos/s)`],
          ['Tom médio', `${fAvg.toFixed(1)} Hz`],
          ['Dica', 'Ligue o botão 🔇 Ouvir Som para escutar os batimentos reais!'],
        ]);
      }
    }

    function drawDoppler(w, h) {
      // Expanding Sound Wavefronts
      for (const fr of state.fronts) {
        const alpha = Math.max(0.06, 1 - fr.r / 640);
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(fr.x, fr.y, fr.r, 0, Math.PI * 2); ctx.stroke();
      }

      // Mach Cone Shockwave Lines when supersonic (Mach > 1.0)!
      if (state.mach > 1.0) {
        const theta = Math.asin(1 / state.mach);
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(state.srcX, state.srcY);
        ctx.lineTo(state.srcX - Math.cos(theta) * 520, state.srcY - Math.sin(theta) * 520);
        ctx.moveTo(state.srcX, state.srcY);
        ctx.lineTo(state.srcX - Math.cos(theta) * 520, state.srcY + Math.sin(theta) * 520);
        ctx.stroke();
        ctx.restore();
      }

      // Moving Sound Source (Ambulance mirrored to face +X / Jet supersonic!)
      ctx.save();
      ctx.translate(state.srcX, state.srcY);
      if (state.mach < 1.0) ctx.scale(-1, 1);
      ctx.font = '32px Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(state.mach >= 1.0 ? '✈️' : '🚑', 0, 0);
      ctx.restore();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

      // Draggable Observer Ear 👂
      ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(state.obs.x, state.obs.y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = '24px Inter, sans-serif';
      ctx.fillText('👂', state.obs.x, state.obs.y);
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText('Observador (arraste)', state.obs.x, Math.min(h - 14, state.obs.y + 34));

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.fillText(
        state.mach >= 1.0
          ? `Regime Supersônico (Mach ${state.mach.toFixed(2)}) — Onda de Choque (Cone de Mach)!`
          : 'Efeito Doppler — Frentes comprimidas à frente (agudo) e estiradas atrás (grave)',
        w / 2, 32
      );
    }

    function drawTubes(w, h) {
      const x0 = tubeStartX;
      const x1 = getTubeEndX();
      const lenPx = x1 - x0;
      const cy = 245;
      const tubeH = 112;
      const isOpen = state.tubeType === 'open';
      const n = state.tubeN;
      const osc = Math.cos(state.t * (4.5 + n * 1.1));

      // Tube walls (Closed end on left wall if closed tube!)
      ctx.fillStyle = 'rgba(18, 25, 48, 0.85)';
      ctx.fillRect(x0, cy - tubeH / 2, lenPx, tubeH);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0, cy - tubeH / 2); ctx.lineTo(x1, cy - tubeH / 2);
      ctx.moveTo(x0, cy + tubeH / 2); ctx.lineTo(x1, cy + tubeH / 2);
      if (!isOpen) {
        ctx.moveTo(x0, cy - tubeH / 2); ctx.lineTo(x0, cy + tubeH / 2);
      }
      ctx.stroke();

      // Draggable right mouth handle to stretch length L (drawHandle)!
      drawHandle(ctx, x1, cy, state.dragging === 'tubeL', '#fbbf24', 8.5);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('↔ Arraste L', x1, cy - tubeH / 2 - 14);

      // Displacement wave shape function u(f) for f in [0..1]
      const dispAmp = (f) => (isOpen ? Math.cos(n * Math.PI * f) : Math.sin((n * Math.PI * f) / 2));

      // Longitudinal oscillating air particles inside tube!
      ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
      for (const dot of state.airDots) {
        const dx = dispAmp(dot.u) * osc * 16;
        const px = Math.max(x0 + 4, Math.min(x1 - 4, x0 + dot.u * lenPx + dx));
        const py = cy - tubeH / 2 + 12 + dot.v * (tubeH - 24);
        ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fill();
      }

      // Standing displacement wave envelope overlay
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const f = i / 120;
          const px = x0 + f * lenPx;
          const py = cy + sgn * dispAmp(f) * (tubeH * 0.42) * osc;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Optional 90-degree phase-shifted Pressure Standing Wave envelope!
      if (state.showPressure) {
        const pressAmp = (f) => (isOpen ? Math.sin(n * Math.PI * f) : Math.cos((n * Math.PI * f) / 2));
        ctx.save();
        ctx.strokeStyle = '#f97316';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2.2;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= 120; i++) {
            const f = i / 120;
            const px = x0 + f * lenPx;
            const py = cy + sgn * pressAmp(f) * (tubeH * 0.42) * osc;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = '#f97316';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText('-- Pressão (90°)', x0, cy - tubeH / 2 - 14);
      }

      // Node (N) and Antinode (V) labels below tube
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      const steps = isOpen ? 2 * n : n;
      for (let k = 0; k <= steps; k++) {
        const f = k / steps;
        const px = x0 + f * lenPx;
        const isAntinode = isOpen ? k % 2 === 0 : k % 2 === 1;
        ctx.fillStyle = isAntinode ? '#34d399' : '#f87171';
        ctx.fillText(isAntinode ? 'V' : 'N', px, cy + tubeH / 2 + 22);
      }

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.fillText(
        `Tubo ${isOpen ? 'Aberto' : 'Fechado'} — ${n}º Harmônico (L = ${state.tubeL.toFixed(2)} m) • Partículas oscilando longitudinalmente!`,
        w / 2, 34
      );
    }

    function drawBeats(w, h) {
      const f1 = state.f1, f2 = state.f2;
      const fBat = Math.abs(f1 - f2);
      const tSpan = 0.5; // 0.5 second visual window so beats are crystal clear!
      const scroll = state.t * 0.08;

      const drawPanel = (yTop, panelH, title, color, evalY, drawEnv = false) => {
        ctx.fillStyle = 'rgba(18, 25, 48, 0.88)';
        ctx.strokeStyle = '#26335c';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(36, yTop, w - 72, panelH, 8); ctx.fill(); ctx.stroke();

        const midY = yTop + panelH / 2 + 6;
        ctx.fillStyle = color;
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(title, 48, yTop + 18);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 380; i++) {
          const frac = i / 380;
          const tt = frac * tSpan + scroll;
          const x = 48 + frac * (w - 96);
          const y = midY - evalY(tt) * (panelH * 0.34);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        if (drawEnv) {
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.8;
          for (const sgn of [-1, 1]) {
            ctx.beginPath();
            for (let i = 0; i <= 220; i++) {
              const frac = i / 220;
              const tt = frac * tSpan + scroll;
              const x = 48 + frac * (w - 96);
              const env = Math.abs(Math.cos(Math.PI * (f1 - f2) * tt));
              const y = midY - sgn * env * (panelH * 0.34);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          ctx.restore();
        }
      };

      // Scaled display frequencies for clear visual waves while keeping exact f_bat = |f1 - f2|!
      const fBaseVis = 48;
      const f2Vis = fBaseVis + (f2 - f1);
      drawPanel(26, 112, `Onda 1: f₁ = ${f1} Hz`, '#38bdf8', (t) => Math.sin(2 * Math.PI * fBaseVis * t));
      drawPanel(152, 112, `Onda 2: f₂ = ${f2} Hz`, '#a855f7', (t) => Math.sin(2 * Math.PI * f2Vis * t));
      drawPanel(
        278, 192,
        `Superposição (y₁ + y₂) — Frequência de Batimento f_bat = |f₁ − f₂| = ${fBat} Hz`,
        '#34d399',
        (t) => 0.5 * (Math.sin(2 * Math.PI * fBaseVis * t) + Math.sin(2 * Math.PI * f2Vis * t)),
        true
      );
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      if (state.mode === 'doppler') drawDoppler(w, h);
      else if (state.mode === 'tubes') drawTubes(w, h);
      else drawBeats(w, h);
    }

    function destroy() {
      stopAudio();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
