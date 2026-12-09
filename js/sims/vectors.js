import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid, drawHandle } from '../ui.js';
import { createCamera3D, drawSphere3D } from '../engine3d.js';

export const vectorsSim = {
  id: 'vectors',
  year: 1,
  yearLabel: '1º Ano • Cinemática Vetorial',
  cap: 'Caps. 7 e 8 — Vetores 2D/3D e Composição de Movimentos',
  title: 'Vetores 2D/3D e Barco no Rio',
  desc: 'Arraste as pontas dos vetores para somar/subtrair com regra do paralelogramo ou polígono, gire vetores em 3D ou pilote o barco atravessando a correnteza.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const W = canvas.width;
    const H = canvas.height;

    const state = {
      mode: '2d', // '2d' | 'river' | '3d'
      op: 'add', // 'add' | 'sub'
      rule: 'parallelogram', // 'parallelogram' | 'polygon'
      showComponents: true,
      showPolar: false,
      ax: 140, ay: -70,
      bx: 70, by: -130,
      // 3D
      a3: { x: 120, y: -60, z: 50 },
      b3: { x: -40, y: -90, z: 110 },
      showCross: true,
      // River
      vBoat: 6,
      vRiver: 3.5,
      boatAngle: 90, // degrees (90 = straight across)
      boatX: 0, boatY: 0,
      trail: [],
      playing: true,
      dragging: null,
    };

    const cam = createCamera3D(canvas, {
      rotX: 0.35, rotY: 0.55, autoSpin: 0.18,
      canDrag: () => state.mode === '3d',
    });

    const btnPlay = document.createElement('button');
    btnPlay.className = 'btn btn-primary';
    const syncPlay = () => { btnPlay.textContent = state.playing ? '⏸ Pausar' : '▶ Continuar'; };
    syncPlay();
    btnPlay.onclick = () => { state.playing = !state.playing; syncPlay(); };

    const btnReset = document.createElement('button');
    btnReset.className = 'btn';
    btnReset.textContent = '↺ Reiniciar';
    btnReset.onclick = () => {
      state.boatX = 0; state.boatY = 0; state.trail = [];
      state.ax = 140; state.ay = -70; state.bx = 70; state.by = -130;
    };
    actionsEl.append(btnPlay, btnReset);

    const dynWrap = document.createElement('div');
    addButtonGroup(controlsEl, {
      label: 'Modo',
      value: state.mode,
      columns: 3,
      options: [
        { value: '2d', label: 'Vetores 2D' },
        { value: 'river', label: 'Barco no Rio' },
        { value: '3d', label: 'Vetores 3D' },
      ],
      onChange: (v) => {
        state.mode = v;
        state.boatX = 0; state.boatY = 0; state.trail = [];
        buildControls();
      },
    });
    controlsEl.appendChild(dynWrap);

    function buildControls() {
      dynWrap.innerHTML = '';
      if (state.mode === '2d') {
        addButtonGroup(dynWrap, {
          label: 'Operação',
          value: state.op,
          columns: 2,
          options: [{ value: 'add', label: 'Soma (A + B)' }, { value: 'sub', label: 'Subtração (A − B)' }],
          onChange: (v) => { state.op = v; },
        });
        addButtonGroup(dynWrap, {
          label: 'Método Gráfico',
          value: state.rule,
          columns: 2,
          options: [{ value: 'parallelogram', label: 'Paralelogramo' }, { value: 'polygon', label: 'Polígono' }],
          onChange: (v) => { state.rule = v; },
        });
        addCheckbox(dynWrap, { label: 'Mostrar componentes (x, y)', checked: state.showComponents, onChange: (v) => { state.showComponents = v; } });
        addCheckbox(dynWrap, { label: 'Mostrar Grade Polar (círculos)', checked: state.showPolar, onChange: (v) => { state.showPolar = v; } });
        addFormulaBox(dynWrap, [
          'Lei dos Cossenos: R² = A² + B² + 2·A·B·cos(θ)',
          'R_x = A_x ± B_x   |   R_y = A_y ± B_y',
          'Arraste as pontas A (ciano) e B (âmbar) no plano!',
        ]);
      } else if (state.mode === 'river') {
        addSlider(dynWrap, { label: 'Vel. do Barco (v_b)', min: 2, max: 12, step: 0.5, value: state.vBoat, unit: ' m/s', onChange: (v) => { state.vBoat = v; } });
        addSlider(dynWrap, { label: 'Correnteza (v_c)', min: 0, max: 8, step: 0.5, value: state.vRiver, unit: ' m/s', onChange: (v) => { state.vRiver = v; } });
        addSlider(dynWrap, { label: 'Ângulo da Proa', min: 30, max: 150, step: 1, value: state.boatAngle, unit: '°', onChange: (v) => { state.boatAngle = v; } });
        addButtonGroup(dynWrap, {
          label: 'Atalhos de Navegação',
          value: '',
          columns: 2,
          options: [
            { value: 'fast', label: '⚡ +Rápido (90°)' },
            { value: 'straight', label: '🎯 Sem Deriva' },
          ],
          onChange: (p) => {
            if (p === 'fast') state.boatAngle = 90;
            else if (state.vBoat > state.vRiver) {
              state.boatAngle = Math.round((Math.acos(-state.vRiver / state.vBoat) * 180) / Math.PI);
            }
            state.boatX = 0; state.boatY = 0; state.trail = [];
            buildControls();
          },
        });
        addFormulaBox(dynWrap, [
          'v_res = v_barco + v_correnteza (Composição de Galileu)',
          'Travessia mais rápida: proa a 90° (t = L / v_b)',
          'Sem deriva (reto): v_b·cos(θ) + v_c = 0',
        ]);
      } else {
        addSlider(dynWrap, { label: 'Componente A_z', min: -120, max: 120, step: 10, value: state.a3.z, onChange: (v) => { state.a3.z = v; } });
        addSlider(dynWrap, { label: 'Componente B_z', min: -120, max: 120, step: 10, value: state.b3.z, onChange: (v) => { state.b3.z = v; } });
        addCheckbox(dynWrap, { label: 'Mostrar Produto Vetorial (A × B)', checked: state.showCross, onChange: (v) => { state.showCross = v; } });
        addFormulaBox(dynWrap, [
          'R = (A_x+B_x, A_y+B_y, A_z+B_z)',
          '|A × B| = |A|·|B|·sen(θ) (perpendicular ao plano de A e B)',
          'Arraste na tela para girar os eixos X, Y, Z em 3D!',
        ]);
      }
    }
    buildControls();

    const ox = W * 0.44, oy = H * 0.62;
    const scale2D = 20; // 20 px = 1 u

    const getPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    };

    const onDown = (e) => {
      const p = getPointer(e);
      if (state.mode === '2d') {
        if (Math.hypot(p.x - (ox + state.ax), p.y - (oy + state.ay)) < 22) state.dragging = 'A';
        else if (Math.hypot(p.x - (ox + state.bx), p.y - (oy + state.by)) < 22) state.dragging = 'B';
      } else if (state.mode === 'river') {
        const startX = W * 0.35, startY = H - 83;
        const bx = startX + state.boatX, by = startY - state.boatY;
        const rad = (state.boatAngle * Math.PI) / 180;
        const tipX = bx + state.vBoat * Math.cos(rad) * 11;
        const tipY = by - state.vBoat * Math.sin(rad) * 11;
        if (Math.hypot(p.x - tipX, p.y - tipY) < 28) state.dragging = 'boat';
      }
    };
    const onMove = (e) => {
      if (!state.dragging) return;
      const p = getPointer(e);
      if (state.dragging === 'boat') {
        const startX = W * 0.35, startY = H - 83;
        const bx = startX + state.boatX, by = startY - state.boatY;
        const deg = Math.round((Math.atan2(by - p.y, p.x - bx) * 180) / Math.PI);
        state.boatAngle = Math.max(30, Math.min(150, deg));
        return;
      }
      const dx = Math.round((p.x - ox) / 10) * 10;
      const dy = Math.round((p.y - oy) / 10) * 10;
      if (state.dragging === 'A') { state.ax = dx; state.ay = dy; }
      else if (state.dragging === 'B') { state.bx = dx; state.by = dy; }
    };
    const onUp = () => { state.dragging = null; };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let waveT = 0;

    return {
      update(dt) {
        waveT += dt;
        if (state.mode === '3d') {
          cam.update(dt, state.playing);
        } else if (state.mode === 'river' && state.playing) {
          const rad = (state.boatAngle * Math.PI) / 180;
          const vx = state.vBoat * Math.cos(rad) + state.vRiver;
          const vy = state.vBoat * Math.sin(rad); // upward across river
          state.boatX += vx * dt * 18;
          state.boatY += vy * dt * 18;
          state.trail.push({ x: state.boatX, y: state.boatY });
          if (state.trail.length > 260) state.trail.shift();
          const riverH = H - 150;
          if (state.boatY >= riverH || Math.abs(state.boatX) > W * 0.55) {
            state.boatX = 0; state.boatY = 0; state.trail = [];
          }
        }
      },
      draw() {
        ctx.clearRect(0, 0, W, H);
        drawGrid(ctx, W, H, 40);

        if (state.mode === '2d') {
          // Axes
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(40, oy); ctx.lineTo(W - 40, oy);
          ctx.moveTo(ox, 30); ctx.lineTo(ox, H - 30);
          ctx.stroke();

          if (state.showPolar) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
            ctx.lineWidth = 1;
            for (let r = 40; r <= 240; r += 40) {
              ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.stroke();
            }
          }

          const sign = state.op === 'add' ? 1 : -1;
          const bEffX = state.bx * sign;
          const bEffY = state.by * sign;
          const rx = state.ax + bEffX;
          const ry = state.ay + bEffY;

          // Parallelogram / Polygon dashed guides
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
          ctx.lineWidth = 1.4;
          if (state.rule === 'parallelogram') {
            ctx.beginPath();
            ctx.moveTo(ox + state.ax, oy + state.ay); ctx.lineTo(ox + rx, oy + ry);
            ctx.moveTo(ox + bEffX, oy + bEffY); ctx.lineTo(ox + rx, oy + ry);
            ctx.stroke();
          }
          if (state.showComponents) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.beginPath();
            ctx.moveTo(ox + state.ax, oy + state.ay); ctx.lineTo(ox + state.ax, oy);
            ctx.moveTo(ox + state.ax, oy + state.ay); ctx.lineTo(ox, oy + state.ay);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
            ctx.beginPath();
            ctx.moveTo(ox + rx, oy + ry); ctx.lineTo(ox + rx, oy);
            ctx.moveTo(ox + rx, oy + ry); ctx.lineTo(ox, oy + ry);
            ctx.stroke();
          }
          ctx.restore();

          drawArrow(ctx, ox, oy, ox + state.ax, oy + state.ay, '#38bdf8', 3.2);
          if (state.rule === 'polygon') {
            drawArrow(ctx, ox + state.ax, oy + state.ay, ox + rx, oy + ry, '#f59e0b', 3.2);
          } else {
            drawArrow(ctx, ox, oy, ox + state.bx, oy + state.by, '#f59e0b', 3.2);
            if (state.op === 'sub') {
              drawArrow(ctx, ox, oy, ox + bEffX, oy + bEffY, 'rgba(245, 158, 11, 0.45)', 2);
            }
          }
          drawArrow(ctx, ox, oy, ox + rx, oy + ry, '#34d399', 3.6);

          drawHandle(ctx, ox + state.ax, oy + state.ay, state.dragging === 'A', '#38bdf8', 7);
          drawHandle(ctx, ox + state.bx, oy + state.by, state.dragging === 'B', '#f59e0b', 7);

          // Angle arc between A and B
          const angA = Math.atan2(state.ay, state.ax);
          const angB = Math.atan2(state.by, state.bx);
          let diff = angB - angA;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ctx.save();
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(ox, oy, 34, angA, angA + diff, diff < 0);
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${Math.abs((diff * 180) / Math.PI).toFixed(0)}°`, ox + Math.cos(angA + diff / 2) * 48, oy + Math.sin(angA + diff / 2) * 48);
          ctx.restore();

          ctx.font = 'bold 13px JetBrains Mono, monospace';
          ctx.fillStyle = '#38bdf8'; ctx.fillText('A', ox + state.ax + 12, oy + state.ay - 10);
          ctx.fillStyle = '#f59e0b'; ctx.fillText('B', ox + state.bx + 12, oy + state.by - 10);
          ctx.fillStyle = '#34d399'; ctx.fillText(state.op === 'add' ? 'R = A+B' : 'R = A−B', ox + rx + 12, oy + ry - 10);

          const magA = Math.hypot(state.ax, state.ay) / scale2D;
          const magB = Math.hypot(state.bx, state.by) / scale2D;
          const magR = Math.hypot(rx, ry) / scale2D;
          const angR = (Math.atan2(-ry, rx) * 180) / Math.PI;
          const dot = (state.ax * state.bx + state.ay * state.by) / (scale2D * scale2D);
          setTelemetry(telemetryEl, [
            ['|A|', `${magA.toFixed(2)} u`],
            ['|B|', `${magB.toFixed(2)} u`],
            ['|R|', `${magR.toFixed(2)} u`],
            ['Ângulo R', `${angR.toFixed(1)}°`],
            ['Componentes R', `(${(rx / scale2D).toFixed(1)}, ${(-ry / scale2D).toFixed(1)})`],
            ['Escalar A·B', `${dot.toFixed(2)}`],
          ]);
        } else if (state.mode === 'river') {
          const topBank = 75, botBank = H - 75;
          // Banks
          ctx.fillStyle = 'rgba(22, 101, 52, 0.45)';
          ctx.fillRect(0, 0, W, topBank);
          ctx.fillRect(0, botBank, W, H - botBank);
          // River water
          ctx.fillStyle = 'rgba(14, 116, 144, 0.25)';
          ctx.fillRect(0, topBank, W, botBank - topBank);

          // Animated current lines
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 1.6;
          for (let row = 0; row < 7; row++) {
            const y = topBank + 30 + row * ((botBank - topBank - 60) / 6);
            const offset = ((waveT * state.vRiver * 35) + row * 70) % W;
            for (let x = -120; x < W + 120; x += 140) {
              const sx = (x + offset) % (W + 120) - 60;
              drawArrow(ctx, sx, y, sx + 22 + state.vRiver * 4, y, 'rgba(56, 189, 248, 0.35)', 1.5);
            }
          }

          const startX = W * 0.35, startY = botBank - 8;
          const bx = startX + state.boatX;
          const by = startY - state.boatY;

          // Trail
          if (state.trail.length > 1) {
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 2.2;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            state.trail.forEach((pt, i) => {
              if (i === 0) ctx.moveTo(startX + pt.x, startY - pt.y);
              else ctx.lineTo(startX + pt.x, startY - pt.y);
            });
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Boat hull
          const rad = (state.boatAngle * Math.PI) / 180;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(-rad + Math.PI / 2);
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(0, -20);
          ctx.quadraticCurveTo(12, -2, 10, 16);
          ctx.lineTo(-10, 16);
          ctx.quadraticCurveTo(-12, -2, 0, -20);
          ctx.fill();
          ctx.restore();

          // Velocity vectors
          const vbx = state.vBoat * Math.cos(rad);
          const vby = state.vBoat * Math.sin(rad);
          const vrx = vbx + state.vRiver;
          const vry = vby;
          drawArrow(ctx, bx, by, bx + vbx * 11, by - vby * 11, '#f59e0b', 2.8);
          drawHandle(ctx, bx + vbx * 11, by - vby * 11, state.dragging === 'boat', '#f59e0b', 5.5);
          drawArrow(ctx, bx, by, bx + state.vRiver * 11, by, '#38bdf8', 2.8);
          drawArrow(ctx, bx, by, bx + vrx * 11, by - vry * 11, '#34d399', 3.4);

          const riverWidthM = 120;
          const tCross = vby > 0.05 ? riverWidthM / vby : Infinity;
          const drift = isFinite(tCross) ? vrx * tCross : 0;

          // Predicted landing target on opposite bank
          if (vby > 0.1) {
            const landX = startX + (vrx / vby) * (botBank - topBank - 8);
            if (landX > 20 && landX < W - 20) {
              ctx.fillStyle = '#34d399';
              ctx.beginPath(); ctx.arc(landX, topBank, 6, 0, Math.PI * 2); ctx.fill();
              ctx.font = 'bold 10px JetBrains Mono, monospace'; ctx.textAlign = 'center';
              ctx.fillText('Chegada prevista', landX, topBank - 12);
            }
          }
          setTelemetry(telemetryEl, [
            ['Largura do Rio', `${riverWidthM} m`],
            ['|v_res|', `${Math.hypot(vrx, vry).toFixed(2)} m/s`],
            ['Tempo travessia', isFinite(tCross) ? `${tCross.toFixed(1)} s` : '∞'],
            ['Deriva lateral', `${drift.toFixed(1)} m`],
            ['Ângulo real', `${(Math.atan2(vry, vrx) * 180 / Math.PI).toFixed(1)}°`],
          ]);
        } else {
          // 3D Vectors mode
          const cx = W * 0.5, cy = H * 0.54;
          const p0 = cam.project(0, 0, 0, cx, cy, 1);
          const axes = [
            { x: 160, y: 0, z: 0, lbl: '+X', col: 'rgba(248, 113, 113, 0.55)' },
            { x: 0, y: -160, z: 0, lbl: '+Y', col: 'rgba(74, 222, 128, 0.55)' },
            { x: 0, y: 0, z: 160, lbl: '+Z', col: 'rgba(96, 165, 250, 0.55)' },
          ];
          axes.forEach((ax) => {
            const p = cam.project(ax.x, ax.y, ax.z, cx, cy, 1);
            drawArrow(ctx, p0.sx, p0.sy, p.sx, p.sy, ax.col, 1.6);
            ctx.fillStyle = ax.col;
            ctx.font = 'bold 12px JetBrains Mono, monospace';
            ctx.fillText(ax.lbl, p.sx + 6, p.sy);
          });

          const A = state.a3, B = state.b3;
          const R = { x: A.x + B.x, y: A.y + B.y, z: A.z + B.z };
          const pA = cam.project(A.x, A.y, A.z, cx, cy, 1);
          const pB = cam.project(B.x, B.y, B.z, cx, cy, 1);
          const pR = cam.project(R.x, R.y, R.z, cx, cy, 1);

          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.beginPath();
          ctx.moveTo(pA.sx, pA.sy); ctx.lineTo(pR.sx, pR.sy);
          ctx.moveTo(pB.sx, pB.sy); ctx.lineTo(pR.sx, pR.sy);
          ctx.stroke();
          ctx.restore();

          drawArrow(ctx, p0.sx, p0.sy, pA.sx, pA.sy, '#38bdf8', 3.2);
          drawArrow(ctx, p0.sx, p0.sy, pB.sx, pB.sy, '#f59e0b', 3.2);
          drawArrow(ctx, p0.sx, p0.sy, pR.sx, pR.sy, '#34d399', 3.8);

          // Cross product A x B (scaled to fit)
          const cx3 = (A.y * B.z - A.z * B.y) / 120;
          const cy3 = (A.z * B.x - A.x * B.z) / 120;
          const cz3 = (A.x * B.y - A.y * B.x) / 120;
          if (state.showCross) {
            const pC = cam.project(cx3, cy3, cz3, cx, cy, 1);
            drawArrow(ctx, p0.sx, p0.sy, pC.sx, pC.sy, '#c084fc', 3.4);
            ctx.fillStyle = '#c084fc';
            ctx.font = 'bold 12px JetBrains Mono, monospace';
            ctx.fillText('A×B', pC.sx + 8, pC.sy - 6);
          }

          drawSphere3D(ctx, p0.sx, p0.sy, 5, '#fff', '#cbd5e1', '#475569');

          ctx.font = 'bold 12px JetBrains Mono, monospace';
          ctx.fillStyle = '#38bdf8'; ctx.fillText('A', pA.sx + 8, pA.sy - 6);
          ctx.fillStyle = '#f59e0b'; ctx.fillText('B', pB.sx + 8, pB.sy - 6);
          ctx.fillStyle = '#34d399'; ctx.fillText('R = A+B', pR.sx + 8, pR.sy - 6);

          const magA3 = Math.hypot(A.x, A.y, A.z) / 20;
          const magB3 = Math.hypot(B.x, B.y, B.z) / 20;
          const cosTh = Math.max(-1, Math.min(1, ((A.x * B.x + A.y * B.y + A.z * B.z) / 400) / Math.max(0.01, magA3 * magB3)));
          const degTh = (Math.acos(cosTh) * 180) / Math.PI;
          setTelemetry(telemetryEl, [
            ['|A| / |B|', `${magA3.toFixed(2)} / ${magB3.toFixed(2)} u`],
            ['|R = A+B|', `${(Math.hypot(R.x, R.y, R.z) / 20).toFixed(2)} u`],
            ['Ângulo θ (A,B)', `${degTh.toFixed(1)}°`],
            ['|A × B|', `${(magA3 * magB3 * Math.sin(degTh * Math.PI / 180)).toFixed(2)} u²`],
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
