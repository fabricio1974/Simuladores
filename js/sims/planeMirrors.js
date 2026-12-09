import { addSlider, addButtonGroup, addFormulaBox, setTelemetry, drawGrid, drawHandle, drawArrow } from '../ui.js';

export const planeMirrorsSim = {
  id: 'plane-mirrors',
  year: 2,
  yearLabel: '2º Ano • Óptica Geométrica',
  cap: 'Caps. 10 e 11 — Câmara Escura e Espelhos Planos',
  title: 'Espelhos Planos: Caleidoscópio, Campo Visual e Câmara Escura',
  desc: 'Arraste o Espelho 2 e o objeto assimétrico "F" para contar as N = 360°/α − 1 imagens, teste a Câmara Escura de Orifício ou mova o observador 👁️ no Campo Visual!',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      mode: 'assoc', // 'assoc' | 'pinhole' | 'field'
      // Mode 1: Two Plane Mirrors Association
      alphaDeg: 72,   // 30..180 deg
      objAngle: 32,   // angle inside wedge (deg)
      objR: 135,      // distance from hinge
      // Mode 2: Pinhole Camera (Câmara Escura)
      pObj: 240,      // distance from pinhole (left)
      hObj: 110,      // object height (px)
      pImg: 185,      // camera depth (right)
      // Mode 3: Visual Field
      eye: { x: 250, y: 145 },
      star: { x: 560, y: 310 },
      mirrorX: 420,
      mirrorHalfW: 110,
      mirrorY: 365,
      dragging: null,
    };

    const hingeX = canvas.width / 2;
    const hingeY = canvas.height / 2 + 10;
    const mirrorLen = 205;

    addButtonGroup(controlsEl, {
      label: 'Experimento de Óptica',
      columns: 3,
      value: state.mode,
      options: [
        { value: 'assoc', label: '2 Espelhos' },
        { value: 'pinhole', label: 'Câmara Escura' },
        { value: 'field', label: 'Campo Visual' },
      ],
      onChange: (v) => { state.mode = v; },
    });

    addButtonGroup(controlsEl, {
      label: 'Ângulos Clássicos (2 Espelhos)',
      columns: 4,
      value: '72',
      options: [
        { value: '120', label: '120°' },
        { value: '90', label: '90°' },
        { value: '60', label: '60°' },
        { value: '45', label: '45°' },
      ],
      onChange: (v) => {
        state.alphaDeg = Number(v);
        state.objAngle = Math.min(state.objAngle, state.alphaDeg * 0.55);
        angSlider.setDisplayValue(state.alphaDeg);
      },
    });

    const angSlider = addSlider(controlsEl, {
      label: 'Ângulo entre Espelhos (α)',
      min: 30, max: 180, step: 1, value: state.alphaDeg, unit: '°',
      onChange: (v) => {
        state.alphaDeg = v;
        state.objAngle = Math.max(8, Math.min(state.alphaDeg - 8, state.objAngle));
      },
    });

    const pSlider = addSlider(controlsEl, {
      label: 'Distância Objeto (Câmara p)',
      min: 80, max: 320, step: 5, value: state.pObj, unit: ' cm',
      onChange: (v) => { state.pObj = v; },
    });

    const dSlider = addSlider(controlsEl, {
      label: 'Profundidade Câmara (p\')',
      min: 80, max: 310, step: 5, value: state.pImg, unit: ' cm',
      onChange: (v) => { state.pImg = v; },
    });

    addFormulaBox(controlsEl, [
      'Associação: N = (360° / α) − 1',
      'Câmara Escura: i / o = p\' / p  (invertida)',
      'Reflexão: ângulo de incidência i = reflexão r'
    ]);

    const getAssocHandles = () => {
      const aRad = (state.alphaDeg * Math.PI) / 180;
      const oRad = (state.objAngle * Math.PI) / 180;
      return {
        m2Tip: { x: hingeX + Math.cos(-aRad) * mirrorLen, y: hingeY + Math.sin(-aRad) * mirrorLen },
        obj: { x: hingeX + Math.cos(-oRad) * state.objR, y: hingeY + Math.sin(-oRad) * state.objR },
      };
    };

    const pinholeX = 430, pinholeY = 250;

    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.mode === 'assoc') {
        const h = getAssocHandles();
        if (Math.hypot(mx - h.m2Tip.x, my - h.m2Tip.y) < 28) state.dragging = 'm2';
        else if (Math.hypot(mx - h.obj.x, my - h.obj.y) < 30) state.dragging = 'obj';
      } else if (state.mode === 'pinhole') {
        const objX = pinholeX - state.pObj;
        const screenX = pinholeX + state.pImg;
        if (Math.abs(mx - objX) < 34) state.dragging = 'pObj';
        else if (Math.abs(mx - screenX) < 34) state.dragging = 'pImg';
      } else {
        if (Math.hypot(mx - state.eye.x, my - state.eye.y) < 28) state.dragging = 'eye';
        else if (Math.hypot(mx - state.star.x, my - state.star.y) < 28) state.dragging = 'star';
      }
    };

    const onMove = (e) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (state.dragging === 'm2') {
        let deg = (-Math.atan2(my - hingeY, mx - hingeX) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        state.alphaDeg = Math.round(Math.max(30, Math.min(180, deg)));
        state.objAngle = Math.max(8, Math.min(state.alphaDeg - 8, state.objAngle));
        angSlider.setDisplayValue(state.alphaDeg);
      } else if (state.dragging === 'obj') {
        let deg = (-Math.atan2(my - hingeY, mx - hingeX) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        state.objAngle = Math.max(8, Math.min(state.alphaDeg - 8, deg));
        state.objR = Math.max(55, Math.min(175, Math.hypot(mx - hingeX, my - hingeY)));
      } else if (state.dragging === 'pObj') {
        state.pObj = Math.round(Math.max(80, Math.min(320, pinholeX - mx)) / 5) * 5;
        state.hObj = Math.round(Math.max(40, Math.min(160, Math.abs(pinholeY - my) * 2)) / 5) * 5;
        pSlider.setDisplayValue(state.pObj);
      } else if (state.dragging === 'pImg') {
        state.pImg = Math.round(Math.max(80, Math.min(310, mx - pinholeX)) / 5) * 5;
        dSlider.setDisplayValue(state.pImg);
      } else if (state.dragging === 'eye') {
        state.eye.x = Math.max(40, Math.min(canvas.width - 40, mx));
        state.eye.y = Math.max(40, Math.min(state.mirrorY - 35, my));
      } else if (state.dragging === 'star') {
        state.star.x = Math.max(40, Math.min(canvas.width - 40, mx));
        state.star.y = Math.max(40, Math.min(state.mirrorY - 30, my));
      }
    };
    const onUp = () => { state.dragging = null; };

    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // Generate all kaleidoscopic virtual images by alternating reflections across Mirror 1 (0°) and Mirror 2 (α)
    function computeKaleidoscopeImages() {
      const a = state.alphaDeg;
      const imgs = [];
      const addChain = (startMirror) => {
        let ang = state.objAngle;
        let parity = 0; // odd = enantiomorphic (flipped!), even = direct!
        let m = startMirror;
        for (let step = 0; step < 12; step++) {
          ang = m === 1 ? -ang : 2 * a - ang;
          parity++;
          // Normalize into (-180, 180] or check if it fell into the dead zone behind BOTH mirrors (a..360)
          const norm = ((ang % 360) + 360) % 360;
          if (norm > 0.5 && norm < a - 0.5) break; // back inside object sector
          if (imgs.some((im) => Math.abs(((im.deg - norm + 540) % 360) - 180) < 1.5)) break;
          imgs.push({ deg: norm, flipped: parity % 2 === 1, order: parity });
          // Stop if reflected behind both mirrors simultaneously (norm in [180, 180+a])
          if (norm >= 180 && norm <= 180 + a) break;
          m = m === 1 ? 2 : 1;
        }
      };
      addChain(1);
      addChain(2);
      return imgs;
    }

    function checkVisualField() {
      const mLeft = state.mirrorX - state.mirrorHalfW;
      const mRight = state.mirrorX + state.mirrorHalfW;
      const eyeVirt = { x: state.eye.x, y: 2 * state.mirrorY - state.eye.y };
      // Line from eyeVirt to star intersects mirror line y = mirrorY at xHit
      const t = (state.mirrorY - eyeVirt.y) / (state.star.y - eyeVirt.y);
      const xHit = eyeVirt.x + (state.star.x - eyeVirt.x) * t;
      const visible = xHit >= mLeft && xHit <= mRight;
      return { eyeVirt, xHit, visible, mLeft, mRight };
    }

    function update() {
      if (state.mode === 'assoc') {
        const imgs = computeKaleidoscopeImages();
        const formulaN = 360 / state.alphaDeg - 1;
        setTelemetry(telemetryEl, [
          ['Ângulo α', `${state.alphaDeg}°`],
          ['360°/α − 1', `${formulaN.toFixed(2)}`],
          ['Imagens geradas', `${imgs.length}`],
          ['Dica', 'Arraste a alça azul do Espelho 2 ou a letra F!'],
        ]);
      } else if (state.mode === 'pinhole') {
        const hImg = (state.hObj * state.pImg) / state.pObj;
        setTelemetry(telemetryEl, [
          ['Distância p', `${state.pObj} cm`],
          ['Profundidade p\'', `${state.pImg} cm`],
          ['Objeto (o)', `${state.hObj} cm`],
          ['Imagem (i)', `${hImg.toFixed(1)} cm (Invertida)`],
          ['Razão i/o', `${(hImg / state.hObj).toFixed(2)}×`],
        ]);
      } else {
        const vf = checkVisualField();
        const dEye = state.mirrorY - state.eye.y;
        setTelemetry(telemetryEl, [
          ['Dist. Olho-Espelho', `${dEye.toFixed(0)} cm`],
          ['Objeto ★', vf.visible ? '✅ VISÍVEL no Espelho!' : '❌ Fora do Campo Visual'],
          ['Interação', 'Arraste o olho 👁️ ou a estrela ★!'],
        ]);
      }
    }

    function drawAsymmetricF(x, y, rad, flipped, isObject) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-rad);
      if (flipped) ctx.scale(1, -1);
      ctx.strokeStyle = isObject ? '#34d399' : (flipped ? '#f87171' : '#fbbf24');
      ctx.lineWidth = isObject ? 4 : 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Draw crisp letter "F" so enantiomorphy (mirror flip!) is unmistakably clear!
      ctx.moveTo(-7, 13); ctx.lineTo(-7, -13);
      ctx.lineTo(10, -13);
      ctx.moveTo(-7, -1); ctx.lineTo(6, -1);
      ctx.stroke();
      ctx.restore();
    }

    function drawAssoc(w, h) {
      const aRad = (state.alphaDeg * Math.PI) / 180;
      const imgs = computeKaleidoscopeImages();
      const handles = getAssocHandles();

      // Dashed reference circle through Object & all Virtual Images!
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(hingeX, hingeY, state.objR, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Angle arc
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hingeX, hingeY, 44, -aRad, 0); ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`α=${state.alphaDeg}°`, hingeX + 48, hingeY - 14);

      // Mirror 1 (horizontal right) + opaque hatching on back side
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(hingeX, hingeY); ctx.lineTo(hingeX + mirrorLen, hingeY); ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1.4;
      for (let d = 12; d <= mirrorLen; d += 14) {
        ctx.beginPath(); ctx.moveTo(hingeX + d, hingeY + 2); ctx.lineTo(hingeX + d - 6, hingeY + 10); ctx.stroke();
      }

      // Mirror 2 (at angle alpha, with draggable tip handle + opaque back hatching!)
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(hingeX, hingeY); ctx.lineTo(handles.m2Tip.x, handles.m2Tip.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1.4;
      const m2ux = Math.cos(-aRad), m2uy = Math.sin(-aRad);
      const m2nx = -m2uy, m2ny = m2ux; // outward back normal
      for (let d = 12; d <= mirrorLen; d += 14) {
        const bx = hingeX + m2ux * d, by = hingeY + m2uy * d;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - m2nx * 8 - m2ux * 4, by - m2ny * 8 - m2uy * 4); ctx.stroke();
      }
      drawHandle(ctx, handles.m2Tip.x, handles.m2Tip.y, state.dragging === 'm2', '#38bdf8', 9);

      // Hinge dot
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(hingeX, hingeY, 6, 0, Math.PI * 2); ctx.fill();

      // Virtual Images around the circle
      for (const im of imgs) {
        const rad = (im.deg * Math.PI) / 180;
        const ix = hingeX + Math.cos(-rad) * state.objR;
        const iy = hingeY + Math.sin(-rad) * state.objR;
        ctx.save();
        ctx.globalAlpha = 0.85;
        drawAsymmetricF(ix, iy, rad, im.flipped, false);
        ctx.restore();
      }

      // Real Draggable Object "F"
      drawAsymmetricF(handles.obj.x, handles.obj.y, (state.objAngle * Math.PI) / 180, false, true);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Objeto', handles.obj.x, handles.obj.y - 20);

      // Legend + bisector didactic note when 360/alpha is odd
      const q360 = 360 / state.alphaDeg;
      const isOddInt = Math.abs(q360 - Math.round(q360)) < 0.05 && Math.round(q360) % 2 === 1;
      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.fillText(`Associação de 2 Espelhos Planos — ${imgs.length} Imagens Virtuais`, w / 2, 28);
      if (isOddInt) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText(`Nota: 360°/${state.alphaDeg}° = ${Math.round(q360)} (ímpar) ⇒ N = 360°/α − 1 vale na bissetriz!`, w / 2, 46);
      }
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#34d399'; ctx.fillText('F = Objeto Real', 20, h - 46);
      ctx.fillStyle = '#f87171'; ctx.fillText('F invertido = Enantiomorfa (reflexão ímpar)', 20, h - 28);
      ctx.fillStyle = '#fbbf24'; ctx.fillText('F direito = Reflexão par', 20, h - 10);
    }

    function drawPinhole(w, h) {
      const objX = pinholeX - state.pObj;
      const screenX = pinholeX + state.pImg;
      const hImg = (state.hObj * state.pImg) / state.pObj;

      // Dark Camera Box from pinholeX to screenX
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.fillRect(pinholeX, pinholeY - 145, state.pImg, 290);
      ctx.strokeRect(pinholeX, pinholeY - 145, state.pImg, 290);

      // Pinhole gap
      ctx.fillStyle = '#070b16';
      ctx.fillRect(pinholeX - 3, pinholeY - 8, 6, 16);

      // Shaded Similar Triangles & Rays (clipped inside camera box so enlarged images never leak outside!)
      ctx.fillStyle = 'rgba(251, 191, 36, 0.10)';
      ctx.beginPath();
      ctx.moveTo(objX, pinholeY - state.hObj / 2);
      ctx.lineTo(pinholeX, pinholeY);
      ctx.lineTo(objX, pinholeY + state.hObj / 2);
      ctx.closePath(); ctx.fill();

      // Exterior incident rays up to pinhole
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(objX, pinholeY - state.hObj / 2); ctx.lineTo(pinholeX, pinholeY);
      ctx.moveTo(objX, pinholeY + state.hObj / 2); ctx.lineTo(pinholeX, pinholeY);
      ctx.stroke();

      // Clipped interior rays, triangle, and inverted image inside Dark Camera Box!
      ctx.save();
      ctx.beginPath();
      ctx.rect(pinholeX, pinholeY - 144, state.pImg, 288);
      ctx.clip();

      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.moveTo(screenX, pinholeY - hImg / 2);
      ctx.lineTo(pinholeX, pinholeY);
      ctx.lineTo(screenX, pinholeY + hImg / 2);
      ctx.closePath(); ctx.fill();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pinholeX, pinholeY); ctx.lineTo(screenX, pinholeY + hImg / 2);
      ctx.moveTo(pinholeX, pinholeY); ctx.lineTo(screenX, pinholeY - hImg / 2);
      ctx.stroke();
      ctx.restore();

      // Drag handle on back screen (drawn BEFORE arrows so arrows sit cleanly ON TOP!)
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(screenX - 4, pinholeY - 145, 8, 290);
      drawHandle(ctx, screenX, pinholeY, state.dragging === 'pImg', '#38bdf8', 7);

      // Crisp Object Arrow (drawn ON TOP of rays) + height label o
      drawArrow(ctx, objX, pinholeY + state.hObj / 2, objX, pinholeY - state.hObj / 2, '#34d399', 4.5);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`o = ${state.hObj} cm`, objX - 12, pinholeY + 4);

      // Crisp Inverted Image Arrow (drawn ON TOP of camera screen & rays!) + height label i
      const clampedH = Math.min(280, hImg);
      drawArrow(ctx, screenX, pinholeY - clampedH / 2, screenX, pinholeY + clampedH / 2, '#f43f5e', 4.5);
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`i = ${hImg.toFixed(1)} cm`, screenX + 14, pinholeY + 4);

      const braceY = pinholeY + 166;
      const drawBrace = (x1, x2, col, txt) => {
        ctx.strokeStyle = col; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, braceY - 5); ctx.lineTo(x1, braceY + 5);
        ctx.moveTo(x1, braceY); ctx.lineTo(x2, braceY);
        ctx.moveTo(x2, braceY - 5); ctx.lineTo(x2, braceY + 5);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(txt, (x1 + x2) / 2, braceY + 16);
      };
      drawBrace(objX, pinholeX - 3, '#34d399', `p = ${state.pObj} cm`);
      drawBrace(pinholeX + 3, screenX, '#38bdf8', `p' = ${state.pImg} cm`);

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Câmara Escura de Orifício — Arraste a vela (esquerda) ou o anteparo azul (direita)!', w / 2, 32);
    }

    function drawVisualField(w, h) {
      const vf = checkVisualField();
      const my = state.mirrorY;

      // Shaded Visual Field Cone extending from virtual eye O' through mirror edges!
      const rayLeftDx = vf.mLeft - vf.eyeVirt.x, rayLeftDy = my - vf.eyeVirt.y;
      const rayRightDx = vf.mRight - vf.eyeVirt.x, rayRightDy = my - vf.eyeVirt.y;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.13)';
      ctx.beginPath();
      ctx.moveTo(vf.mLeft, my);
      ctx.lineTo(vf.mLeft + rayLeftDx * 4, my + rayLeftDy * 4);
      ctx.lineTo(vf.mRight + rayRightDx * 4, my + rayRightDy * 4);
      ctx.lineTo(vf.mRight, my);
      ctx.closePath();
      ctx.fill();

      // Dashed border rays from virtual eye O' to mirror edges
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(vf.eyeVirt.x, vf.eyeVirt.y); ctx.lineTo(vf.mLeft + rayLeftDx * 3, my + rayLeftDy * 3);
      ctx.moveTo(vf.eyeVirt.x, vf.eyeVirt.y); ctx.lineTo(vf.mRight + rayRightDx * 3, my + rayRightDy * 3);
      ctx.stroke();
      ctx.setLineDash([]);

      // Plane Mirror Segment with opaque hatching below
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(vf.mLeft, my); ctx.lineTo(vf.mRight, my); ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.5;
      for (let x = vf.mLeft; x <= vf.mRight; x += 12) {
        ctx.beginPath(); ctx.moveTo(x, my + 3); ctx.lineTo(x - 8, my + 13); ctx.stroke();
      }

      // Reflected light ray when object is inside visual field!
      if (vf.visible) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(state.star.x, state.star.y);
        ctx.lineTo(vf.xHit, my);
        ctx.lineTo(state.eye.x, state.eye.y);
        ctx.stroke();
      }

      // Virtual Eye O' behind mirror (clamped safely so label never clips bottom border)
      const clampedO = vf.eyeVirt.y > h - 26;
      const vy = Math.min(h - 26, vf.eyeVirt.y);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.beginPath(); ctx.arc(vf.eyeVirt.x, vy, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(clampedO ? "O' (virtual ↓)" : "O' (virtual)", vf.eyeVirt.x, clampedO ? vy - 16 : vy + 20);

      // Draggable Real Observer 👁️ & Star Object ★
      ctx.font = '24px Inter, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('👁️', state.eye.x, state.eye.y);
      ctx.fillText('⭐', state.star.x, state.star.y);
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = vf.visible ? '#34d399' : '#f87171';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.fillText(
        vf.visible ? '✅ Objeto dentro do Campo Visual (Raio refletido atinge o olho!)' : '❌ Objeto fora do Campo Visual (não aparece no espelho)',
        w / 2, 32
      );
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawGrid(ctx, w, h, 40);
      if (state.mode === 'assoc') drawAssoc(w, h);
      else if (state.mode === 'pinhole') drawPinhole(w, h);
      else drawVisualField(w, h);
    }

    function destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    }

    return { update, draw, destroy };
  },
};
