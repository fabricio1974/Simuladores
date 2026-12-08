import { projectileSim } from './sims/projectile.js';
import { inclinedPlaneSim } from './sims/inclinedPlane.js';
import { energySim } from './sims/energy.js';
import { gravity3dSim } from './sims/gravity3d.js';
import { hydrostaticsSim } from './sims/hydrostatics.js';
import { thermalExpansionSim } from './sims/thermalExpansion.js';
import { calorimetrySim } from './sims/calorimetry.js';
import { gasesSim } from './sims/gases.js';
import { heatEngineSim } from './sims/heatEngine.js';
import { planeMirrorsSim } from './sims/planeMirrors.js';
import { opticsSim } from './sims/optics.js';
import { refractionSim } from './sims/refraction.js';
import { humanEyeSim } from './sims/humanEye.js';
import { mhsSim } from './sims/mhs.js';
import { wavesSim } from './sims/waves.js';
import { acousticsSim } from './sims/acoustics.js';
import { matterScaleSim } from './sims/matterScale.js';
import { electrostatics3dSim } from './sims/electrostatics3d.js';
import { electricFieldSim } from './sims/electricField.js';
import { circuitsSim } from './sims/circuits.js';
import { magneticForceSim } from './sims/magneticForce.js';
import { inductionSim } from './sims/induction.js';
import { emWave3dSim } from './sims/emWave3d.js';
import { relativity3dSim } from './sims/relativity3d.js';
import { photoelectricSim } from './sims/photoelectric.js';
import { radioactivity3dSim } from './sims/radioactivity3d.js';
import { createLayerSystem, bindLayersPanel } from './layers.js';
import { initPeriodicTable } from './periodic.js';

// Ordered cleanly by High School Year (1º -> 2º -> 3º)
const SIMS = [
  projectileSim,
  inclinedPlaneSim,
  energySim,
  gravity3dSim,
  hydrostaticsSim,
  thermalExpansionSim,
  calorimetrySim,
  gasesSim,
  heatEngineSim,
  planeMirrorsSim,
  opticsSim,
  refractionSim,
  humanEyeSim,
  mhsSim,
  wavesSim,
  acousticsSim,
  matterScaleSim,
  electrostatics3dSim,
  electricFieldSim,
  circuitsSim,
  magneticForceSim,
  inductionSim,
  emWave3dSim,
  relativity3dSim,
  photoelectricSim,
  radioactivity3dSim,
];

const SIM_META = {
  'projectile':        { icon: '🎯', is3D: false },
  'inclined-plane':    { icon: '📐', is3D: false },
  'energy':            { icon: '🎢', is3D: false },
  'gravity-3d':        { icon: '🪐', is3D: true },
  'hydrostatics':      { icon: '🌊', is3D: false },
  'thermal-expansion': { icon: '🌡️', is3D: false },
  'calorimetry':       { icon: '🧊', is3D: false },
  'gases':             { icon: '🔥', is3D: false },
  'heat-engine':       { icon: '⚙️', is3D: false },
  'plane-mirrors':     { icon: '🪞', is3D: false },
  'optics':            { icon: '🔍', is3D: false },
  'refraction':        { icon: '🌈', is3D: false },
  'human-eye':         { icon: '👁️', is3D: false },
  'mhs':               { icon: '⏱️', is3D: false },
  'waves':             { icon: '〰️', is3D: false },
  'acoustics':         { icon: '🔊', is3D: false },
  'matter-scale':      { icon: '⚛️', is3D: true },
  'electrostatics-3d': { icon: '⚡', is3D: true },
  'electric-field':    { icon: '🧲', is3D: false },
  'circuits':          { icon: '💡', is3D: false },
  'magnetic-force':    { icon: '🌌', is3D: true },
  'induction':         { icon: '🔋', is3D: false },
  'em-wave-3d':        { icon: '📡', is3D: true },
  'relativity-3d':     { icon: '🚀', is3D: true },
  'photoelectric':     { icon: '✨', is3D: false },
  'radioactivity-3d':  { icon: '☢️', is3D: true },
};

const YEAR_GROUPS = {
  1: '1º Ano • Mecânica',
  2: '2º Ano • Termo, Óptica & Ondas',
  3: '3º Ano • Eletromagnetismo & Moderna',
};

const $ = (id) => document.getElementById(id);
const simListEl = $('sim-list');
const searchEl = $('sim-search');
const workspaceEl = $('workspace');
const badgeEl = $('sim-badge');
const tag3dEl = $('sim-tag-3d');
const titleEl = $('sim-title');
const descEl = $('sim-desc');
const actionsEl = $('sim-actions');
const controlsEl = $('sim-controls');
const telemetryEl = $('sim-telemetry');
const themeBtn = $('btn-theme');
const presentBtn = $('btn-present');
const sidebarBtn = $('btn-sidebar');
const sidebarCloseBtn = $('btn-sidebar-close');
const periodicBtn = $('btn-periodic');
const canvasWrapEl = $('canvas-wrap');
const hintTextEl = $('canvas-hint-text');
const shareBtn = $('btn-share');
const snapshotBtn = $('btn-snapshot');
const fullscreenBtn = $('btn-fullscreen');
const infoPopEl = $('info-pop');
const canvas = $('sim-canvas');

// O simulador recebe um ctx "proxy": ele permite atenuar/ocultar elementos por cor (aba Camadas)
const layerSys = createLayerSystem();
const ctx = layerSys.wrap(canvas.getContext('2d'));
const layersUI = bindLayersPanel($('layers-list'), $('layers-badge'), $('btn-layers-reset'), layerSys);

const store = {
  get(k) { try { return localStorage.getItem(`fisicalab-${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`fisicalab-${k}`, v); } catch { /* ignore */ } },
};

let currentYear = 'all';
let searchQuery = '';
const initialHashId = location.hash ? location.hash.slice(1) : '';
let activeSimId = SIMS.some((s) => s.id === initialHashId) ? initialHashId : 'matter-scale';
let activeInstance = null;
let lastTime = performance.now();
let frameCount = 0;
const collapsedGroups = new Set((store.get('groups-collapsed') || '').split(',').filter(Boolean));

const normText = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function updateTabCounts() {
  const tips = {
    all: `Todos os ${SIMS.length} simuladores`,
    '1': `1º Ano • Mecânica (${SIMS.filter((s) => s.year === 1).length})`,
    '2': `2º Ano • Termo, Óptica & Ondas (${SIMS.filter((s) => s.year === 2).length})`,
    '3': `3º Ano • Eletro & Moderna (${SIMS.filter((s) => s.year === 3).length})`,
  };
  document.querySelectorAll('.year-tab').forEach((tab) => {
    if (tips[tab.dataset.year]) tab.dataset.tip = tips[tab.dataset.year];
  });
}

function getFilteredSims() {
  const q = normText(searchQuery.trim());
  return SIMS.filter((s) => {
    if (currentYear !== 'all' && String(s.year) !== currentYear) return false;
    if (!q) return true;
    const hay = normText(`${s.title} ${s.cap} ${s.yearLabel} ${s.desc}`);
    return hay.includes(q);
  });
}

function renderSidebar() {
  simListEl.innerHTML = '';
  const filtered = getFilteredSims();

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-search';
    empty.textContent = `Nenhum simulador encontrado para "${searchQuery}".`;
    simListEl.appendChild(empty);
    return;
  }

  const searching = searchQuery.trim().length > 0;
  for (const year of [1, 2, 3]) {
    const sims = filtered.filter((s) => s.year === year);
    if (!sims.length) continue;

    const group = document.createElement('section');
    group.className = 'sim-group';
    group.dataset.yearAccent = String(year);
    const collapsed = !searching && collapsedGroups.has(String(year));
    if (collapsed) group.classList.add('collapsed');

    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'sim-group-head';
    head.setAttribute('aria-expanded', String(!collapsed));
    head.innerHTML = `<span class="chev" aria-hidden="true">▾</span><span class="sim-group-title">${YEAR_GROUPS[year]}</span><span class="sim-group-count">${sims.length}</span>`;
    head.onclick = () => {
      const now = group.classList.toggle('collapsed');
      head.setAttribute('aria-expanded', String(!now));
      if (now) collapsedGroups.add(String(year)); else collapsedGroups.delete(String(year));
      store.set('groups-collapsed', Array.from(collapsedGroups).join(','));
    };

    const body = document.createElement('div');
    body.className = 'sim-group-body';
    const inner = document.createElement('div');
    inner.className = 'sim-group-inner';

    for (const sim of sims) {
      const meta = SIM_META[sim.id] || { icon: '🔬', is3D: false };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sim-card ${sim.id === activeSimId ? 'active' : ''}`;
      btn.dataset.yearAccent = String(sim.year);
      btn.title = `${sim.cap} — ${sim.desc}`;
      btn.innerHTML = `
        <span class="card-icon" aria-hidden="true">${meta.icon}</span>
        <span class="card-content">
          <span class="card-title">${sim.title}</span>
        </span>
        ${meta.is3D ? '<span class="tag-3d">3D</span>' : ''}
      `;
      btn.onclick = () => selectSim(sim.id);
      inner.appendChild(btn);
    }
    body.appendChild(inner);
    group.append(head, body);
    simListEl.appendChild(group);
  }
}

// Fórmulas ficam dobráveis (<details>) e recolhidas por padrão para manter a tela limpa
function foldFormulaBoxes() {
  const open = store.get('formula-open') === '1';
  controlsEl.querySelectorAll('.formula-box').forEach((box) => {
    const d = document.createElement('details');
    d.className = 'fold';
    d.open = open;
    const s = document.createElement('summary');
    s.innerHTML = '<span class="chev" aria-hidden="true">▾</span> Fórmulas';
    box.replaceWith(d);
    d.append(s, box);
    d.addEventListener('toggle', () => store.set('formula-open', d.open ? '1' : '0'));
  });
}

function selectSim(id) {
  const sim = SIMS.find((s) => s.id === id);
  if (!sim) return;

  if (activeInstance && typeof activeInstance.destroy === 'function') {
    try { activeInstance.destroy(); } catch (err) { console.error(err); }
  }
  activeInstance = null;
  activeSimId = id;
  workspaceEl.dataset.yearAccent = String(sim.year);
  document.title = `${sim.title} — FísicaLab 3D`;
  try { history.replaceState(null, '', `#${id}`); } catch { /* ignore */ }
  renderSidebar();

  const activeCard = simListEl.querySelector('.sim-card.active');
  if (activeCard) activeCard.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  const meta = SIM_META[sim.id] || { icon: '🔬', is3D: false };
  badgeEl.textContent = `${sim.year}º Ano`;
  badgeEl.title = sim.yearLabel;
  tag3dEl.classList.toggle('hidden', !meta.is3D);
  hintTextEl.textContent = meta.is3D ? '3D interativo • arraste para girar' : 'Interativo • arraste no canvas';
  titleEl.textContent = sim.title;
  descEl.textContent = sim.desc;
  actionsEl.innerHTML = '';
  controlsEl.innerHTML = '';
  telemetryEl.innerHTML = '';

  // Subtle entrance micro-animation on switch
  controlsEl.classList.remove('sim-enter');
  void controlsEl.offsetWidth;
  controlsEl.classList.add('sim-enter');

  layerSys.reset();
  try {
    activeInstance = sim.init({ canvas, ctx, controlsEl, actionsEl, telemetryEl });
    foldFormulaBoxes();
  } catch (err) {
    console.error('Erro ao iniciar simulador:', id, err);
    activeInstance = null;
    controlsEl.innerHTML = `<div class="info-box">⚠️ Erro ao carregar este simulador: ${err.message}</div>`;
  }
  layersUI.refresh(true);
}

/* ---------- Painéis recolhíveis ---------- */
document.querySelectorAll('[data-collapsible]').forEach((panel) => {
  const btn = panel.querySelector('.panel-toggle');
  const saved = store.get(`collapsed-${panel.id}`);
  const startCollapsed = saved !== null ? saved === '1' : panel.dataset.defaultCollapsed === '1';
  if (startCollapsed) panel.classList.add('collapsed');
  const sync = () => btn.setAttribute('aria-expanded', String(!panel.classList.contains('collapsed')));
  sync();
  btn.addEventListener('click', () => {
    panel.classList.toggle('collapsed');
    sync();
    store.set(`collapsed-${panel.id}`, panel.classList.contains('collapsed') ? '1' : '0');
  });
});

/* ---------- Catálogo recolhível ---------- */
function setSidebarCollapsed(on) {
  document.body.classList.toggle('sidebar-collapsed', on);
  sidebarBtn.classList.toggle('active', !on);
  store.set('sidebar-collapsed', on ? '1' : '0');
}
setSidebarCollapsed(store.get('sidebar-collapsed') === '1');
sidebarBtn.addEventListener('click', () => setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed')));
sidebarCloseBtn.addEventListener('click', () => setSidebarCollapsed(true));

/* ---------- Balões de informação (ⓘ) ---------- */
const HELP = {
  sim: (sim) => `
    <h4>Como usar este simulador</h4>
    <p>${sim.desc}</p>
    <ul>
      <li><b>Arraste</b> os objetos diretamente no desenho (setas, cargas, lentes, fontes…).</li>
      <li>Use os <b>controles</b> à direita para ajustar os parâmetros.</li>
      <li>Clique no <b>título de qualquer painel</b> para recolhê-lo e ganhar espaço.</li>
      <li>Na aba <b>Camadas</b> você atenua ou oculta elementos da simulação.</li>
      <li>Consulte a <b>Tabela Periódica</b> a qualquer momento (botão no topo ou tecla <kbd>T</kbd>).</li>
    </ul>`,
  controls: () => `
    <h4>Painel de controles</h4>
    <ul>
      <li>Deslize os <b>sliders</b> para variar grandezas; os botões alternam modos.</li>
      <li>O bloco <b>Fórmulas e dicas</b> pode ser recolhido clicando nele.</li>
      <li><kbd>Espaço</kbd> pausa/continua quando houver botão de pausa.</li>
    </ul>`,
  telemetry: () => `
    <h4>Telemetria ao vivo</h4>
    <p>Mostra os valores calculados em tempo real a partir do que você está vendo no desenho. Recolha o painel se quiser mais área de tela.</p>`,
  layers: () => `
    <h4>Camadas (modo avançado)</h4>
    <p>Cada grupo de cor do simulador vira uma camada:</p>
    <ul>
      <li>Arraste o <b>slider</b> para reduzir a opacidade aos poucos.</li>
      <li>Em <b>0%</b> (ou no botão 👁) o elemento some por completo.</li>
      <li>Passe o mouse sobre uma camada para <b>destacá-la</b> das demais.</li>
      <li><b>Restaurar</b> devolve tudo ao normal. Trocar de simulador também reinicia as camadas.</li>
    </ul>
    <p class="muted">Dica: oculte vetores ou rótulos para fazer perguntas aos alunos antes de revelar a resposta.</p>`,
  sidebar: () => `
    <h4>Catálogo</h4>
    <ul>
      <li>Os grupos por série são <b>recolhíveis</b> (clique no título do grupo).</li>
      <li>Busque por tema, capítulo ou lei; <kbd>/</kbd> foca a busca.</li>
      <li><kbd>Alt</kbd> + <kbd>←</kbd>/<kbd>→</kbd> troca de simulador.</li>
      <li>O botão <b>«</b> (ou ☰ no topo) recolhe todo o catálogo.</li>
    </ul>`,
  periodic: () => `
    <h4>Tabela Periódica 3D</h4>
    <ul>
      <li><b>Passe o mouse</b> para pré-visualizar e <b>clique</b> em qualquer elemento para focar o átomo em 3D (arraste para girar!).</li>
      <li>Veja <b>prótons (p⁺)</b>, <b>nêutrons (n⁰)</b>, <b>elétrons (e⁻)</b> e camadas eletrônicas em tempo real.</li>
      <li>Use <b>Zoom neste átomo</b> para abrir o elemento direto no simulador de Escalas da Matéria.</li>
    </ul>`,
  shortcuts: () => `
    <h4>Atalhos de teclado</h4>
    <ul>
      <li><kbd>Espaço</kbd> Pausar / continuar simulação</li>
      <li><kbd>T</kbd> Abrir / fechar Tabela Periódica 3D</li>
      <li><kbd>F</kbd> Modo Apresentação (tela limpa)</li>
      <li><kbd>/</kbd> Buscar simulador</li>
      <li><kbd>Alt</kbd> + <kbd>←</kbd>/<kbd>→</kbd> Trocar simulador</li>
      <li><kbd>Esc</kbd> Fechar balões, tabela ou apresentação</li>
    </ul>`,
};

let infoAnchor = null;
function hideInfo() {
  infoPopEl.classList.add('hidden');
  infoAnchor = null;
}
function showInfo(btn) {
  const fn = HELP[btn.dataset.info];
  if (!fn) return;
  const sim = SIMS.find((s) => s.id === activeSimId) || SIMS[0];
  infoPopEl.innerHTML = fn(sim);
  infoPopEl.classList.remove('hidden');
  const r = btn.getBoundingClientRect();
  const w = Math.min(340, window.innerWidth - 24);
  infoPopEl.style.width = `${w}px`;
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(12, Math.min(window.innerWidth - w - 12, left));
  let top = r.bottom + 10;
  const h = infoPopEl.offsetHeight;
  if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 10);
  infoPopEl.style.left = `${left}px`;
  infoPopEl.style.top = `${top}px`;
  infoAnchor = btn;
}
document.addEventListener('click', (e) => {
  const dot = e.target.closest?.('.info-dot');
  if (dot) {
    if (infoAnchor === dot) hideInfo(); else showInfo(dot);
    return;
  }
  if (!e.target.closest?.('#info-pop')) hideInfo();
});
window.addEventListener('resize', hideInfo);

/* ---------- Tabela periódica ---------- */
const periodic = initPeriodicTable({
  openBtn: periodicBtn,
  onZoomAtom: (el) => {
    window.__fisicaLabFocusAtom = el;
    if (activeSimId !== 'matter-scale') selectSim('matter-scale');
    else window.dispatchEvent(new CustomEvent('fisicalab:focus-atom', { detail: el }));
  },
});

// Theme toggle (Dark Lab <-> Light Projector) persisted in localStorage
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('fisicalab-theme', theme); } catch { /* ignore */ }
  const isLight = theme === 'light';
  themeBtn.querySelector('.icon-sun')?.classList.toggle('hidden', isLight);
  themeBtn.querySelector('.icon-moon')?.classList.toggle('hidden', !isLight);
  themeBtn.dataset.tip = isLight ? 'Voltar ao tema escuro' : 'Tema Projetor (claro)';
  themeBtn.classList.toggle('active', isLight);
}

const savedTheme = (() => { try { return localStorage.getItem('fisicalab-theme'); } catch { return null; } })();
applyTheme(savedTheme === 'light' ? 'light' : 'dark');

themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(next);
});

// Presentation Mode (hides sidebar + topbar)
function setPresentationMode(on) {
  document.body.classList.toggle('presentation-mode', on);
  presentBtn.classList.toggle('active', on);
  presentBtn.dataset.tip = on ? 'Sair da Apresentação (Esc)' : 'Modo Apresentação (F)';
}

presentBtn.addEventListener('click', () => {
  const next = !document.body.classList.contains('presentation-mode');
  setPresentationMode(next);
});

// Share Direct Link (#hash) for WhatsApp / Google Classroom
shareBtn.addEventListener('click', () => {
  const url = location.href;
  navigator.clipboard?.writeText(url).catch(() => {});
  const orig = shareBtn.dataset.tip;
  shareBtn.dataset.tip = 'Link copiado!';
  shareBtn.classList.add('active');
  setTimeout(() => { shareBtn.dataset.tip = orig; shareBtn.classList.remove('active'); }, 1500);
});

// Canvas Snapshot PNG download (for classroom slides / exams)
snapshotBtn.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `fisicalab-${activeSimId}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

// Native Fullscreen on Canvas Wrap
fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    canvasWrapEl.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

document.addEventListener('fullscreenchange', () => {
  const fs = !!document.fullscreenElement;
  fullscreenBtn.classList.toggle('active', fs);
  fullscreenBtn.dataset.tip = fs ? 'Sair da tela cheia' : 'Tela cheia';
});

window.addEventListener('hashchange', () => {
  const targetId = location.hash ? location.hash.slice(1) : '';
  if (targetId && targetId !== activeSimId && SIMS.some((s) => s.id === targetId)) {
    selectSim(targetId);
  }
});

// Classroom Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  const tag = e.target?.tagName;
  const inInput = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';

  if (e.key === 'Escape') {
    hideInfo();
    if (document.body.classList.contains('presentation-mode')) setPresentationMode(false);
    if (inInput) e.target.blur();
    return;
  }
  if (inInput || e.ctrlKey || e.metaKey) return;

  if (e.key === '/') {
    e.preventDefault();
    searchEl.focus();
  } else if (e.key === 'f' || e.key === 'F') {
    setPresentationMode(!document.body.classList.contains('presentation-mode'));
  } else if (e.key === 't' || e.key === 'T') {
    periodic.toggle();
  } else if (e.key === ' ') {
    if (periodic.isOpen()) return;
    const pauseCandidate = Array.from(actionsEl.querySelectorAll('button')).find((b) => /pausar|continuar/i.test(b.textContent));
    if (pauseCandidate) {
      e.preventDefault();
      pauseCandidate.click();
    }
  } else if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    e.preventDefault();
    const list = getFilteredSims();
    const idx = list.findIndex((s) => s.id === activeSimId);
    if (idx >= 0 && list.length > 1) {
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
      selectSim(list[nextIdx].id);
    }
  }
});

searchEl.addEventListener('input', () => {
  searchQuery = searchEl.value;
  renderSidebar();
});

document.querySelectorAll('.year-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.year-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    currentYear = tab.dataset.year;
    const filtered = getFilteredSims();
    if (!filtered.some((s) => s.id === activeSimId) && filtered.length > 0) {
      selectSim(filtered[0].id);
    } else {
      renderSidebar();
    }
  });
});

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  layerSys.tick();
  frameCount++;
  if (activeInstance) {
    try {
      activeInstance.update(dt);
      activeInstance.draw();
    } catch (err) {
      console.error('Erro no loop do simulador:', activeSimId, err);
      activeInstance = null;
    }
  }
  if (frameCount % 20 === 0) layersUI.refresh();
  requestAnimationFrame(loop);
}

updateTabCounts();
renderSidebar();
selectSim(activeSimId);
requestAnimationFrame(loop);
