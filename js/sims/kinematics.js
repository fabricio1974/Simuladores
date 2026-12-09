import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';

export const kinematicsSim = {
  id: 'kinematics',
  year: 1,
  yearLabel: '1º Ano • Cinemática',
  cap: 'Caps. 2 a 6 — MRU, MRUV, Encontro e Queda Livre',
  title: 'Cinemática: Pista, Encontro e Gráficos',
  desc: 'Arraste os carros na pista ou o cursor de tempo nos gráficos s×t, v×t e a×t. Compare MRU, MRUV, ultrapassagens e queda livre no vácuo e no ar.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: 'chase', // 'chase' | 'freefall'
      t: 0,
      tMax: 10,
      timeScale: 1.0,
      playing: true,
      // Car A (cyan) & Car B (amber)
      s0A: 0, v0A: 14, aA: 0,
      s0B: 45, v0B: 2, aB: 2.0,
      // Freefall
      h0: 80,
      g: 9.8,
      airDrag: true,
      showVectors: true,
      showArea: true,
      showStrobe: true,
      dragging: null, // 'carA' | 'carB' | 'time'
    };

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlayBtn = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlayBtn();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlayBtn(); };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Reiniciar';
    btnReset.onclick = () => { state.t = 0; state.playing = true; syncPlayBtn(); };
    actionsEl.append(btnPlay, btnReset);

    const dynamicWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Cenário',
      value: state.mode,
      columns: 2,
      options: [
        { value: 'chase', label: 'MRU / MRUV (2 Carros)' },
        { value: 'freefall', label: 'Queda Livre (Vácuo vs Ar)' },
      ],
      onChange: (v) => {
        state.mode = v;
        state.t = 0;
        state.playing = true;
        syncPlayBtn();
        buildControls();
      },
    });
    controlsEl.appendChild(dynamicWrap);

    function buildControls() {
      dynamicWrap.innerHTML = '';
      if (state.mode === 'chase') {
        addButtonGroup(dynamicWrap, {
          label: 'Problemas Clássicos',
          value: '',
          columns: 3,
          options: [
            { value: 'overtake', label: 'Ultrapassagem' },
            { value: 'brake', label: 'Frenagem' },
            { value: 'opposite', label: 'Opostos' },
          ],
          onChange: (p) => {
            state.t = 0;
            if (p === 'overtake') { state.s0A = 0; state.v0A = 16; state.aA = 0; state.s0B = 45; state.v0B = 2; state.aB = 2.0; }
            else if (p === 'brake') { state.s0A = 10; state.v0A = 24; state.aA = -3.0; state.s0B = 110; state.v0B = 0; state.aB = 0; }
            else { state.s0A = 10; state.v0A = 14; state.aA = 0.5; state.s0B = 180; state.v0B = -10; state.aB = -0.5; }
            state.playing = true; syncPlayBtn();
            buildControls();
          },
        });
        addSlider(dynamicWrap, { label: 'Carro A — v₀', min: -10, max: 30, step: 1, value: state.v0A, unit: ' m/s', onChange: (v) => { state.v0A = v; } });
        addSlider(dynamicWrap, { label: 'Carro A — a', min: -4, max: 6, step: 0.5, value: state.aA, unit: ' m/s²', onChange: (v) => { state.aA = v; } });
        addSlider(dynamicWrap, { label: 'Carro B — v₀', min: -10, max: 30, step: 1, value: state.v0B, unit: ' m/s', onChange: (v) => { state.v0B = v; } });
        addSlider(dynamicWrap, { label: 'Carro B — a', min: -4, max: 6, step: 0.5, value: state.aB, unit: ' m/s²', onChange: (v) => { state.aB = v; } });
        addCheckbox(dynamicWrap, { label: 'Mostrar vetores v e a', checked: state.showVectors, onChange: (v) => { state.showVectors = v; } });
        addCheckbox(dynamicWrap, { label: 'Estroboscópio (marcas a cada 1 s)', checked: state.showStrobe, onChange: (v) => { state.showStrobe = v; } });
        addCheckbox(dynamicWrap, { label: 'Destacar área Δs no gráfico v×t', checked: state.showArea, onChange: (v) => { state.showArea = v; } });
        addButtonGroup(dynamicWrap, {
          label: 'Velocidade do Tempo',
          value: String(state.timeScale),
          columns: 3,
          options: [{ value: '0.5', label: '0,5×' }, { value: '1', label: '1×' }, { value: '2', label: '2×' }],
          onChange: (v) => { state.timeScale = Number(v); },
        });
        addFormulaBox(dynamicWrap, [
          's(t) = s₀ + v₀·t + ½·a·t²',
          'v(t) = v₀ + a·t  |  v² = v₀² + 2·a·Δs',
          'Área sob v×t = deslocamento Δs',
        ]);
      } else {
        addButtonGroup(dynamicWrap, {
          label: 'Gravidade Local',
          value: '',
          columns: 4,
          options: [
            { value: '1.6', label: 'Lua' },
            { value: '3.7', label: 'Marte' },
            { value: '9.8', label: 'Terra' },
            { value: '24.8', label: 'Júpiter' },
          ],
          onChange: (v) => { state.g = Number(v); state.t = 0; buildControls(); },
        });
        addSlider(dynamicWrap, { label: 'Altura inicial (h₀)', min: 20, max: 120, step: 5, value: state.h0, unit: ' m', onChange: (v) => { state.h0 = v; state.t = 0; } });
        addSlider(dynamicWrap, { label: 'Gravidade (g)', min: 1.6, max: 24.8, step: 0.2, value: state.g, unit: ' m/s²', format: (v) => `${v.toFixed(1)} m/s²`, onChange: (v) => { state.g = v; state.t = 0; } });
        addCheckbox(dynamicWrap, { label: 'Ativar resistência do ar (tubo direito)', checked: state.airDrag, onChange: (v) => { state.airDrag = v; } });
        addCheckbox(dynamicWrap, { label: 'Mostrar vetores Peso e Arrasto', checked: state.showVectors, onChange: (v) => { state.showVectors = v; } });
        addFormulaBox(dynamicWrap, [
          'No vácuo: h(t) = h₀ − ½·g·t²  |  t_queda = √(2h₀/g)',
          'Com ar: F_ar = k·v² → atinge velocidade terminal v_term',
          'Galileu: no vácuo, pena e esfera caem juntas!',
        ]);
      }
    }
    buildControls();

    const posA = (t) => state.s0A + state.v0A * t + 0.5 * state.aA * t * t;
    const velA = (t) => state.v0A + state.aA * t;
    const posB = (t) => state.s0B + state.v0B * t + 0.5 * state.aB * t * t;
    const velB = (t) => state.v0B + state.aB * t;

    function solveMeetingTime() {
      const da = 0.5 * (state.aA - state.aB);
      const dv = state.v0A - state.v0B;
      const ds = state.s0A - state.s0B;
      if (Math.abs(da) < 1e-6) {
        if (Math.abs(dv) < 1e-6) return null;
        const t = -ds / dv;
        return t > 0 && t <= 60 ? t : null;
      }
      const disc = dv * dv - 4 * da * ds;
      if (disc < 0) return null;
      const r1 = (-dv - Math.sqrt(disc)) / (2 * da);
      const r2 = (-dv + Math.sqrt(disc)) / (2 * da);
      const valid = [r1, r2].filter((r) => r > 0.01 && r <= 60).sort((a, b) => a - b);
      return valid.length ? valid[0] : null;
    }

    // Track & Graph layout
    const trackX0 = 60, trackX1 = W - 60, trackLen = 200; // 200 m road
    const sToX = (s) => trackX0 + (s / trackLen) * (trackX1 - trackX0);
    const xToS = (x) => Math.max(0, Math.min(trackLen, ((x - trackX0) / (trackX1 - trackX0)) * trackLen));

    const gTop = 250, gH = H - gTop - 42, gGap = 24;
    const gW = (W - 100 - gGap * 2) / 3;
    const graphs = [
      { x: 50, y: gTop, w: gW, h: gH, title: 'Posição s(t) [m]' },
      { x: 50 + gW + gGap, y: gTop, w: gW, h: gH, title: 'Velocidade v(t) [m/s]' },
      { x: 50 + (gW + gGap) * 2, y: gTop, w: gW, h: gH, title: 'Aceleração a(t) [m/s²]' },
    ];

    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };

    const onDown = (e) => {
      if (state.mode !== 'chase') return;
      const p = getPointer(e);
      const ax = sToX(posA(state.t));
      const bx = sToX(posB(state.t));
      if (Math.hypot(p.x - ax, p.y - 105) < 26) {
        state.dragging = 'carA';
        state.playing = false;
        syncPlayBtn();
        return;
      }
      if (Math.hypot(p.x - bx, p.y - 165) < 26) {
        state.dragging = 'carB';
        state.playing = false;
        syncPlayBtn();
        return;
      }
      for (const g of graphs) {
        if (p.x >= g.x && p.x <= g.x + g.w && p.y >= g.y && p.y <= g.y + g.h) {
          state.dragging = 'time';
          state.playing = false;
          syncPlayBtn();
          state.t = Math.max(0, Math.min(state.tMax, ((p.x - g.x) / g.w) * state.tMax));
          return;
        }
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const p = getPointer(e);
      if (state.dragging === 'carA') {
        state.t = 0;
        state.s0A = Math.round(xToS(p.x));
      } else if (state.dragging === 'carB') {
        state.t = 0;
        state.s0B = Math.round(xToS(p.x));
      } else if (state.dragging === 'time') {
        const g = graphs.find((gr) => p.x >= gr.x - 10 && p.x <= gr.x + gr.w + 10) || graphs[0];
        state.t = Math.max(0, Math.min(state.tMax, ((p.x - g.x) / g.w) * state.tMax));
      }
    };

    const onUp = () => { state.dragging = null; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    function drawCar(x, y, color, label, v, a) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - 22, y - 12, 44, 20, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.beginPath();
      ctx.roundRect(x - 10, y - 10, 22, 10, 3);
      ctx.fill();
      // Wheels
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(x - 12, y + 9, 5, 0, Math.PI * 2);
      ctx.arc(x + 12, y + 9, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y - 18);

      if (state.showVectors) {
        if (Math.abs(v) > 0.3) drawArrow(ctx, x, y - 2, x + Math.max(-90, Math.min(90, v * 2.5)), y - 2, '#38bdf8', 2.4);
        if (Math.abs(a) > 0.1) drawArrow(ctx, x, y + 18, x + Math.max(-70, Math.min(70, a * 12)), y + 18, '#fbbf24', 2.2);
      }
      ctx.restore();
    }

    function drawGraph(g, fnA, fnB, minY, maxY, fillArea = false) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(g.x, g.y, g.w, g.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(g.title, g.x + 10, g.y + 18);

      const padT = 28, padB = 22, padL = 32, padR = 12;
      const px = (t) => g.x + padL + (t / state.tMax) * (g.w - padL - padR);
      const py = (val) => g.y + padT + (1 - (val - minY) / (maxY - minY)) * (g.h - padT - padB);

      // Zero axis
      const y0 = Math.max(g.y + padT, Math.min(g.y + g.h - padB, py(0)));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.beginPath();
      ctx.moveTo(g.x + padL, y0);
      ctx.lineTo(g.x + g.w - padR, y0);
      ctx.stroke();

      // Area under v(t) for Car A
      if (fillArea && state.showArea && state.t > 0.05) {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
        ctx.beginPath();
        ctx.moveTo(px(0), y0);
        for (let i = 0; i <= 40; i++) {
          const ti = (i / 40) * state.t;
          ctx.lineTo(px(ti), Math.max(g.y + padT, Math.min(g.y + g.h - padB, py(fnA(ti)))));
        }
        ctx.lineTo(px(state.t), y0);
        ctx.closePath();
        ctx.fill();
        const dsArea = posA(state.t) - state.s0A;
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`Δs = ${dsArea.toFixed(1)} m`, (px(0) + px(state.t)) * 0.5, Math.max(g.y + padT + 14, y0 - 8));
      }

      const plot = (fn, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const ti = (i / 60) * state.tMax;
          const yy = Math.max(g.y + padT, Math.min(g.y + g.h - padB, py(fn(ti))));
          if (i === 0) ctx.moveTo(px(ti), yy); else ctx.lineTo(px(ti), yy);
        }
        ctx.stroke();
      };
      plot(fnA, '#38bdf8');
      plot(fnB, '#f59e0b');

      // Time cursor
      const tx = px(state.t);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(tx, g.y + padT);
      ctx.lineTo(tx, g.y + g.h - padB);
      ctx.stroke();
      ctx.setLineDash([]);

      // Y ticks
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(maxY), g.x + padL - 4, g.y + padT + 4);
      ctx.fillText(Math.round(minY), g.x + padL - 4, g.y + g.h - padB + 3);
      ctx.textAlign = 'center';
      ctx.fillText(`t = ${state.t.toFixed(1)}s`, tx, g.y + g.h - 6);
      ctx.restore();
    }

    function drawFreefall() {
      const tVac = Math.sqrt((2 * state.h0) / state.g);
      const t = Math.min(state.t, Math.max(tVac * 2.2, 6));
      const yTop = 75, yBot = H - 65, span = yBot - yTop;
      const hToY = (h) => yBot - (Math.max(0, h) / state.h0) * span;

      // Vacuum tube (left) & Air tube (right)
      const tubes = [
        { cx: W * 0.30, label: 'Tubo no Vácuo (sem ar)', drag: false },
        { cx: W * 0.70, label: state.airDrag ? 'Tubo com Ar (arrasto)' : 'Tubo no Vácuo (comparação)', drag: state.airDrag },
      ];

      let hBallAir = state.h0, vBallAir = 0, hFeatherAir = state.h0, vFeatherAir = 0;
      const hVac = Math.max(0, state.h0 - 0.5 * state.g * t * t);
      const vVac = hVac > 0 ? state.g * t : state.g * tVac;

      // Integrate air tube smoothly
      const steps = 120;
      const dtStep = t / steps;
      const kBall = 0.008;
      const kFeather = 0.35;
      for (let i = 0; i < steps; i++) {
        if (hBallAir > 0) {
          const a = state.g - (state.airDrag ? kBall * vBallAir * vBallAir : 0);
          vBallAir += a * dtStep;
          hBallAir = Math.max(0, hBallAir - vBallAir * dtStep);
        }
        if (hFeatherAir > 0) {
          const a = state.g - (state.airDrag ? kFeather * vFeatherAir * vFeatherAir : 0);
          vFeatherAir += a * dtStep;
          hFeatherAir = Math.max(0, hFeatherAir - vFeatherAir * dtStep);
        }
      }

      tubes.forEach((tb, idx) => {
        ctx.save();
        ctx.fillStyle = idx === 0 ? 'rgba(15, 23, 42, 0.75)' : 'rgba(30, 58, 138, 0.25)';
        ctx.strokeStyle = idx === 0 ? 'rgba(148, 163, 184, 0.45)' : 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(tb.cx - 115, yTop - 16, 230, span + 32, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tb.label, tb.cx, yTop - 28);
        if (idx === 0) {
          ctx.fillStyle = '#34d399';
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.fillText(`t_queda = √(2h₀/g) = ${tVac.toFixed(2)} s`, tb.cx, yBot + 28);
        }

        // Height ruler
        ctx.fillStyle = '#64748b';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        for (let k = 0; k <= 4; k++) {
          const hk = (state.h0 * k) / 4;
          const yk = hToY(hk);
          ctx.fillText(`${Math.round(hk)}m`, tb.cx - 122, yk + 3);
        }

        const hb = idx === 0 ? hVac : hBallAir;
        const hf = idx === 0 ? hVac : hFeatherAir;
        const vb = idx === 0 ? vVac : vBallAir;
        const vf = idx === 0 ? vVac : vFeatherAir;

        // Iron sphere
        const yb = hToY(hb);
        const grad = ctx.createRadialGradient(tb.cx - 48, yb - 4, 2, tb.cx - 44, yb, 14);
        grad.addColorStop(0, '#e2e8f0');
        grad.addColorStop(1, '#475569');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(tb.cx - 44, yb, 14, 0, Math.PI * 2);
        ctx.fill();

        // Feather
        const yf = hToY(hf);
        ctx.save();
        ctx.translate(tb.cx + 44, yf);
        ctx.rotate(tb.drag && hf > 0 ? Math.sin(t * 5) * 0.25 : 0);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 6, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-16, 6);
        ctx.lineTo(16, -6);
        ctx.stroke();
        ctx.restore();

        if (state.showVectors) {
          if (hb > 0) drawArrow(ctx, tb.cx - 44, yb + 14, tb.cx - 44, yb + 14 + Math.min(55, vb * 1.4), '#38bdf8', 2.2);
          if (hf > 0) {
            drawArrow(ctx, tb.cx + 44, yf + 8, tb.cx + 44, yf + 8 + Math.min(55, vf * 1.4), '#38bdf8', 2.2);
            if (tb.drag) drawArrow(ctx, tb.cx + 44, yf - 8, tb.cx + 44, yf - 8 - Math.min(40, vf * 3), '#f43f5e', 2.2);
          }
        }
        ctx.restore();
      });

      setTelemetry(telemetryEl, [
        ['Tempo t', `${t.toFixed(2)} s`],
        ['Queda no vácuo', `${tVac.toFixed(2)} s`],
        ['v (vácuo)', `${vVac.toFixed(1)} m/s`],
        ['v (pena no ar)', `${vFeatherAir.toFixed(1)} m/s`],
        ['h (esfera ar)', `${hBallAir.toFixed(1)} m`],
        ['h (pena ar)', `${hFeatherAir.toFixed(1)} m`],
      ]);
    }

    return {
      update(dt) {
        if (!state.playing) return;
        state.t += dt * state.timeScale;
        if (state.mode === 'chase' && state.t > state.tMax) state.t = 0;
        if (state.mode === 'freefall') {
          const tLimit = Math.max(Math.sqrt((2 * state.h0) / state.g) * 2.4, 7);
          if (state.t > tLimit) state.t = 0;
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        if (state.mode === 'freefall') {
          drawFreefall();
          return;
        }

        // Road background
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
        ctx.beginPath();
        ctx.roundRect(trackX0 - 20, 68, trackX1 - trackX0 + 40, 140, 12);
        ctx.fill();
        ctx.stroke();

        // Lane divider
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.setLineDash([16, 12]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(trackX0 - 10, 138);
        ctx.lineTo(trackX1 + 10, 138);
        ctx.stroke();
        ctx.setLineDash([]);

        // Distance ticks
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        for (let m = 0; m <= trackLen; m += 20) {
          const x = sToX(m);
          ctx.fillText(`${m}m`, x, 224);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          ctx.beginPath();
          ctx.moveTo(x, 208);
          ctx.lineTo(x, 213);
          ctx.stroke();
        }
        ctx.restore();

        // Meeting marker
        const tMeet = solveMeetingTime();
        if (tMeet !== null && tMeet <= state.tMax) {
          const sMeet = posA(tMeet);
          if (sMeet >= 0 && sMeet <= trackLen) {
            const mx = sToX(sMeet);
            ctx.save();
            ctx.strokeStyle = '#34d399';
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(mx, 72);
            ctx.lineTo(mx, 206);
            ctx.stroke();
            ctx.fillStyle = '#34d399';
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`Encontro: ${tMeet.toFixed(1)}s`, mx, 58);
            ctx.restore();
          }
        }

        // Braking stop point marker for Car A when decelerating
        if (state.v0A > 0 && state.aA < -0.05) {
          const sStop = state.s0A + (state.v0A * state.v0A) / (2 * Math.abs(state.aA));
          if (sStop >= 0 && sStop <= trackLen) {
            const sx = sToX(sStop);
            ctx.save();
            ctx.strokeStyle = '#f43f5e';
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(sx, 74); ctx.lineTo(sx, 136); ctx.stroke();
            ctx.fillStyle = '#f43f5e';
            ctx.font = 'bold 10px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`Parada A: ${sStop.toFixed(0)}m`, sx, 84);
            ctx.restore();
          }
        }

        const sA = posA(state.t), vA = velA(state.t);
        const sB = posB(state.t), vB = velB(state.t);

        // Stroboscope position markers every 1 second
        if (state.showStrobe) {
          for (let ts = 0; ts <= Math.floor(state.t); ts++) {
            const pA = posA(ts), pB = posB(ts);
            if (pA >= 0 && pA <= trackLen) {
              ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
              ctx.beginPath(); ctx.arc(sToX(pA), 105, 3.5, 0, Math.PI * 2); ctx.fill();
            }
            if (pB >= 0 && pB <= trackLen) {
              ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
              ctx.beginPath(); ctx.arc(sToX(pB), 165, 3.5, 0, Math.PI * 2); ctx.fill();
            }
          }
        }

        drawCar(Math.max(trackX0 - 10, Math.min(trackX1 + 10, sToX(sA))), 105, '#38bdf8', 'A', vA, state.aA);
        drawCar(Math.max(trackX0 - 10, Math.min(trackX1 + 10, sToX(sB))), 165, '#f59e0b', 'B', vB, state.aB);

        if (state.t < 0.05) {
          drawHandle(ctx, sToX(state.s0A), 105, state.dragging === 'carA', '#38bdf8', 5);
          drawHandle(ctx, sToX(state.s0B), 165, state.dragging === 'carB', '#f59e0b', 5);
        }

        drawGraph(graphs[0], posA, posB, -20, 220, false);
        drawGraph(graphs[1], velA, velB, -15, 45, true);
        drawGraph(graphs[2], () => state.aA, () => state.aB, -6, 8, false);

        setTelemetry(telemetryEl, [
          ['Tempo t', `${state.t.toFixed(2)} s`],
          ['Carro A', `s=${sA.toFixed(1)}m | v=${vA.toFixed(1)}m/s`],
          ['Carro B', `s=${sB.toFixed(1)}m | v=${vB.toFixed(1)}m/s`],
          ['Distância |Δs|', `${Math.abs(sA - sB).toFixed(1)} m`],
          ['Encontro', tMeet !== null ? `t=${tMeet.toFixed(2)}s (s=${posA(tMeet).toFixed(1)}m)` : 'Não ocorre'],
        ]);
      },
      destroy() {
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      },
    };
  },
};
