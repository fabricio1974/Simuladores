// Lightweight reusable 3D orbital projection & shading engine for Canvas2D (zero external dependencies)

export function createCamera3D(canvas, { rotX = 0.35, rotY = 0.45, autoSpin = 0.25, focal = 620, canDrag } = {}) {
  const cam = {
    rotX,
    rotY,
    velX: 0,
    velY: 0,
    autoSpin,
    focal,
    dragging: false,
    lastX: 0,
    lastY: 0,
    movedDist: 0,
  };

  const onDown = (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (canvas.height / rect.height);
    if (canDrag && !canDrag(mx, my, e)) return;
    cam.dragging = true;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
    cam.movedDist = 0;
    cam.velX = 0;
    cam.velY = 0;
  };

  const onMove = (e) => {
    if (!cam.dragging) return;
    const dx = e.clientX - cam.lastX;
    const dy = e.clientY - cam.lastY;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
    cam.movedDist += Math.hypot(dx, dy);
    cam.rotY += dx * 0.0085;
    cam.rotX = Math.max(-1.45, Math.min(1.45, cam.rotX + dy * 0.0085));
    cam.velY = Math.max(-6, Math.min(6, dx * 0.14));
    cam.velX = Math.max(-6, Math.min(6, dy * 0.14));
  };

  const onUp = () => {
    cam.dragging = false;
  };

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  cam.update = (dt, playing = true) => {
    if (!cam.dragging) {
      if (Math.abs(cam.velY) > 0.001 || Math.abs(cam.velX) > 0.001) {
        cam.rotY += cam.velY * dt;
        cam.rotX = Math.max(-1.45, Math.min(1.45, cam.rotX + cam.velX * dt));
        const damp = Math.exp(-dt * 4.5);
        cam.velX *= damp;
        cam.velY *= damp;
      } else if (playing && cam.autoSpin) {
        cam.rotY += cam.autoSpin * dt;
      }
    }
  };

  cam.project = (x, y, z, cx, cy, scale = 1) => {
    const cosY = Math.cos(cam.rotY), sinY = Math.sin(cam.rotY);
    const cosX = Math.cos(cam.rotX), sinX = Math.sin(cam.rotX);

    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const pScale = cam.focal / Math.max(120, cam.focal - z2 * scale);
    return {
      sx: cx + x1 * scale * pScale,
      sy: cy + y2 * scale * pScale,
      z: z2,
      scale: pScale,
    };
  };

  cam.destroy = () => {
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };

  return cam;
}

export function drawSphere3D(ctx, x, y, r, lightColor, mainColor, darkColor, label = '') {
  if (r <= 0.6) return;
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.08, x, y, r);
  grad.addColorStop(0, lightColor);
  grad.addColorStop(0.5, mainColor);
  grad.addColorStop(1, darkColor);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Brilho especular suave para dar volume
  if (r >= 6) {
    const hx = x - r * 0.38, hy = y - r * 0.42;
    const hl = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 0.5);
    hl.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    hl.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (label && r >= 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `bold ${Math.max(8, Math.round(r * 0.66))}px JetBrains Mono, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y);
  }
}

export function drawBond3D(ctx, p1, p2, width = 4, color = 'rgba(203, 213, 225, 0.55)', doubleBond = false) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  if (!doubleBond) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.stroke();
  } else {
    const dx = p2.sx - p1.sx;
    const dy = p2.sy - p1.sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * (width * 0.65);
    const ny = (dx / len) * (width * 0.65);
    ctx.lineWidth = Math.max(1.5, width * 0.55);
    ctx.beginPath();
    ctx.moveTo(p1.sx + nx, p1.sy + ny);
    ctx.lineTo(p2.sx + nx, p2.sy + ny);
    ctx.moveTo(p1.sx - nx, p1.sy - ny);
    ctx.lineTo(p2.sx - nx, p2.sy - ny);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderScene3D(ctx, cam, cx, cy, scale, atoms, bonds = []) {
  const projected = atoms.map((a, idx) => ({
    ...a,
    idx,
    p: cam.project(a.x, a.y, a.z, cx, cy, scale),
  }));

  const drawList = [];
  for (const b of bonds) {
    const a1 = projected[b.i];
    const a2 = projected[b.j];
    if (!a1 || !a2) continue;
    drawList.push({
      type: 'bond',
      z: (a1.p.z + a2.p.z) * 0.5 - 1,
      a1,
      a2,
      width: b.width || 4.5,
      color: b.color || 'rgba(186, 200, 220, 0.6)',
      doubleBond: !!b.doubleBond,
    });
  }
  for (const a of projected) {
    drawList.push({ type: 'atom', z: a.p.z, a });
  }

  drawList.sort((u, v) => u.z - v.z);

  for (const item of drawList) {
    if (item.type === 'bond') {
      const avgScale = (item.a1.p.scale + item.a2.p.scale) * 0.5;
      drawBond3D(ctx, item.a1.p, item.a2.p, item.width * avgScale * scale, item.color, item.doubleBond);
    } else {
      const a = item.a;
      const r = a.r * a.p.scale * scale;
      if (a.glow) {
        ctx.save();
        ctx.shadowColor = a.main;
        ctx.shadowBlur = 14;
        drawSphere3D(ctx, a.p.sx, a.p.sy, r, a.light, a.main, a.dark, a.label || '');
        ctx.restore();
      } else {
        drawSphere3D(ctx, a.p.sx, a.p.sy, r, a.light, a.main, a.dark, a.label || '');
      }
    }
  }
  return projected;
}

export function depthAlpha(z, zRange = 200, minA = 0.22, maxA = 1.0) {
  const frac = (z + zRange) / (2 * zRange);
  const clamped = Math.max(0, Math.min(1, frac));
  return Math.max(0, Math.min(1, minA + clamped * (maxA - minA)));
}

export function drawPolygon3D(ctx, pts, fill = null, stroke = null, lineWidth = 1.5) {
  if (!pts || pts.length < 3) return;
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}
