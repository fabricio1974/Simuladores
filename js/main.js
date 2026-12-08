import { matterScaleSim } from './sims/matterScale.js';
import { electrostatics3dSim } from './sims/electrostatics3d.js';
import { electricFieldSim } from './sims/electricField.js';
import { circuitsSim } from './sims/circuits.js';
import { magneticForceSim } from './sims/magneticForce.js';
import { inductionSim } from './sims/induction.js';
import { photoelectricSim } from './sims/photoelectric.js';
import { relativity3dSim } from './sims/relativity3d.js';
import { radioactivity3dSim } from './sims/radioactivity3d.js';
import { projectileSim } from './sims/projectile.js';
import { energySim } from './sims/energy.js';
import { gasesSim } from './sims/gases.js';
import { opticsSim } from './sims/optics.js';

const SIMS = [
  matterScaleSim,
  electrostatics3dSim,
  electricFieldSim,
  circuitsSim,
  magneticForceSim,
  inductionSim,
  photoelectricSim,
  relativity3dSim,
  radioactivity3dSim,
  projectileSim,
  energySim,
  gasesSim,
  opticsSim,
];

const simListEl = document.getElementById('sim-list');
const badgeEl = document.getElementById('sim-badge');
const titleEl = document.getElementById('sim-title');
const descEl = document.getElementById('sim-desc');
const actionsEl = document.getElementById('sim-actions');
const controlsEl = document.getElementById('sim-controls');
const telemetryEl = document.getElementById('sim-telemetry');
const canvas = document.getElementById('sim-canvas');
const ctx = canvas.getContext('2d');

let currentYear = '3';
let activeSimId = SIMS[0].id;
let activeInstance = null;
let rafId = null;
let lastTime = performance.now();

function getFilteredSims() {
  return currentYear === 'all'
    ? SIMS
    : SIMS.filter((s) => String(s.year) === currentYear);
}

function renderSidebar() {
  simListEl.innerHTML = '';
  const filtered = getFilteredSims();

  for (const sim of filtered) {
    const btn = document.createElement('button');
    btn.className = `sim-card ${sim.id === activeSimId ? 'active' : ''}`;
    btn.innerHTML = `
      <span class="card-year">${sim.yearLabel}</span>
      <span class="card-title">${sim.title}</span>
      <span class="card-cap">${sim.cap}</span>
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
  renderSidebar();

  badgeEl.textContent = sim.yearLabel;
  titleEl.textContent = sim.title;
  descEl.textContent = sim.desc;
  actionsEl.innerHTML = '';
  controlsEl.innerHTML = '';
  telemetryEl.innerHTML = '';

  activeInstance = sim.init({ canvas, ctx, controlsEl, actionsEl, telemetryEl });
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (activeInstance) {
    activeInstance.update(dt);
    activeInstance.draw();
  }
  rafId = requestAnimationFrame(loop);
}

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

renderSidebar();
selectSim(SIMS[0].id);
rafId = requestAnimationFrame(loop);
