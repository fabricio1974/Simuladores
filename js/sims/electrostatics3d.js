import { addSlider, addButtonGroup, addCheckbox, addFormulaBox, setTelemetry, drawArrow, drawGrid } from '../ui.js';
import { createCamera3D, drawSphere3D, depthAlpha } from '../engine3d.js';

export const electrostatics3dSim = {
  id: 'electrostatics-3d',
  year: 3,
  yearLabel: '3º Ano • Eletrostática',
  cap: 'Caps. 1 e 4 — Eletrização e Blindagem (Gaiola de Faraday)',
  title: 'Eletrização e Gaiola de Faraday 3D',
  desc: 'Esfregue o bastão na flanela (atrito), aproxime ou toque no eletroscópio (indução/contato + fio terra) ou gire a Gaiola de Faraday 3D sob raios e campos externos!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'electrify', // 'electrify' | 'faraday'
      // Mode A: Electrification
      rodMaterial: 'plastic', // 'plastic' (negative) | 'glass' (positive)
      rodX: 340,
      rodY: 245,
      rodQ: 0, // -10 to +10
      woolQ: 0,
      scopeQ: 0, // net charge on electroscope
      grounded: false,
      draggingRod: false,
      dragOffset: { x: 0, y: 0 },
      lastRodPos: { x: 340, y: 245 },
      sparks: [],
      eTransfers: [],
      // Mode B: Faraday 3D
      cageMaterial: 'metal', // 'metal' | 'plastic'
      extField: 6, // 0 to 10
      lightningTimer: 0,
      showFieldArrows: true,
      autoSpin: true,
      cageCharges: [],
      t: 0,
    };

    // Pre-generate 3D surface charges on Faraday sphere (radius 135)
    for (let i = 0; i < 42; i++) {
      const phi = Math.acos(1 - 2 * ((i + 0.5) / 42));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      state.cageCharges.push({
        baseX: Math.sin(phi) * Math.cos(theta),
        baseY: Math.cos(phi),
        baseZ: Math.sin(phi) * Math.sin(theta),
        sign: i % 2 === 0 ? 1 : -1,
      });
    }

    const cam = createCamera3D(canvas, {
      rotX: 0.25,
      rotY: 0.35,
      autoSpin: 0.22,
      focal: 660,
      canDrag: () => state.mode === 'faraday',
    });

    // Geometry constants for Mode A
    const woolBox = { x: 55, y: 150, w: 135, h: 190 };
    const scopeTop = { x: 620, y: 185, r: 28 };
    const groundBtnPos = { x: 745, y: 240, r: 30 };

    // Actions
    const dischargeBtn = document.createElement('button');
    dischargeBtn.className = 'btn';
    dischargeBtn.textContent = 'Neutralizar Tudo';
    dischargeBtn.onclick = () => {
      state.rodQ = 0;
      state.woolQ = 0;
      state.scopeQ = 0;
      state.grounded = false;
    };

    const boltBtn = document.createElement('button');
    boltBtn.className = 'btn primary';
    boltBtn.textContent = '⚡ Disparar Raio na Gaiola';
    boltBtn.onclick = () => {
      if (state.mode !== 'faraday') {
        state.mode = 'faraday';
        modeGrp.setActive('faraday');
      }
      state.lightningTimer = 0.85;
    };

    actionsEl.append(boltBtn, dischargeBtn);

    // Controls
    const modeGrp = addButtonGroup(controlsEl, {
      label: 'Experimento Interativo',
      columns: 2,
      value: state.mode,
      options: [
        { value: 'electrify', label: 'Atrito / Indução' },
        { value: 'faraday', label: 'Gaiola 3D' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addButtonGroup(controlsEl, {
      label: 'Bastão (Modo Atrito/Indução)',
      columns: 2,
      value: state.rodMaterial,
      options: [
        { value: 'plastic', label: 'Plástico (ganha e⁻)' },
        { value: 'glass', label: 'Vidro (perde e⁻)' },
      ],
      onChange: (v) => {
        state.rodMaterial = v;
        state.rodQ = 0;
        state.woolQ = 0;
      },
    });

    addButtonGroup(controlsEl, {
      label: 'Material da Gaiola (Modo 3D)',
      columns: 2,
      value: state.cageMaterial,
      options: [
        { value: 'metal', label: 'Metal (Condutor)' },
        { value: 'plastic', label: 'Plástico (Isolante)' },
      ],
      onChange: (v) => { state.cageMaterial = v; },
    });

    addSlider(controlsEl, {
      label: 'Campo Externo na Gaiola (E_ext)',
      min: 0, max: 10, step: 0.5, value: state.extField, unit: ' kV/m',
      onChange: (v) => { state.extField = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar vetores de Campo E',
      checked: state.showFieldArrows,
      onChange: (v) => { state.showFieldArrows = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Auto-rotação 3D',
      checked: state.autoSpin,
      onChange: (v) => { state.autoSpin = v; },
    });

    addFormulaBox(controlsEl, [
      'Q = n · e   (e = 1,6×10⁻¹⁹ C)',
      'Indução: aproxime bastão → clique Fio Terra → desconecte Fio Terra → afaste bastão!',
      'Gaiola metálica em equilíbrio: E_interno = 0'
    ]);

    function spawnTransfer(x1, y1, x2, y2) {
      state.eTransfers.push({ x1, y1, x2, y2, p: 0 });
    }

    // Pointer listeners for Mode A
    const onDown = (e) => {
      if (state.mode !== 'electrify') return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      // Click Ground switch
      if (Math.hypot(mx - groundBtnPos.x, my - groundBtnPos.y) < groundBtnPos.r + 8) {
        state.grounded = !state.grounded;
        return;
      }

      // Drag Rod
      if (Math.abs(mx - state.rodX) < 88 && Math.abs(my - state.rodY) < 28) {
        state.draggingRod = true;
        state.dragOffset = { x: state.rodX - mx, y: state.rodY - my };
        state.lastRodPos = { x: state.rodX, y: state.rodY };
      }
    };

    const onMove = (e) => {
      if (!state.draggingRod || state.mode !== 'electrify') return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);
      const newX = Math.max(95, Math.min(canvas.width - 95, mx + state.dragOffset.x));
      const newY = Math.max(55, Math.min(canvas.height - 55, my + state.dragOffset.y));
      const moveDist = Math.hypot(newX - state.lastRodPos.x, newY - state.lastRodPos.y);
      state.rodX = newX;
      state.rodY = newY;
      state.lastRodPos = { x: newX, y: newY };

      // 1. Friction against Wool Flannel (left)
      const rodLeft = state.rodX - 75;
      const overlappingWool =
        rodLeft < woolBox.x + woolBox.w &&
        state.rodX + 75 > woolBox.x &&
        state.rodY > woolBox.y - 10 &&
        state.rodY < woolBox.y + woolBox.h + 10;

      if (overlappingWool && moveDist > 2) {
        const sign = state.rodMaterial === 'plastic' ? -1 : +1;
        const delta = sign * moveDist * 0.035;
        const prev = state.rodQ;
        state.rodQ = Math.max(-10, Math.min(10, state.rodQ + delta));
        state.woolQ = -state.rodQ;
        if (Math.floor(Math.abs(state.rodQ)) !== Math.floor(Math.abs(prev))) {
          if (sign < 0) spawnTransfer(woolBox.x + woolBox.w - 20, state.rodY, state.rodX, state.rodY);
          else spawnTransfer(state.rodX, state.rodY, woolBox.x + woolBox.w - 20, state.rodY);
        }
      }

      // 2. Contact with Electroscope Sphere (right)
      const rodTipX = state.rodX + 78;
      const distScope = Math.hypot(rodTipX - scopeTop.x, state.rodY - scopeTop.y);
      if (distScope < scopeTop.r + 14 && Math.abs(state.rodQ - state.scopeQ) > 0.6) {
        const avg = (state.rodQ + state.scopeQ) * 0.5;
        state.rodQ = avg;
        state.scopeQ = avg;
        state.sparks.push({ x: scopeTop.x - scopeTop.r, y: scopeTop.y, life: 1.0 });
      }
    };

    const onUp = () => { state.draggingRod = false; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    function computeInduction() {
      const rodTipX = state.rodX + 78;
      const dist = Math.hypot(rodTipX - scopeTop.x, state.rodY - scopeTop.y);
      const proximity = Math.max(0, 1 - dist / 240);
      const inducedPolarization = state.rodQ * proximity * 0.85;
      return { proximity, inducedPolarization };
    }

    function update(dt) {
      state.t += dt;
      if (state.mode === 'faraday') {
        cam.update(dt, state.autoSpin);
        if (state.lightningTimer > 0) state.lightningTimer = Math.max(0, state.lightningTimer - dt);

        const shieldEff = state.cageMaterial === 'metal' ? 100 : 0;
        const eInt = state.cageMaterial === 'metal' ? 0 : state.extField + (state.lightningTimer > 0 ? 25 : 0);
        setTelemetry(telemetryEl, [
          ['Material', state.cageMaterial === 'metal' ? 'Condutor Metálico' : 'Plástico Isolante'],
          ['E externo', `${state.extField.toFixed(1)} kV/m`],
          ['E interno', `${eInt.toFixed(1)} kV/m`],
          ['Blindagem', `${shieldEff}%`],
          ['Status', eInt === 0 ? '🛡️ Seguro (E_int = 0)' : '⚠️ Campo atravessa!'],
        ]);
      } else {
        const { inducedPolarization } = computeInduction();
        // If grounded, Earth supplies/drains electrons so net leaf charge becomes 0 (leaving opposite net charge on sphere!)
        if (state.grounded) {
          const targetScopeQ = -inducedPolarization;
          const diff = targetScopeQ - state.scopeQ;
          if (Math.abs(diff) > 0.05) {
            state.scopeQ += diff * Math.min(1, dt * 8);
            if (Math.random() < dt * 10) {
              // Electrons flow between Earth and sphere along the ground wire
              if (diff < 0) spawnTransfer(groundBtnPos.x, groundBtnPos.y - 20, scopeTop.x + scopeTop.r, scopeTop.y);
              else spawnTransfer(scopeTop.x + scopeTop.r, scopeTop.y, groundBtnPos.x, groundBtnPos.y - 20);
            }
          }
        }

        for (let i = state.eTransfers.length - 1; i >= 0; i--) {
          state.eTransfers[i].p += dt * 3.2;
          if (state.eTransfers[i].p >= 1) state.eTransfers.splice(i, 1);
        }
        for (let i = state.sparks.length - 1; i >= 0; i--) {
          state.sparks[i].life -= dt * 3.5;
          if (state.sparks[i].life <= 0) state.sparks.splice(i, 1);
        }

        const leafCharge = state.scopeQ + inducedPolarization;
        const leafAngle = Math.min(58, Math.abs(leafCharge) * 7.5);
        setTelemetry(telemetryEl, [
          ['Bastão', `${state.rodQ >= 0 ? '+' : ''}${state.rodQ.toFixed(1)} μC`],
          ['Flanela', `${state.woolQ >= 0 ? '+' : ''}${state.woolQ.toFixed(1)} μC`],
          ['Eletroscópio', `${state.scopeQ >= 0 ? '+' : ''}${state.scopeQ.toFixed(1)} μC`],
          ['Abertura folhas', `${leafAngle.toFixed(0)}°`],
          ['Fio Terra', state.grounded ? 'Conectado (Aterrado)' : 'Desconectado'],
        ]);
      }
    }

    function drawChargeBadge(x, y, sign) {
      ctx.fillStyle = sign > 0 ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(x, y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sign > 0 ? '+' : '−', x, y);
    }

    function drawElectrifyMode(w, h) {
      drawGrid(ctx, w, h, 40);

      // 1. Wool Flannel on left
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(woolBox.x, woolBox.y, woolBox.w, woolBox.h, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Flanela de Lã', woolBox.x + woolBox.w / 2, woolBox.y - 12);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText('(esfregue o bastão aqui)', woolBox.x + woolBox.w / 2, woolBox.y + woolBox.h + 20);

      const woolCount = Math.min(8, Math.round(Math.abs(state.woolQ)));
      for (let i = 0; i < woolCount; i++) {
        drawChargeBadge(woolBox.x + 28 + (i % 2) * 76, woolBox.y + 32 + Math.floor(i / 2) * 38, Math.sign(state.woolQ));
      }

      // 2. Gold-Leaf Electroscope on right
      const sx = scopeTop.x, sy = scopeTop.y;
      // Glass jar
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx - 72, sy + 42, 144, 175, 22);
      ctx.fill();
      ctx.stroke();

      // Metal rod & top sphere
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 20);
      ctx.lineTo(sx, sy + 125);
      ctx.stroke();

      drawSphere3D(ctx, sx, sy, scopeTop.r, '#f8fafc', '#94a3b8', '#334155', '');

      // Gold leaves opening proportionally to |scopeQ + inducedPolarization|
      const { inducedPolarization } = computeInduction();
      const leafCharge = state.scopeQ + inducedPolarization;
      const topCharge = state.scopeQ - inducedPolarization;
      const leafRad = (Math.min(58, Math.abs(leafCharge) * 7.5) * Math.PI) / 180;
      const leafLen = 68;

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy + 125);
      ctx.lineTo(sx - Math.sin(leafRad) * leafLen, sy + 125 + Math.cos(leafRad) * leafLen);
      ctx.moveTo(sx, sy + 125);
      ctx.lineTo(sx + Math.sin(leafRad) * leafLen, sy + 125 + Math.cos(leafRad) * leafLen);
      ctx.stroke();

      // Charges on top sphere & leaves
      const topBadges = Math.min(4, Math.round(Math.abs(topCharge)));
      for (let i = 0; i < topBadges; i++) {
        const ang = -Math.PI * 0.75 + (i / Math.max(1, topBadges - 1)) * Math.PI * 0.5;
        drawChargeBadge(sx + Math.cos(ang) * 20, sy + Math.sin(ang) * 20, Math.sign(topCharge));
      }
      if (Math.abs(leafCharge) > 0.6) {
        const sgn = Math.sign(leafCharge);
        drawChargeBadge(sx - Math.sin(leafRad) * 48 - 10, sy + 125 + Math.cos(leafRad) * 48, sgn);
        drawChargeBadge(sx + Math.sin(leafRad) * 48 + 10, sy + 125 + Math.cos(leafRad) * 48, sgn);
      }

      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Eletroscópio de Folhas', sx, sy + 238);

      // 3. Clickable Ground Wire Button
      const gx = groundBtnPos.x, gy = groundBtnPos.y;
      if (state.grounded) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx + scopeTop.r, sy);
        ctx.lineTo(gx, sy);
        ctx.lineTo(gx, gy - 26);
        ctx.stroke();
      }
      ctx.fillStyle = state.grounded ? 'rgba(52, 211, 153, 0.22)' : 'rgba(30, 41, 59, 0.9)';
      ctx.strokeStyle = state.grounded ? '#34d399' : '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, groundBtnPos.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Ground symbol
      ctx.strokeStyle = state.grounded ? '#34d399' : '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 14); ctx.lineTo(gx, gy);
      ctx.moveTo(gx - 14, gy); ctx.lineTo(gx + 14, gy);
      ctx.moveTo(gx - 9, gy + 6); ctx.lineTo(gx + 9, gy + 6);
      ctx.moveTo(gx - 4, gy + 12); ctx.lineTo(gx + 4, gy + 12);
      ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('Fio Terra', gx, gy + 45);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Inter, sans-serif';
      ctx.fillText('(clique)', gx, gy + 59);

      // 4. Draggable Rod
      const rw = 160, rh = 30;
      const rx = state.rodX - rw / 2, ry = state.rodY - rh / 2;
      const isPlastic = state.rodMaterial === 'plastic';
      const rGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
      if (isPlastic) {
        rGrad.addColorStop(0, '#64748b');
        rGrad.addColorStop(0.5, '#334155');
        rGrad.addColorStop(1, '#0f172a');
      } else {
        rGrad.addColorStop(0, 'rgba(224, 242, 254, 0.8)');
        rGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.45)');
        rGrad.addColorStop(1, 'rgba(56, 189, 248, 0.65)');
      }
      ctx.fillStyle = rGrad;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 14);
      ctx.fill();
      ctx.stroke();

      const rodBadges = Math.min(7, Math.round(Math.abs(state.rodQ)));
      for (let i = 0; i < rodBadges; i++) {
        drawChargeBadge(rx + 22 + i * 19, state.rodY, Math.sign(state.rodQ));
      }
      ctx.fillStyle = '#e8eefc';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isPlastic ? 'Bastão de Plástico (arraste)' : 'Bastão de Vidro (arraste)', state.rodX, ry - 10);

      // Animated electron transfers & contact sparks
      for (const tr of state.eTransfers) {
        const x = tr.x1 + (tr.x2 - tr.x1) * tr.p;
        const y = tr.y1 + (tr.y2 - tr.y1) * tr.p - Math.sin(tr.p * Math.PI) * 28;
        drawChargeBadge(x, y, -1);
      }
      for (const sp of state.sparks) {
        ctx.strokeStyle = `rgba(254, 240, 138, ${sp.life})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sp.x - 16, sp.y - 10);
        ctx.lineTo(sp.x - 5, sp.y + 4);
        ctx.lineTo(sp.x + 6, sp.y - 6);
        ctx.lineTo(sp.x + 14, sp.y + 8);
        ctx.stroke();
      }
    }

    function drawFaraday3DMode(w, h) {
      const cx = w / 2, cy = h / 2 + 12;
      const cageR = 148;
      const isMetal = state.cageMaterial === 'metal';

      // Background radial glow
      const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 380);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#050811');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // External Electric Field Arrows (left -> right)
      if (state.showFieldArrows && state.extField > 0.1) {
        const arrowCount = 6;
        for (let i = 0; i < arrowCount; i++) {
          const y = 90 + i * 68;
          // Left side arrows
          drawArrow(ctx, 40, y, 165, y, 'rgba(251, 191, 36, 0.5)', 2.2);
          // Right side arrows
          drawArrow(ctx, w - 165, y, w - 40, y, 'rgba(251, 191, 36, 0.5)', 2.2);
          // Inside cage: ONLY passes through if PLASTIC (insulator)!
          if (!isMetal && Math.abs(y - cy) < cageR - 15) {
            drawArrow(ctx, cx - 80, y, cx + 80, y, 'rgba(248, 113, 113, 0.72)', 2.4);
          }
        }
        // In Metal mode, draw internal dashed opposing induced field E_ind cancelling E_ext!
        if (isMetal) {
          ctx.save();
          ctx.setLineDash([5, 4]);
          drawArrow(ctx, cx + 82, cy - 72, cx - 82, cy - 72, '#34d399', 2.4);
          ctx.setLineDash([]);
          ctx.fillStyle = '#34d399';
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('E_ind (oposto) ⇒ E_ext + E_ind = 0', cx, cy - 86);
          ctx.restore();
        }
      }

      // Draw 3D wireframe latitude/longitude rings split into back (z < 0) and front (z >= 0) with depthAlpha!
      const cageSegs = [];
      for (let lat = -60; lat <= 60; lat += 30) {
        const radLat = (lat * Math.PI) / 180;
        const r = Math.cos(radLat) * cageR;
        const y = Math.sin(radLat) * cageR;
        let prev = null;
        for (let k = 0; k <= 36; k++) {
          const a = (k / 36) * Math.PI * 2;
          const p = cam.project(Math.cos(a) * r, y, Math.sin(a) * r, cx, cy, 1);
          if (prev) cageSegs.push({ p0: prev, p1: p, z: (prev.z + p.z) * 0.5 });
          prev = p;
        }
      }
      for (let lon = 0; lon < 180; lon += 30) {
        const radLon = (lon * Math.PI) / 180;
        let prev = null;
        for (let k = 0; k <= 36; k++) {
          const a = (k / 36) * Math.PI * 2;
          const p = cam.project(Math.cos(a) * Math.cos(radLon) * cageR, Math.sin(a) * cageR, Math.cos(a) * Math.sin(radLon) * cageR, cx, cy, 1);
          if (prev) cageSegs.push({ p0: prev, p1: p, z: (prev.z + p.z) * 0.5 });
          prev = p;
        }
      }
      const drawCageHalf = (front) => {
        ctx.lineWidth = isMetal ? 2.2 : 1.8;
        const rgb = isMetal ? '148, 163, 184' : '56, 189, 248';
        for (const s of cageSegs) {
          if (front ? s.z < 0 : s.z >= 0) continue;
          const a = depthAlpha(s.z, cageR, 0.14, 0.72);
          ctx.strokeStyle = `rgba(${rgb}, ${a.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(s.p0.sx, s.p0.sy);
          ctx.lineTo(s.p1.sx, s.p1.sy);
          ctx.stroke();
        }
      };

      drawCageHalf(false);

      // Central Protected Smartphone / Sensor inside the 3D cage
      const danger = !isMetal && (state.extField > 2 || state.lightningTimer > 0);
      ctx.fillStyle = danger ? 'rgba(239, 68, 68, 0.25)' : 'rgba(16, 185, 129, 0.18)';
      ctx.strokeStyle = danger ? '#f87171' : '#34d399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(cx - 28, cy - 42, 56, 84, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = danger ? '#fca5a5' : '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(danger ? 'ALERTA!' : 'E_int = 0', cx, cy - 4);
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(danger ? 'Danificado' : 'Protegido', cx, cy + 14);

      drawCageHalf(true);

      // 3D Surface Charges on Cage:
      // In Metal, negative electrons drift toward -X (against E_ext) and positive charges accumulate at +X!
      const shift = isMetal ? (state.extField / 10) * 0.72 : 0;
      const projCharges = state.cageCharges.map((c) => {
        let nx = c.baseX + (c.sign < 0 ? -shift : shift);
        let ny = c.baseY;
        let nz = c.baseZ;
        const norm = Math.hypot(nx, ny, nz) || 1;
        nx = (nx / norm) * cageR;
        ny = (ny / norm) * cageR;
        nz = (nz / norm) * cageR;
        return { ...c, p: cam.project(nx, ny, nz, cx, cy, 1) };
      });
      projCharges.sort((a, b) => a.p.z - b.p.z);

      for (const c of projCharges) {
        const r = 7.5 * c.p.scale;
        drawSphere3D(
          ctx, c.p.sx, c.p.sy, r,
          c.sign > 0 ? '#fecaca' : '#bae6fd',
          c.sign > 0 ? '#ef4444' : '#38bdf8',
          c.sign > 0 ? '#7f1d1d' : '#0369a1',
          c.sign > 0 ? '+' : '−'
        );
      }

      // Lightning Bolt striking the cage!
      if (state.lightningTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 85, 0);
        ctx.lineTo(cx - 55, 45);
        ctx.lineTo(cx - 72, 78);
        ctx.lineTo(cx - 22, cy - cageR + 8);
        ctx.stroke();

        if (isMetal) {
          // Currents flow AROUND the outside surface to ground!
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, cageR + 4, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, cageR + 4, Math.PI / 2, (3 * Math.PI) / 2);
          ctx.stroke();
        } else {
          // Strikes straight into the center sensor!
          ctx.strokeStyle = '#f87171';
          ctx.beginPath();
          ctx.moveTo(cx - 22, cy - cageR + 8);
          ctx.lineTo(cx + 8, cy - 60);
          ctx.lineTo(cx, cy);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        isMetal
          ? 'Gaiola de Faraday 3D (Metal) — Cargas redistribuem-se na casca externa • Arraste para girar'
          : 'Esfera Isolante 3D (Plástico) — Sem elétrons livres, o campo elétrico atravessa o interior!',
        cx, 32
      );
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (state.mode === 'electrify') drawElectrifyMode(canvas.width, canvas.height);
      else drawFaraday3DMode(canvas.width, canvas.height);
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
