// Tabela Periódica interativa (modal) — 118 elementos + Visualizador 3D do Átomo (p⁺, n⁰, e⁻)
import { createCamera3D, drawSphere3D } from './engine3d.js';

const RAW =
  'H,Hidrogênio,1.008;He,Hélio,4.0026;Li,Lítio,6.94;Be,Berílio,9.0122;B,Boro,10.81;C,Carbono,12.011;N,Nitrogênio,14.007;O,Oxigênio,15.999;F,Flúor,18.998;Ne,Neônio,20.180;' +
  'Na,Sódio,22.990;Mg,Magnésio,24.305;Al,Alumínio,26.982;Si,Silício,28.085;P,Fósforo,30.974;S,Enxofre,32.06;Cl,Cloro,35.45;Ar,Argônio,39.948;K,Potássio,39.098;Ca,Cálcio,40.078;' +
  'Sc,Escândio,44.956;Ti,Titânio,47.867;V,Vanádio,50.942;Cr,Cromo,51.996;Mn,Manganês,54.938;Fe,Ferro,55.845;Co,Cobalto,58.933;Ni,Níquel,58.693;Cu,Cobre,63.546;Zn,Zinco,65.38;' +
  'Ga,Gálio,69.723;Ge,Germânio,72.630;As,Arsênio,74.922;Se,Selênio,78.971;Br,Bromo,79.904;Kr,Criptônio,83.798;Rb,Rubídio,85.468;Sr,Estrôncio,87.62;Y,Ítrio,88.906;Zr,Zircônio,91.224;' +
  'Nb,Nióbio,92.906;Mo,Molibdênio,95.95;Tc,Tecnécio,98;Ru,Rutênio,101.07;Rh,Ródio,102.91;Pd,Paládio,106.42;Ag,Prata,107.87;Cd,Cádmio,112.41;In,Índio,114.82;Sn,Estanho,118.71;' +
  'Sb,Antimônio,121.76;Te,Telúrio,127.60;I,Iodo,126.90;Xe,Xenônio,131.29;Cs,Césio,132.91;Ba,Bário,137.33;La,Lantânio,138.91;Ce,Cério,140.12;Pr,Praseodímio,140.91;Nd,Neodímio,144.24;' +
  'Pm,Promécio,145;Sm,Samário,150.36;Eu,Európio,151.96;Gd,Gadolínio,157.25;Tb,Térbio,158.93;Dy,Disprósio,162.50;Ho,Hólmio,164.93;Er,Érbio,167.26;Tm,Túlio,168.93;Yb,Itérbio,173.05;' +
  'Lu,Lutécio,174.97;Hf,Háfnio,178.49;Ta,Tântalo,180.95;W,Tungstênio,183.84;Re,Rênio,186.21;Os,Ósmio,190.23;Ir,Irídio,192.22;Pt,Platina,195.08;Au,Ouro,196.97;Hg,Mercúrio,200.59;' +
  'Tl,Tálio,204.38;Pb,Chumbo,207.2;Bi,Bismuto,208.98;Po,Polônio,209;At,Astato,210;Rn,Radônio,222;Fr,Frâncio,223;Ra,Rádio,226;Ac,Actínio,227;Th,Tório,232.04;' +
  'Pa,Protactínio,231.04;U,Urânio,238.03;Np,Netúnio,237;Pu,Plutônio,244;Am,Amerício,243;Cm,Cúrio,247;Bk,Berquélio,247;Cf,Califórnio,251;Es,Einstênio,252;Fm,Férmio,257;' +
  'Md,Mendelévio,258;No,Nobélio,259;Lr,Laurêncio,266;Rf,Rutherfórdio,267;Db,Dúbnio,268;Sg,Seabórgio,269;Bh,Bóhrio,270;Hs,Hássio,277;Mt,Meitnério,278;Ds,Darmstádio,281;' +
  'Rg,Roentgênio,282;Cn,Copernício,285;Nh,Nihônio,286;Fl,Fleróvio,289;Mc,Moscóvio,290;Lv,Livermório,293;Ts,Tenesso,294;Og,Oganésson,294';

const ELEMENTS = RAW.split(';').map((s, i) => {
  const [sym, name, mass] = s.split(',');
  const z = i + 1;
  const m = parseFloat(mass);
  const A = Math.round(m);
  return { z, sym, name, mass: m, A, neutrons: Math.max(0, A - z) };
});

const CATS = {
  alkali: { label: 'Metais alcalinos', z: [3, 11, 19, 37, 55, 87] },
  alkearth: { label: 'Alcalino-terrosos', z: [4, 12, 20, 38, 56, 88] },
  transition: { label: 'Metais de transição', z: [] },
  post: { label: 'Outros metais', z: [13, 31, 49, 50, 81, 82, 83, 84, 113, 114, 115, 116] },
  metalloid: { label: 'Semimetais', z: [5, 14, 32, 33, 51, 52] },
  nonmetal: { label: 'Ametais', z: [1, 6, 7, 8, 15, 16, 34] },
  halogen: { label: 'Halogênios', z: [9, 17, 35, 53, 85, 117] },
  noble: { label: 'Gases nobres', z: [2, 10, 18, 36, 54, 86, 118] },
  lanth: { label: 'Lantanídeos', z: [] },
  actin: { label: 'Actinídeos', z: [] },
};
for (let z = 57; z <= 71; z++) CATS.lanth.z.push(z);
for (let z = 89; z <= 103; z++) CATS.actin.z.push(z);
for (let z = 21; z <= 30; z++) CATS.transition.z.push(z);
for (let z = 39; z <= 48; z++) CATS.transition.z.push(z);
for (let z = 72; z <= 80; z++) CATS.transition.z.push(z);
for (let z = 104; z <= 112; z++) CATS.transition.z.push(z);
for (const [k, c] of Object.entries(CATS)) for (const z of c.z) ELEMENTS[z - 1].cat = k;

function position(z) {
  if (z === 1) return [1, 1];
  if (z === 2) return [1, 18];
  if (z <= 4) return [2, z - 2];
  if (z <= 10) return [2, z + 8];
  if (z <= 12) return [3, z - 10];
  if (z <= 18) return [3, z];
  if (z <= 36) return [4, z - 18];
  if (z <= 54) return [5, z - 36];
  if (z <= 56) return [6, z - 54];
  if (z <= 71) return [9, z - 54];
  if (z <= 86) return [6, z - 68];
  if (z <= 88) return [7, z - 86];
  if (z <= 103) return [10, z - 86];
  return [7, z - 100];
}
ELEMENTS.forEach((e) => {
  const [r, c] = position(e.z);
  e.row = r; e.col = c;
  e.period = r === 9 ? 6 : r === 10 ? 7 : r;
  e.group = r === 9 || r === 10 ? '—' : String(c);
});

const GASES = [1, 2, 7, 8, 9, 10, 17, 18, 36, 54, 86];
const stateOf = (z) =>
  GASES.includes(z) ? 'Gasoso' : z === 35 || z === 80 ? 'Líquido' : z >= 104 || z === 85 || z === 87 || z === 118 ? 'Desconhecido' : 'Sólido';

const ORDER = [
  ['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 2], ['3d', 10], ['4p', 6], ['5s', 2], ['4d', 10],
  ['5p', 6], ['6s', 2], ['4f', 14], ['5d', 10], ['6p', 6], ['7s', 2], ['5f', 14], ['6d', 10], ['7p', 6],
];
const NOBLE = [[86, 'Rn'], [54, 'Xe'], [36, 'Kr'], [18, 'Ar'], [10, 'Ne'], [2, 'He']];
const EXC = {
  24: '[Ar] 3d5 4s1', 29: '[Ar] 3d10 4s1', 41: '[Kr] 4d4 5s1', 42: '[Kr] 4d5 5s1', 44: '[Kr] 4d7 5s1', 45: '[Kr] 4d8 5s1',
  46: '[Kr] 4d10', 47: '[Kr] 4d10 5s1', 57: '[Xe] 5d1 6s2', 58: '[Xe] 4f1 5d1 6s2', 64: '[Xe] 4f7 5d1 6s2',
  78: '[Xe] 4f14 5d9 6s1', 79: '[Xe] 4f14 5d10 6s1', 89: '[Rn] 6d1 7s2', 90: '[Rn] 6d2 7s2', 91: '[Rn] 5f2 6d1 7s2',
  92: '[Rn] 5f3 6d1 7s2', 93: '[Rn] 5f4 6d1 7s2', 96: '[Rn] 5f7 6d1 7s2', 103: '[Rn] 5f14 7s2 7p1',
};
const fill = (n) => {
  const out = [];
  let left = n;
  for (const [orb, cap] of ORDER) {
    if (left <= 0) break;
    const k = Math.min(cap, left);
    out.push([orb, k]);
    left -= k;
  }
  return out;
};

export function shellsOf(z) {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const [orb, k] of fill(z)) {
    counts[parseInt(orb[0], 10) - 1] += k;
  }
  // Ajustes finos para exceções de valência comuns (Cr, Cu, Ag, Au)
  if (z === 24 || z === 29) { counts[2] += 1; counts[3] -= 1; }
  if (z === 47) { counts[3] += 1; counts[4] -= 1; }
  if (z === 79) { counts[4] += 1; counts[5] -= 1; }
  while (counts.length > 1 && counts[counts.length - 1] === 0) counts.pop();
  return counts;
}

export function getElementByZ(z) {
  const e = ELEMENTS[z - 1];
  if (!e) return null;
  return { ...e, shells: shellsOf(z), config: configOf(z), catLabel: CATS[e.cat].label };
}

const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

function configOf(z) {
  if (EXC[z]) return EXC[z];
  const ng = NOBLE.find(([nz]) => nz < z);
  const full = fill(z);
  if (!ng) return full.map(([o, k]) => `${o}${k}`).join(' ');
  const core = fill(ng[0]);
  const rest = [];
  const coreMap = new Map(core);
  for (const [o, k] of full) {
    const left = k - (coreMap.get(o) || 0);
    if (left > 0) rest.push([o, left]);
  }
  rest.sort((a, b) => a[0][0] - b[0][0] || 'spdf'.indexOf(a[0][1]) - 'spdf'.indexOf(b[0][1]));
  return `[${ng[1]}] ${rest.map(([o, k]) => `${o}${k}`).join(' ')}`;
}

const fmtMass = (e) => {
  const v = e.mass.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const unstable = e.z === 43 || e.z === 61 || (e.z >= 84 && ![90, 91, 92].includes(e.z));
  return unstable ? `[${v}]` : v;
};

function buildNucleus3D(z, neutrons) {
  const totalReal = Math.max(1, z + neutrons);
  const visCount = Math.min(48, totalReal);
  const visProtons = Math.max(1, Math.round((z / totalReal) * visCount));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const items = [];
  for (let i = 0; i < visCount; i++) {
    const t = visCount === 1 ? 0 : (i + 0.5) / visCount;
    const r = visCount === 1 ? 0 : Math.cbrt(t) * (10 + Math.cbrt(visCount) * 4.5);
    const y = 1 - 2 * t;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = golden * i;
    // Interleave protons & neutrons evenly
    const isProton = ((i * visProtons) % visCount) < visProtons;
    items.push({ x: Math.cos(th) * rad * r, y: y * r, z: Math.sin(th) * rad * r, isProton });
  }
  return items;
}

export function initPeriodicTable({ openBtn, onZoomAtom }) {
  const modal = document.createElement('div');
  modal.className = 'modal hidden';
  modal.id = 'periodic-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Tabela Periódica 3D');

  const cells = ELEMENTS.map(
    (e) => `
      <button type="button" class="pt-cell cat-${e.cat}" data-z="${e.z}" style="grid-row:${e.row};grid-column:${e.col}"
        aria-label="${e.name}, número atômico ${e.z}">
        <span class="pt-z">${e.z}</span>
        <span class="pt-sym">${e.sym}</span>
        <span class="pt-name">${e.name}</span>
      </button>`
  ).join('');

  const legend = Object.entries(CATS)
    .map(([k, c]) => `<button type="button" class="pt-chip cat-${k}" data-cat="${k}">${c.label}</button>`)
    .join('');

  modal.innerHTML = `
    <div class="modal-card pt-card">
      <header class="modal-head">
        <div class="modal-title"><span class="modal-glyph">⚛️</span> Tabela Periódica 3D
          <button type="button" class="info-dot" data-info="periodic" aria-label="Como usar a tabela periódica">i</button>
        </div>
        <input class="pt-search" type="search" placeholder="Buscar elemento, símbolo ou nº…" autocomplete="off" />
        <button type="button" class="icon-btn pt-close" title="Fechar (Esc)" aria-label="Fechar">✕</button>
      </header>
      <div class="pt-scroll" id="pt-table-view">
        <div class="pt-grid">
          <div class="pt-detail" id="pt-detail"></div>
          <div class="pt-marker" style="grid-row:6;grid-column:3">57–71</div>
          <div class="pt-marker" style="grid-row:7;grid-column:3">89–103</div>
          ${cells}
        </div>
      </div>

      <!-- Visualizador 3D do Átomo Focado -->
      <div class="pt-focus hidden" id="pt-focus-view">
        <div class="pt-focus-stage">
          <div class="pt-focus-bar">
            <button type="button" class="btn" id="pt-back-btn">← Voltar à Tabela</button>
            <span class="pt-focus-hint">Arraste para girar o átomo em 3D</span>
          </div>
          <canvas id="pt-atom-canvas" width="540" height="390"></canvas>
        </div>
        <div class="pt-focus-info" id="pt-focus-info"></div>
      </div>

      <footer class="pt-legend" id="pt-legend">${legend}</footer>
    </div>`;
  document.body.appendChild(modal);

  const detail = modal.querySelector('#pt-detail');
  const grid = modal.querySelector('.pt-grid');
  const search = modal.querySelector('.pt-search');
  const tableView = modal.querySelector('#pt-table-view');
  const focusView = modal.querySelector('#pt-focus-view');
  const focusInfo = modal.querySelector('#pt-focus-info');
  const legendEl = modal.querySelector('#pt-legend');
  const backBtn = modal.querySelector('#pt-back-btn');
  const atomCanvas = modal.querySelector('#pt-atom-canvas');
  const atomCtx = atomCanvas.getContext('2d');
  const cam3d = createCamera3D(atomCanvas, { rotX: 0.35, rotY: 0.4, autoSpin: 0.32, focal: 520 });

  let activeCat = null;
  let selected = null;
  let focusedEl = null;
  let nucleons3D = [];
  let shells3D = [];
  let rafId = null;
  let lastT = performance.now();
  let animT = 0;

  function renderAtom3D(now) {
    if (!focusedEl || focusView.classList.contains('hidden')) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    animT += dt;
    cam3d.update(dt, true);

    const w = atomCanvas.width, h = atomCanvas.height;
    const cx = w / 2, cy = h / 2;
    atomCtx.clearRect(0, 0, w, h);

    // Subtle radial lab backdrop
    const bg = atomCtx.createRadialGradient(cx, cy, 12, cx, cy, 240);
    bg.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
    bg.addColorStop(1, 'rgba(5, 10, 22, 0)');
    atomCtx.fillStyle = bg;
    atomCtx.fillRect(0, 0, w, h);

    const nShells = shells3D.length;
    const minR = 54;
    const maxR = 166;
    const stepR = nShells > 1 ? (maxR - minR) / (nShells - 1) : 0;

    // Draw orbital rings
    shells3D.forEach((_, sIdx) => {
      const r = nShells === 1 ? 115 : minR + sIdx * stepR;
      const tiltX = (sIdx * 0.58 + 0.25) % Math.PI;
      const tiltZ = (sIdx * 0.88) % Math.PI;
      atomCtx.strokeStyle = 'rgba(56, 189, 248, 0.26)';
      atomCtx.lineWidth = 1.2;
      atomCtx.beginPath();
      for (let k = 0; k <= 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const lx = Math.cos(a) * r;
        const ly = Math.sin(a) * r * Math.cos(tiltX);
        const lz = Math.sin(a) * r * Math.sin(tiltX);
        const rx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
        const ry = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
        const p = cam3d.project(rx, ry, lz, cx, cy, 1);
        if (k === 0) atomCtx.moveTo(p.sx, p.sy);
        else atomCtx.lineTo(p.sx, p.sy);
      }
      atomCtx.stroke();
    });

    // Collect nucleus spheres + electrons for true 3D depth sorting!
    const items = [];
    const nucSphereR = nucleons3D.length > 24 ? 5.2 : nucleons3D.length > 6 ? 6.5 : 8.5;
    for (const n of nucleons3D) {
      const p = cam3d.project(n.x, n.y, n.z, cx, cy, 1);
      items.push({
        z: p.z,
        draw: () => {
          drawSphere3D(
            atomCtx, p.sx, p.sy, nucSphereR * p.scale,
            n.isProton ? '#fecaca' : '#e2e8f0',
            n.isProton ? '#ef4444' : '#64748b',
            n.isProton ? '#7f1d1d' : '#1e293b',
            ''
          );
        },
      });
    }

    shells3D.forEach((count, sIdx) => {
      const r = nShells === 1 ? 115 : minR + sIdx * stepR;
      const tiltX = (sIdx * 0.58 + 0.25) % Math.PI;
      const tiltZ = (sIdx * 0.88) % Math.PI;
      const spd = (1.6 / (sIdx + 1)) * (sIdx % 2 === 0 ? 1 : -1);
      for (let eIdx = 0; eIdx < count; eIdx++) {
        const a = animT * spd + (eIdx / count) * Math.PI * 2 + sIdx;
        const lx = Math.cos(a) * r;
        const ly = Math.sin(a) * r * Math.cos(tiltX);
        const lz = Math.sin(a) * r * Math.sin(tiltX);
        const rx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
        const ry = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
        const p = cam3d.project(rx, ry, lz, cx, cy, 1);
        items.push({
          z: p.z,
          draw: () => {
            drawSphere3D(atomCtx, p.sx, p.sy, 4.4 * p.scale, '#ffffff', '#38bdf8', '#0369a1', '');
          },
        });
      }
    });

    items.sort((a, b) => a.z - b.z);
    for (const it of items) it.draw();

    // Subtle legend inside canvas bottom
    atomCtx.fillStyle = '#94a3b8';
    atomCtx.font = '11px JetBrains Mono, monospace';
    atomCtx.textAlign = 'center';
    atomCtx.fillText(
      `Núcleo: ${focusedEl.z} prótons (vermelho) + ${focusedEl.neutrons} nêutrons (cinza)  •  ${focusedEl.z} elétrons (ciano)`,
      cx, h - 14
    );

    rafId = requestAnimationFrame(renderAtom3D);
  }

  function openFocus3D(z) {
    const e = ELEMENTS[z - 1];
    if (!e) return;
    focusedEl = e;
    shells3D = shellsOf(z);
    nucleons3D = buildNucleus3D(e.z, e.neutrons);
    const shellStr = shells3D.map((c, i) => `${SHELL_NAMES[i]}=${c}`).join(' · ');

    focusInfo.className = `pt-focus-info cat-${e.cat}`;
    focusInfo.innerHTML = `
      <div class="ptf-head">
        <div class="ptd-sym"><span class="ptd-z">${e.z}</span>${e.sym}</div>
        <div>
          <div class="ptd-name">${e.name}</div>
          <div class="ptd-cat">${CATS[e.cat].label}</div>
        </div>
      </div>
      <div class="ptf-particles">
        <div class="ptf-pill p-proton"><span class="dot"></span><div><strong>${e.z}</strong><span>Prótons (p⁺)</span></div></div>
        <div class="ptf-pill p-neutron"><span class="dot"></span><div><strong>${e.neutrons}</strong><span>Nêutrons (n⁰)</span></div></div>
        <div class="ptf-pill p-electron"><span class="dot"></span><div><strong>${e.z}</strong><span>Elétrons (e⁻)</span></div></div>
      </div>
      <dl class="ptd-grid ptf-specs">
        <div><dt>Massa atômica</dt><dd>${fmtMass(e)} u (A ≈ ${e.A})</dd></div>
        <div><dt>Período / Grupo</dt><dd>${e.period} / ${e.group}</dd></div>
        <div><dt>Estado (25 °C)</dt><dd>${stateOf(e.z)}</dd></div>
        <div class="wide"><dt>Camadas eletrônicas (${shells3D.length})</dt><dd class="mono">${shellStr}</dd></div>
        <div class="wide"><dt>Configuração eletrônica</dt><dd class="mono">${configOf(e.z)}</dd></div>
      </dl>
      <div class="ptf-actions">
        <button type="button" class="btn primary" id="pt-zoom-btn">🔬 Abrir no Zoom da Matéria</button>
      </div>`;

    focusInfo.querySelector('#pt-zoom-btn').onclick = () => {
      const payload = getElementByZ(e.z);
      close();
      onZoomAtom?.(payload);
    };

    tableView.classList.add('hidden');
    legendEl.classList.add('hidden');
    search.classList.add('hidden');
    focusView.classList.remove('hidden');

    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(renderAtom3D);
    }
  }

  function closeFocus3D() {
    focusedEl = null;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    focusView.classList.add('hidden');
    tableView.classList.remove('hidden');
    legendEl.classList.remove('hidden');
    search.classList.remove('hidden');
  }

  function showDetail(z) {
    selected = z;
    const e = ELEMENTS[z - 1];
    modal.querySelectorAll('.pt-cell.selected').forEach((n) => n.classList.remove('selected'));
    const cell = modal.querySelector(`.pt-cell[data-z="${z}"]`);
    if (cell) cell.classList.add('selected');
    detail.className = `pt-detail cat-${e.cat}`;
    detail.innerHTML = `
      <div class="ptd-sym"><span class="ptd-z">${e.z}</span>${e.sym}</div>
      <div class="ptd-body">
        <div class="ptd-top">
          <div>
            <div class="ptd-name">${e.name}</div>
            <div class="ptd-cat">${CATS[e.cat].label}</div>
          </div>
          <button type="button" class="btn primary ptd-3d-btn" data-focus="${e.z}">⚛️ Focar em 3D</button>
        </div>
        <dl class="ptd-grid">
          <div><dt>p⁺ / n⁰ / e⁻</dt><dd class="mono">${e.z} / ${e.neutrons} / ${e.z}</dd></div>
          <div><dt>Massa</dt><dd>${fmtMass(e)} u</dd></div>
          <div><dt>Estado</dt><dd>${stateOf(e.z)}</dd></div>
          <div class="wide"><dt>Configuração</dt><dd class="mono">${configOf(e.z)}</dd></div>
        </dl>
      </div>`;
    detail.querySelector('.ptd-3d-btn').onclick = () => openFocus3D(e.z);
  }

  function applyFilters() {
    const q = search.value
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    grid.classList.toggle('filtering', !!(q || activeCat));
    modal.querySelectorAll('.pt-cell').forEach((cell) => {
      const e = ELEMENTS[cell.dataset.z - 1];
      const hay = `${e.name} ${e.sym} ${e.z}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const okQ = !q || hay.includes(q);
      const okC = !activeCat || e.cat === activeCat;
      cell.classList.toggle('match', okQ && okC);
    });
    modal.querySelectorAll('.pt-chip').forEach((c) => c.classList.toggle('active', c.dataset.cat === activeCat));
  }

  grid.addEventListener('pointerover', (ev) => {
    const cell = ev.target.closest('.pt-cell');
    if (cell) showDetail(+cell.dataset.z);
  });
  grid.addEventListener('click', (ev) => {
    const cell = ev.target.closest('.pt-cell');
    if (cell) {
      const z = +cell.dataset.z;
      showDetail(z);
      openFocus3D(z);
    }
  });
  backBtn.addEventListener('click', closeFocus3D);
  modal.querySelector('.pt-legend').addEventListener('click', (ev) => {
    const chip = ev.target.closest('.pt-chip');
    if (!chip) return;
    activeCat = activeCat === chip.dataset.cat ? null : chip.dataset.cat;
    applyFilters();
  });
  search.addEventListener('input', applyFilters);
  search.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      const first = modal.querySelector('.pt-cell.match');
      if (first) openFocus3D(+first.dataset.z);
    }
  });

  const isOpen = () => !modal.classList.contains('hidden');
  function open() {
    closeFocus3D();
    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    openBtn?.classList.add('active');
    if (!selected) showDetail(6);
    setTimeout(() => search.focus({ preventScroll: true }), 30);
  }
  function close() {
    closeFocus3D();
    modal.classList.add('hidden');
    document.body.classList.remove('modal-open');
    openBtn?.classList.remove('active');
  }
  const toggle = () => (isOpen() ? close() : open());

  modal.addEventListener('click', (ev) => { if (ev.target === modal) close(); });
  modal.querySelector('.pt-close').addEventListener('click', close);
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && isOpen()) {
      ev.stopPropagation();
      if (focusedEl) closeFocus3D();
      else close();
    }
  }, true);
  openBtn?.addEventListener('click', toggle);

  applyFilters();
  return { open, close, toggle, isOpen };
}
