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

const simListEl = document.getElementById('sim-list');
const searchEl = document.getElementById('sim-search');
const workspaceEl = document.getElementById('workspace');
const badgeEl = document.getElementById('sim-badge');
const tag3dEl = document.getElementById('sim-tag-3d');
const titleEl = document.getElementById('sim-title');
const descEl = document.getElementById('sim-desc');
const actionsEl = document.getElementById('sim-actions');
const controlsEl = document.getElementById('sim-controls');
const telemetryEl = document.getElementById('sim-telemetry');
const themeBtn = document.getElementById('btn-theme');
const presentBtn = document.getElementById('btn-present');
const canvasWrapEl = document.getElementById('canvas-wrap');
const hintTextEl = document.getElementById('canvas-hint-text');
const shareBtn = document.getElementById('btn-share');
const snapshotBtn = document.getElementById('btn-snapshot');
const fullscreenBtn = document.getElementById('btn-fullscreen');
const canvas = document.getElementById('sim-canvas');
const ctx = canvas.getContext('2d');

let currentYear = 'all';
let searchQuery = '';
const initialHashId = location.hash ? location.hash.slice(1) : '';
let activeSimId = SIMS.some((s) => s.id === initialHashId) ? initialHashId : 'matter-scale';
let activeInstance = null;
let lastTime = performance.now();

const normText = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function updateTabCounts() {
  const labels = {
    all: `Todos (${SIMS.length})`,
    '1': `1º Ano • Mecânica (${SIMS.filter((s) => s.year === 1).length})`,
    '2': `2º Ano • Termo, Óptica & Ondas (${SIMS.filter((s) => s.year === 2).length})`,
    '3': `3º Ano • Eletro & Moderna (${SIMS.filter((s) => s.year === 3).length})`,
  };
  document.querySelectorAll('.year-tab').forEach((tab) => {
    if (labels[tab.dataset.year]) tab.textContent = labels[tab.dataset.year];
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

  for (const sim of filtered) {
    const meta = SIM_META[sim.id] || { icon: '🔬', is3D: false };
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sim-card ${sim.id === activeSimId ? 'active' : ''}`;
    btn.dataset.yearAccent = String(sim.year);
    btn.innerHTML = `
      <span class="card-icon" aria-hidden="true">${meta.icon}</span>
      <span class="card-content">
        <span class="card-top">
          <span class="card-year">${sim.yearLabel}</span>
          ${meta.is3D ? '<span class="tag-3d">3D</span>' : ''}
        </span>
        <span class="card-title">${sim.title}</span>
        <span class="card-cap">${sim.cap}</span>
      </span>
    `;
    btn.onclick = () => selectSim(sim.id);
    simListEl.appendChild(btn);
  }
}

function selectSim(id) {
  const sim = SIMS.find((s) => s.id === id);
  if (!sim) return;

  if (activeInstance && typeof activeInstance.destroy === 'function') {
    activeInstance.destroy();
  }
  activeSimId = id;
  workspaceEl.dataset.yearAccent = String(sim.year);
  document.title = `${sim.title} — FísicaLab 3D`;
  try { history.replaceState(null, '', `#${id}`); } catch {}
  renderSidebar();

  const activeCard = simListEl.querySelector('.sim-card.active');
  if (activeCard) activeCard.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  const meta = SIM_META[sim.id] || { icon: '🔬', is3D: false };
  badgeEl.textContent = `${meta.icon} ${sim.yearLabel}`;
  tag3dEl.classList.toggle('hidden', !meta.is3D);
  hintTextEl.textContent = meta.is3D
    ? '🌀 Arraste para girar em 3D • Interaja direto no laboratório (Espaço = pausar)'
    : '🖱️ Arraste e clique nos objetos no canvas (Espaço = pausar • F = apresentação)';
  titleEl.textContent = sim.title;
  descEl.textContent = sim.desc;
  actionsEl.innerHTML = '';
  controlsEl.innerHTML = '';
  telemetryEl.innerHTML = '';

  // Subtle entrance micro-animation on switch
  controlsEl.classList.remove('sim-enter');
  void controlsEl.offsetWidth;
  controlsEl.classList.add('sim-enter');

  try {
    activeInstance = sim.init({ canvas, ctx, controlsEl, actionsEl, telemetryEl });
  } catch (err) {
    console.error('Erro ao iniciar simulador:', id, err);
    activeInstance = null;
    controlsEl.innerHTML = `<div class="info-box">⚠️ Erro ao carregar este simulador: ${err.message}</div>`;
  }
}

// Theme toggle (Dark Lab <-> Light Projector) persisted in localStorage
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('fisicalab-theme', theme); } catch {}
  const isLight = theme === 'light';
  themeBtn.querySelector('.tool-icon').textContent = isLight ? '🌙' : '☀️';
  themeBtn.querySelector('.tool-label').textContent = isLight ? 'Escuro' : 'Projetor';
  themeBtn.classList.toggle('active', isLight);
}

const savedTheme = (() => { try { return localStorage.getItem('fisicalab-theme'); } catch { return null; } })();
applyTheme(savedTheme === 'light' ? 'light' : 'dark');

themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(next);
});

// Presentation Mode (hides sidebar + optional fullscreen)
function setPresentationMode(on) {
  document.body.classList.toggle('presentation-mode', on);
  presentBtn.classList.toggle('active', on);
  presentBtn.querySelector('.tool-label').textContent = on ? 'Sair' : 'Apresentação';
}

presentBtn.addEventListener('click', () => {
  const next = !document.body.classList.contains('presentation-mode');
  setPresentationMode(next);
});

// Share Direct Link (#hash) for WhatsApp / Google Classroom
shareBtn.addEventListener('click', () => {
  const url = location.href;
  navigator.clipboard?.writeText(url).catch(() => {});
  const orig = shareBtn.textContent;
  shareBtn.textContent = '✅ Copiado!';
  setTimeout(() => { shareBtn.textContent = orig; }, 1500);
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
  fullscreenBtn.textContent = document.fullscreenElement ? '✕ Sair' : '⛶ Tela Cheia';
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
    if (document.body.classList.contains('presentation-mode')) setPresentationMode(false);
    if (inInput) e.target.blur();
    return;
  }
  if (inInput) return;

  if (e.key === '/') {
    e.preventDefault();
    searchEl.focus();
  } else if (e.key === 'f' || e.key === 'F') {
    setPresentationMode(!document.body.classList.contains('presentation-mode'));
  } else if (e.key === ' ') {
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
  if (activeInstance) {
    try {
      activeInstance.update(dt);
      activeInstance.draw();
    } catch (err) {
      console.error('Erro no loop do simulador:', activeSimId, err);
      activeInstance = null;
    }
  }
  requestAnimationFrame(loop);
}

updateTabCounts();
renderSidebar();
selectSim(activeSimId);
requestAnimationFrame(loop);
