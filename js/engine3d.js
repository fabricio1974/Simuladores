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


// Realistic 3D celestial sphere skybox (spectral-colored stars + tilted Milky Way band rotating with camera)
export function createSpaceSky3D(count = 240) {
  const starColors = ['#dbeafe', '#bfdbfe', '#ffffff', '#fef9c3', '#fde68a', '#fed7aa'];
  const stars = [];
  for (let i = 0; i < count; i++) {
    // 45% clustered along a tilted Milky Way galactic plane, 55% isotropic sphere
    const inMilkyWay = i < count * 0.45;
    const lon = Math.random() * Math.PI * 2;
    let lat = inMilkyWay
      ? (Math.random() - 0.5) * 0.34 + (Math.random() - 0.5) * 0.16
      : Math.asin(2 * Math.random() - 1);
    let x = Math.cos(lat) * Math.cos(lon);
    let y = Math.sin(lat);
    let z = Math.cos(lat) * Math.sin(lon);
    // Tilt Milky Way by 38 deg
    const tilt = 0.66;
    const yt = y * Math.cos(tilt) - z * Math.sin(tilt);
    const zt = y * Math.sin(tilt) + z * Math.cos(tilt);
    stars.push({
      x, y: yt, z: zt,
      r: inMilkyWay ? 0.55 + Math.random() * 1.15 : 0.7 + Math.random() * 1.55,
      color: starColors[Math.floor(Math.random() * starColors.length)],
      alpha: 0.35 + Math.random() * 0.65,
      mw: inMilkyWay,
    });
  }
  return { stars };
}

export function drawSpaceSky3D(ctx, cam, sky, cx, cy, w, h) {
  ctx.save();
  const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.75);
  bg.addColorStop(0, '#070d1f');
  bg.addColorStop(0.55, '#040712');
  bg.addColorStop(1, '#02040a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cosY = Math.cos(cam.rotY), sinY = Math.sin(cam.rotY);
  const cosX = Math.cos(cam.rotX), sinX = Math.sin(cam.rotX);
  const R = Math.max(w, h) * 0.92;

  // Soft Milky Way nebula glow along the galactic band
  for (let i = 0; i < 16; i++) {
    const lon = (i / 16) * Math.PI * 2;
    const x0 = Math.cos(lon), y0 = 0, z0 = Math.sin(lon);
    const yt = y0 * Math.cos(0.66) - z0 * Math.sin(0.66);
    const zt = y0 * Math.sin(0.66) + z0 * Math.cos(0.66);
    const x1 = x0 * cosY - zt * sinY;
    const z1 = x0 * sinY + zt * cosY;
    const y2 = yt * cosX - z1 * sinX;
    const z2 = yt * sinX + z1 * cosX;
    if (z2 < -0.15) continue;
    const sx = cx + x1 * R;
    const sy = cy + y2 * R;
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 125);
    g.addColorStop(0, 'rgba(99, 102, 241, 0.055)');
    g.addColorStop(0.5, 'rgba(56, 189, 248, 0.028)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, 125, 0, Math.PI * 2);
    ctx.fill();
  }

  // Project 3D celestial stars
  for (const s of sky.stars) {
    const x1 = s.x * cosY - s.z * sinY;
    const z1 = s.x * sinY + s.z * cosY;
    const y2 = s.y * cosX - z1 * sinX;
    const z2 = s.y * sinX + z1 * cosX;
    if (z2 < -0.25) continue; // behind camera hemisphere
    const sx = cx + x1 * R;
    const sy = cy + y2 * R;
    if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
    ctx.globalAlpha = s.alpha * Math.min(1, 0.45 + z2 * 0.65);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
