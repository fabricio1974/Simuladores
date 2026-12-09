// Global Graduated Graphical Analysis Panel (supports both custom simulator plots and automatic telemetry time-series)

const PALETTE = ['#38bdf8', '#f59e0b', '#34d399', '#f43f5e', '#c084fc', '#facc15'];

export function drawGraduatedAxes(ctx, { x, y, w, h, xLabel = 't (s)', yLabel = '', xMin = 0, xMax = 10, yMin = 0, yMax = 100, xTicks = 5, yTicks = 4 }) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 11, 23, 0.88)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  const padL = 54, padR = 16, padT = 18, padB = 30;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const px = (vx) => x + padL + ((vx - xMin) / Math.max(1e-9, xMax - xMin)) * pw;
  const py = (vy) => y + padT + (1 - (vy - yMin) / Math.max(1e-9, yMax - yMin)) * ph;

  // Grid & Y ticks
  ctx.font = '10px JetBrains Mono, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= yTicks; i++) {
    const val = yMin + (i / yTicks) * (yMax - yMin);
    const yy = py(val);
    ctx.strokeStyle = Math.abs(val) < 1e-6 ? 'rgba(148, 163, 184, 0.45)' : 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = Math.abs(val) < 1e-6 ? 1.3 : 1;
    ctx.beginPath(); ctx.moveTo(x + padL, yy); ctx.lineTo(x + w - padR, yy); ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    const txt = Math.abs(val) >= 1000 ? `${(val / 1000).toFixed(1)}k` : Math.abs(val) < 10 && val !== 0 ? val.toFixed(1) : `${Math.round(val)}`;
    ctx.fillText(txt, x + padL - 6, yy);
  }

  // Grid & X ticks
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i <= xTicks; i++) {
    const val = xMin + (i / xTicks) * (xMax - xMin);
    const xx = px(val);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xx, y + padT); ctx.lineTo(xx, y + h - padB); ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(Math.abs(val) < 10 && val !== 0 ? val.toFixed(1) : `${Math.round(val)}`, xx, y + h - padB + 5);
  }

  // Axis borders
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + padL, y + padT);
  ctx.lineTo(x + padL, y + h - padB);
  ctx.lineTo(x + w - padR, y + h - padB);
  ctx.stroke();

  // Labels
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 10px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(xLabel, x + w - padR, y + h - 12);
  if (yLabel) {
    ctx.textAlign = 'left';
    ctx.fillText(yLabel, x + padL + 6, y + 6);
  }
  ctx.restore();

  return { px, py, padL, padR, padT, padB, pw, ph };
}

export function createChartSystem(canvasEl, controlsEl, telemetryEl) {
  const ctx = canvasEl.getContext('2d');
  const W = canvasEl.width;
  const H = canvasEl.height;

  let customSpec = null; // { title, draw(ctx, W, H, drawGraduatedAxes), modes?, activeMode? }
  let history = []; // [{ t, vals: { key: num } }]
  let seriesKeys = [];
  let enabledKeys = new Set();
  let tSim = 0;
  let sampleAcc = 0;

  function parseTelemetryNumbers() {
    const items = telemetryEl.querySelectorAll('.telemetry-item');
    const out = {};
    items.forEach((el) => {
      const k = (el.querySelector('.label')?.textContent || '').replace(/:$/, '').trim();
      const raw = el.querySelector('.val')?.textContent || '';
      const m = raw.replace(',', '.').match(/-?\d+(\.\d+)?/);
      if (k && m) {
        const num = parseFloat(m[0]);
        if (Number.isFinite(num)) out[k] = num;
      }
    });
    return out;
  }

  function rebuildToolbar() {
    controlsEl.innerHTML = '';
    if (customSpec && customSpec.modes && customSpec.modes.length > 1) {
      customSpec.modes.forEach((m) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `chart-pill ${customSpec.activeMode === m.id ? 'active' : ''}`;
        b.textContent = m.label;
        b.onclick = () => {
          customSpec.activeMode = m.id;
          if (customSpec.onMode) customSpec.onMode(m.id);
          rebuildToolbar();
        };
        controlsEl.appendChild(b);
      });
    } else if (!customSpec && seriesKeys.length) {
      seriesKeys.forEach((k, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        const on = enabledKeys.has(k);
        b.className = `chart-pill ${on ? 'active' : ''}`;
        b.style.setProperty('--pill-col', PALETTE[idx % PALETTE.length]);
        b.innerHTML = `<span class="chart-dot" style="background:${PALETTE[idx % PALETTE.length]}"></span>${k}`;
        b.onclick = () => {
          if (enabledKeys.has(k)) enabledKeys.delete(k); else enabledKeys.add(k);
          rebuildToolbar();
        };
        controlsEl.appendChild(b);
      });
    }
    const clr = document.createElement('button');
    clr.type = 'button';
    clr.className = 'link-btn';
    clr.textContent = 'Limpar';
    clr.onclick = () => { history = []; tSim = 0; };
    controlsEl.appendChild(clr);
  }

  const api = {
    reset() {
      customSpec = null;
      history = [];
      seriesKeys = [];
      enabledKeys = new Set();
      tSim = 0;
      sampleAcc = 0;
      controlsEl.innerHTML = '';
    },
    setCustom(spec) {
      customSpec = spec;
      rebuildToolbar();
    },
    tick(dt) {
      tSim += dt;
      sampleAcc += dt;
      if (!customSpec && sampleAcc >= 0.08) {
        sampleAcc = 0;
        const vals = parseTelemetryNumbers();
        const keys = Object.keys(vals);
        if (keys.length) {
          let changed = false;
          keys.forEach((k) => {
            if (!seriesKeys.includes(k)) {
              seriesKeys.push(k);
              if (enabledKeys.size < 3) enabledKeys.add(k);
              changed = true;
            }
          });
          if (changed) rebuildToolbar();
          history.push({ t: tSim, vals });
          if (history.length > 180) history.shift();
        }
      }

      // Skip drawing when panel is collapsed to save CPU
      if (canvasEl.closest('.panel')?.classList.contains('collapsed')) return;

      ctx.clearRect(0, 0, W, H);
      if (customSpec && typeof customSpec.draw === 'function') {
        customSpec.draw(ctx, W, H, drawGraduatedAxes);
        return;
      }

      // Automatic graduated time-series plot from live telemetry
      const active = seriesKeys.filter((k) => enabledKeys.has(k));
      if (!history.length || !active.length) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Interaja com o simulador para registrar as grandezas ao vivo...', W / 2, H / 2);
        return;
      }

      const tMin = history[0].t;
      const tMax = Math.max(tMin + 2, history[history.length - 1].t);
      let yMin = Infinity, yMax = -Infinity;
      for (const h of history) {
        for (const k of active) {
          const v = h.vals[k];
          if (v !== undefined) {
            if (v < yMin) yMin = v;
            if (v > yMax) yMax = v;
          }
        }
      }
      if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) { yMin = 0; yMax = 10; }
      if (Math.abs(yMax - yMin) < 1e-4) { yMin -= 1; yMax += 1; }
      const pad = (yMax - yMin) * 0.12;
      const { px, py } = drawGraduatedAxes(ctx, {
        x: 6, y: 6, w: W - 12, h: H - 12,
        xLabel: 'Tempo (s)', yLabel: active.join(' • '),
        xMin: tMin, xMax: tMax, yMin: yMin - pad, yMax: yMax + pad,
        xTicks: 6, yTicks: 4,
      });

      active.forEach((k) => {
        const col = PALETTE[seriesKeys.indexOf(k) % PALETTE.length];
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        let started = false;
        for (const h of history) {
          const v = h.vals[k];
          if (v === undefined) continue;
          const sx = px(h.t), sy = py(v);
          if (!started) { ctx.moveTo(sx, sy); started = true; } else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      });
    },
  };

  window.__fisicaLabChart = api;
  return api;
}
