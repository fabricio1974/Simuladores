// Sistema de Camadas: agrupa tudo o que um simulador desenha por COR e permite
// reduzir a opacidade (ou ocultar) cada grupo — funciona em todos os simuladores
// sem alterar o código deles (o ctx entregue ao simulador é um proxy).

let scratchCtx = null;
const parseCache = new Map();
const SENTINEL = '#010203';

function parseColor(str) {
  if (parseCache.has(str)) return parseCache.get(str);
  if (!scratchCtx) scratchCtx = document.createElement('canvas').getContext('2d');
  scratchCtx.fillStyle = SENTINEL;
  scratchCtx.fillStyle = str;
  const n = String(scratchCtx.fillStyle);
  let res = null;
  if (n[0] === '#') {
    if (n.toLowerCase() !== SENTINEL || str.toLowerCase() === SENTINEL) {
      res = {
        r: parseInt(n.slice(1, 3), 16),
        g: parseInt(n.slice(3, 5), 16),
        b: parseInt(n.slice(5, 7), 16),
        a: 1,
      };
    }
  } else {
    const m = n.match(/[\d.]+/g);
    if (m && m.length >= 3) res = { r: +m[0], g: +m[1], b: +m[2], a: m[3] !== undefined ? +m[3] : 1 };
  }
  parseCache.set(str, res);
  return res;
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

export function colorName(r, g, b) {
  const [h, s, l] = rgbToHsl(r, g, b);
  if (l < 0.1) return 'Preto';
  if (l > 0.93 && s < 0.35) return 'Branco';
  if (s < 0.16) return l > 0.68 ? 'Cinza claro' : l > 0.36 ? 'Cinza' : 'Cinza escuro';
  let base;
  if (h < 14 || h >= 346) base = 'Vermelho';
  else if (h < 42) base = 'Laranja';
  else if (h < 68) base = 'Amarelo';
  else if (h < 160) base = 'Verde';
  else if (h < 196) base = 'Ciano';
  else if (h < 258) base = 'Azul';
  else if (h < 292) base = 'Roxo';
  else base = 'Rosa';
  if (l > 0.78) return `${base} claro`;
  if (l < 0.28) return `${base} escuro`;
  return base;
}

export function createLayerSystem() {
  const layers = new Map();
  let frame = 0;
  let highlightKey = null;

  const keyOf = (c) => {
    const q = (v) => Math.round(v / 40);
    return `${q(c.r)}.${q(c.g)}.${q(c.b)}${c.a < 0.5 ? 't' : 's'}`;
  };

  function apply(str) {
    const c = parseColor(str);
    if (!c) return str;
    const key = keyOf(c);
    let L = layers.get(key);
    if (!L) {
      L = { key, rgb: [c.r, c.g, c.b], faint: c.a < 0.5, opacity: 1, prev: 1, seen: frame };
      layers.set(key, L);
    }
    L.seen = frame;
    let op = L.opacity;
    if (highlightKey && key !== highlightKey) op = Math.min(op, 0.1);
    if (op >= 1) return str;
    return `rgba(${c.r}, ${c.g}, ${c.b}, ${(c.a * op).toFixed(3)})`;
  }

  function wrapGradient(g) {
    const orig = g.addColorStop.bind(g);
    g.addColorStop = (o, col) => orig(o, typeof col === 'string' ? apply(col) : col);
    return g;
  }

  const bound = new Map();

  const MIN_FONT_PX = 11; // legibilidade mínima de qualquer texto desenhado no canvas
  const raw = { fill: null };

  function wrap(real) {
    return new Proxy(real, {
      get(t, p) {
        if (p === 'createLinearGradient' || p === 'createRadialGradient' || p === 'createConicGradient') {
          return (...args) => wrapGradient(t[p](...args));
        }
        if (p === 'fillRect') {
          // Preserva o fundo: retângulos que cobrem quase todo o canvas nunca são atenuados.
          return (x, y, w, h) => {
            const area = t.canvas.width * t.canvas.height;
            if (Math.abs(w * h) > area * 0.85 && raw.fill !== null) {
              const cur = t.fillStyle;
              t.fillStyle = raw.fill;
              t.fillRect(x, y, w, h);
              t.fillStyle = cur;
            } else {
              t.fillRect(x, y, w, h);
            }
          };
        }
        const v = t[p];
        if (typeof v === 'function') {
          let f = bound.get(p);
          if (!f) { f = v.bind(t); bound.set(p, f); }
          return f;
        }
        return v;
      },
      set(t, p, v) {
        if (p === 'fillStyle') raw.fill = v;
        if ((p === 'fillStyle' || p === 'strokeStyle' || p === 'shadowColor') && typeof v === 'string') {
          v = apply(v);
        } else if (p === 'font' && typeof v === 'string') {
          v = v.replace(/(\d+(?:\.\d+)?)px/, (m, n) => (parseFloat(n) < MIN_FONT_PX ? `${MIN_FONT_PX}px` : m));
        }
        t[p] = v;
        return true;
      },
    });
  }

  const visible = () =>
    Array.from(layers.values())
      .filter((L) => frame - L.seen < 200 || L.opacity < 1)
      .slice(0, 20);

  return {
    wrap,
    tick() { frame++; },
    reset() { layers.clear(); highlightKey = null; frame = 0; },
    visible,
    get(key) { return layers.get(key); },
    setOpacity(key, v) {
      const L = layers.get(key);
      if (!L) return;
      L.opacity = Math.max(0, Math.min(1, v));
      if (L.opacity > 0) L.prev = L.opacity;
    },
    toggle(key) {
      const L = layers.get(key);
      if (!L) return;
      if (L.opacity > 0) { L.prev = L.opacity; L.opacity = 0; }
      else L.opacity = L.prev || 1;
    },
    resetAll() { layers.forEach((L) => { L.opacity = 1; L.prev = 1; }); },
    setHighlight(key) { highlightKey = key; },
    anyAltered() { return Array.from(layers.values()).some((L) => L.opacity < 1); },
  };
}

// Constrói a interface do painel “Camadas”
export function bindLayersPanel(listEl, badgeEl, resetBtn, system) {
  let signature = '';
  const rows = new Map();

  function build(list) {
    listEl.innerHTML = '';
    rows.clear();
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'layers-empty';
      empty.textContent = 'Os elementos do simulador aparecerão aqui assim que forem desenhados.';
      listEl.appendChild(empty);
      return;
    }
    for (const L of list) {
      const row = document.createElement('div');
      row.className = 'layer-row';

      const eye = document.createElement('button');
      eye.type = 'button';
      eye.className = 'layer-eye';
      eye.title = 'Mostrar / ocultar este grupo';

      const sw = document.createElement('span');
      sw.className = 'layer-swatch';
      sw.style.background = `rgb(${L.rgb[0]}, ${L.rgb[1]}, ${L.rgb[2]})`;
      if (L.faint) sw.classList.add('faint');

      const meta = document.createElement('div');
      meta.className = 'layer-meta';
      const name = document.createElement('span');
      name.className = 'layer-name';
      name.textContent = colorName(...L.rgb) + (L.faint ? ' · tênue' : '');
      const range = document.createElement('input');
      range.type = 'range';
      range.min = 0; range.max = 100; range.step = 5;
      range.setAttribute('aria-label', `Opacidade: ${name.textContent}`);
      meta.append(name, range);

      const pct = document.createElement('span');
      pct.className = 'layer-pct';

      const sync = () => {
        const v = Math.round(L.opacity * 100);
        range.value = v;
        range.style.setProperty('--pct', `${v}%`);
        pct.textContent = v === 0 ? 'oculto' : `${v}%`;
        row.classList.toggle('is-off', v === 0);
        row.classList.toggle('is-dim', v > 0 && v < 100);
        eye.textContent = v === 0 ? '🙈' : '👁';
        updateBadge();
      };

      range.addEventListener('input', () => { system.setOpacity(L.key, range.value / 100); sync(); });
      eye.addEventListener('click', () => { system.toggle(L.key); sync(); });
      row.addEventListener('pointerenter', () => system.setHighlight(L.key));
      row.addEventListener('pointerleave', () => system.setHighlight(null));

      row.append(eye, sw, meta, pct);
      listEl.appendChild(row);
      rows.set(L.key, sync);
      sync();
    }
  }

  function updateBadge() {
    const altered = Array.from(system.visible()).filter((L) => L.opacity < 1).length;
    badgeEl.textContent = altered ? `${altered} alterada${altered > 1 ? 's' : ''}` : '';
    badgeEl.classList.toggle('hidden', !altered);
  }

  function refresh(force = false) {
    const list = system.visible();
    const sig = list.map((L) => L.key).join('|');
    if (force || sig !== signature) {
      signature = sig;
      build(list);
    }
  }

  resetBtn.addEventListener('click', () => {
    system.resetAll();
    system.setHighlight(null);
    rows.forEach((fn) => fn());
    updateBadge();
  });

  return { refresh };
}
