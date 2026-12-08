export function addSlider(container, { label, min, max, step = 1, value, unit = '', format, onChange }) {
  const group = document.createElement('div');
  group.className = 'control-group';

  const fmt = format || ((v) => `${v}${unit}`);
  const lbl = document.createElement('label');
  const titleSpan = document.createElement('span');
  titleSpan.textContent = label;
  const valSpan = document.createElement('span');
  valSpan.className = 'val';
  valSpan.textContent = fmt(value);
  lbl.append(titleSpan, valSpan);

  const input = document.createElement('input');
  input.type = 'range';
  input.min = min;
  input.max = max;
  input.step = step;
  input.value = value;

  const syncPct = (v) => {
    const pct = max > min ? ((v - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct))}%`);
  };
  syncPct(value);

  input.addEventListener('input', () => {
    const v = parseFloat(input.value);
    valSpan.textContent = fmt(v);
    syncPct(v);
    onChange(v);
  });

  input.setDisplayValue = (v) => {
    input.value = v;
    valSpan.textContent = fmt(v);
    syncPct(v);
  };

  group.append(lbl, input);
  container.appendChild(group);
  return input;
}

export function addButtonGroup(container, { label, options, value, columns = 2, onChange }) {
  const group = document.createElement('div');
  group.className = 'control-group';

  if (label) {
    const lbl = document.createElement('label');
    lbl.textContent = label;
    group.appendChild(lbl);
  }

  const wrap = document.createElement('div');
  wrap.className = 'seg-group';
  wrap.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;

  const buttons = [];
  for (const opt of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `seg-btn ${opt.value === value ? 'active' : ''}`;
    btn.textContent = opt.label;
    btn.dataset.val = opt.value;
    btn.onclick = () => {
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      onChange(opt.value);
    };
    buttons.push(btn);
    wrap.appendChild(btn);
  }

  wrap.setActive = (val) => {
    buttons.forEach((b) => b.classList.toggle('active', b.dataset.val === String(val)));
  };

  group.appendChild(wrap);
  container.appendChild(group);
  return wrap;
}

export function addInfoBox(container, initialHtml = '') {
  const box = document.createElement('div');
  box.className = 'info-box';
  box.innerHTML = initialHtml;
  container.appendChild(box);
  return box;
}

export function addSelect(container, { label, options, value, onChange }) {
  const group = document.createElement('div');
  group.className = 'control-group';

  const lbl = document.createElement('label');
  lbl.textContent = label;

  const sel = document.createElement('select');
  for (const opt of options) {
    const o = document.createElement('option');
    o.value = opt.value;
    o.textContent = opt.label;
    if (opt.value === value) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener('change', () => onChange(sel.value));

  group.append(lbl, sel);
  container.appendChild(group);
  return sel;
}

export function addCheckbox(container, { label, checked, onChange }) {
  const row = document.createElement('label');
  row.className = 'checkbox-row';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = checked;
  cb.addEventListener('change', () => onChange(cb.checked));
  const span = document.createElement('span');
  span.textContent = label;
  row.append(cb, span);
  container.appendChild(row);
  return cb;
}

export function addFormulaBox(container, lines) {
  const box = document.createElement('div');
  box.className = 'formula-box';
  box.innerHTML = lines.join('<br>');
  container.appendChild(box);
}

export function setTelemetry(container, items) {
  container.innerHTML = items
    .map(([k, v]) => `<div class="telemetry-item"><span class="label">${k}:</span><span class="val">${v}</span></div>`)
    .join('');
}

export function drawArrow(ctx, x1, y1, x2, y2, color = '#38bdf8', width = 2.5) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const angle = Math.atan2(dy, dx);
  const head = Math.min(10, len * 0.35);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawGrid(ctx, w, h, step = 40) {
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHandle(ctx, x, y, active = false, color = '#fbbf24', r = 8) {
  ctx.save();
  ctx.globalAlpha = active ? 0.35 : 0.22;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r + (active ? 8 : 5), 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, active ? r + 1.5 : r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
