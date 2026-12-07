import { addSlider, addSelect, addCheckbox, addButtonGroup, addInfoBox, setTelemetry, drawArrow } from '../ui.js';

const ELEMENTS = {
  Cu: {
    symbol: 'Cu', name: 'Cobre', Z: 29, N: 34, A: 63,
    shells: [2, 8, 18, 1],
    type: 'Condutor Metálico (FCC)',
    color: '#d97745', shine: '#f5b084',
    latticeType: 'fcc', latticeA: '0,361 nm',
    density: '8,96 g/cm³',
    freeElectrons: true,
    descMacro: 'Fio metálico de cobre puro usado em instalações elétricas pela alta densidade de elétrons livres.',
  },
  Au: {
    symbol: 'Au', name: 'Ouro', Z: 79, N: 118, A: 197,
    shells: [2, 8, 18, 32, 18, 1],
    type: 'Metal Nobre (FCC)',
    color: '#eab308', shine: '#fef08a',
    latticeType: 'fcc', latticeA: '0,408 nm',
    density: '19,3 g/cm³',
    freeElectrons: true,
    descMacro: 'Lâmina finíssima de ouro — usada por Rutherford (1911) para descobrir o núcleo atômico.',
  },
  C: {
    symbol: 'C', name: 'Carbono (Grafite)', Z: 6, N: 6, A: 12,
    shells: [2, 4],
    type: 'Semimetal / Rede Hexagonal',
    color: '#64748b', shine: '#cbd5e1',
    latticeType: 'hex', latticeA: '0,246 nm',
    density: '2,26 g/cm³',
    freeElectrons: true,
    descMacro: 'Folhas hexagonais de carbono (grafeno empilhado), base da química orgânica e condutor bidimensional.',
  },
  Si: {
    symbol: 'Si', name: 'Silício', Z: 14, N: 14, A: 28,
    shells: [2, 8, 4],
    type: 'Semicondutor (Cúbica Diamante)',
    color: '#475569', shine: '#93c5fd',
    latticeType: 'diamond', latticeA: '0,543 nm',
    density: '2,33 g/cm³',
    freeElectrons: false,
    descMacro: 'Cristal semicondutor com ligações covalentes, base de microchips e painéis solares (efeito fotoelétrico).',
  },
  H: {
    symbol: 'H', name: 'Hidrogênio', Z: 1, N: 0, A: 1,
    shells: [1],
    type: 'Gás Molecular (H₂)',
    color: '#38bdf8', shine: '#bae6fd',
    latticeType: 'gas', latticeA: '0,074 nm (H–H)',
    density: '0,09 kg/m³',
    freeElectrons: false,
    descMacro: 'Elemento mais simples e abundante do Universo: 1 próton no núcleo e 1 elétron na eletrosfera.',
  },
};

const SCALE_LEVELS = [
  {
    id: 'macro', label: '1. Macro (10⁻² m)', exp: -2.0, min: -2.0, max: -3.8,
    title: 'Escala Macroscópica',
    force: 'Eletromagnética (coesão) + Gravidade',
    energy: '~0,025 eV (térmica ambiente)',
    analogy: 'Objetos visíveis a olho nu: fios, moedas e lâminas.',
    physics: 'A matéria parece contínua e homogênea. Propriedades como resistência elétrica, massa específica e brilho emergem da estrutura microscópica.',
  },
  {
    id: 'grains', label: '2. Grãos (10⁻⁵ m)', exp: -5.0, min: -3.8, max: -7.0,
    title: 'Escala Microscópica (Grãos Cristalinos)',
    force: 'Eletromagnética (ligações químicas)',
    energy: '~0,1 – 1 eV',
    analogy: 'Comparável à espessura de um fio de cabelo (~70 μm) ou uma célula.',
    physics: 'Metais reais são policristalinos: formados por domínios (grãos). Contornos de grão espalham elétrons e aumentam a resistividade (2ª Lei de Ohm).',
  },
  {
    id: 'lattice', label: '3. Rede (10⁻⁹ m)', exp: -8.8, min: -7.0, max: -9.6,
    title: 'Escala Nanométrica (Rede Cristalina)',
    force: 'Eletromagnética (ligações metálicas/covalentes)',
    energy: '~1 – 10 eV',
    analogy: 'Largura da dupla hélice do DNA (~2 nm) e transistores modernos.',
    physics: 'Íons vibram ao redor de posições fixas (agitação térmica). Em condutores, elétrons de valência formam um "mar de elétrons" que gera corrente sob campo E⃗.',
  },
  {
    id: 'atom', label: '4. Átomo (10⁻¹⁰ m)', exp: -10.2, min: -9.6, max: -11.4,
    title: 'Escala Atômica (Eletrosfera)',
    force: 'Eletromagnética (Atração de Coulomb)',
    energy: '~10 eV – 10 keV',
    analogy: '1 Ångström (10⁻¹⁰ m): cabem ~10 milhões de átomos lado a lado em 1 mm.',
    physics: 'Elétrons ocupam níveis quantizados de energia (Bohr) ou nuvens de probabilidade (Quântica). Saltos entre níveis emitem ou absorvem fótons (ΔE = h·f).',
  },
  {
    id: 'void', label: '5. Vazio (10⁻¹² m)', exp: -12.3, min: -11.4, max: -13.7,
    title: 'O Grande Vazio Intra-atômico',
    force: 'Eletromagnética (Campo Nuclear)',
    energy: '~10 keV – 1 MeV',
    analogy: 'Se o átomo fosse um estádio de 100 m, o núcleo teria ~1 mm no centro!',
    physics: 'Mais de 99,9999999999% do volume do átomo é espaço vazio permeado por campos eletromagnéticos. Rutherford provou isso com partículas alfa na lâmina de ouro.',
  },
  {
    id: 'nucleus', label: '6. Núcleo (10⁻¹⁴ m)', exp: -14.5, min: -13.7, max: -15.2,
    title: 'Escala Nuclear (Prótons e Nêutrons)',
    force: 'Nuclear Forte (residual) vs. Repulsão Elétrica',
    energy: '~1 – 100 MeV',
    analogy: '100.000× menor que o átomo, mas concentra > 99,97% de toda a sua massa!',
    physics: 'Prótons (+e) se repelem eletricamente, mas a Força Nuclear Forte (curtíssimo alcance, ~2 fm) vence a repulsão e mantém prótons e nêutrons unidos (R = R₀·A¹/³).',
  },
  {
    id: 'nucleon', label: '7. Quarks (10⁻¹⁵ m)', exp: -15.8, min: -15.2, max: -16.8,
    title: 'Escala Subnuclear (Quarks e Glúons)',
    force: 'Força Forte (QCD — Carga de Cor)',
    energy: '~1 GeV',
    analogy: 'Interior de 1 único próton ou nêutron (~0,84 fm de raio).',
    physics: 'Prótons (uud) e nêutrons (udd) são compostos por 3 quarks de valência ligados por glúons. A energia dos glúons gera ~99% da massa do próton (E = mc²)!',
  },
  {
    id: 'standard', label: '8. Fundamental (10⁻¹⁸ m)', exp: -17.6, min: -16.8, max: -18.0,
    title: 'Partículas Fundamentais (Modelo Padrão)',
    force: 'Todas as 4 Forças Fundamentais (Forte, EM, Fraca, Gravidade)',
    energy: '> 100 GeV (escala do LHC)',
    analogy: 'Limite atual de resolução experimental — sem subestrutura conhecida.',
    physics: 'Quarks e léptons (como o elétron) comportam-se como excitações pontuais de campos quânticos fundamentais, interagindo via bósons mediadores (g, γ, W±, Z⁰) e Higgs.',
  },
];

function formatScale(exp) {
  const meters = Math.pow(10, exp);
  const roundedExp = exp.toFixed(1).replace('.', ',');
  let human = '';
  if (exp >= -2.5) human = `${(meters * 100).toFixed(1)} cm`;
  else if (exp >= -5.5) human = `${(meters * 1e6).toFixed(1)} μm`;
  else if (exp >= -9.3) human = `${(meters * 1e9).toFixed(2)} nm`;
  else if (exp >= -10.8) human = `${(meters * 1e10).toFixed(2)} Å`;
  else if (exp >= -13.2) human = `${(meters * 1e12).toFixed(2)} pm`;
  else if (exp >= -16.2) human = `${(meters * 1e15).toFixed(2)} fm`;
  else human = `${(meters * 1e18).toFixed(2)} am`;
  return `10^(${roundedExp}) m • ${human}`;
}

function getLevelForExp(exp) {
  for (const lv of SCALE_LEVELS) {
    if (exp <= lv.min && exp >= lv.max) return lv;
  }
  return exp > -2.0 ? SCALE_LEVELS[0] : SCALE_LEVELS[SCALE_LEVELS.length - 1];
}

function bandWeight(exp, center, halfWidth) {
  const d = Math.abs(exp - center);
  if (d >= halfWidth) return 0;
  return Math.cos((d / halfWidth) * (Math.PI / 2)) ** 1.4;
}

export const matterScaleSim = {
  id: 'matter-scale',
  year: 3,
  yearLabel: '3º Ano • Física Moderna & Eletricidade',
  cap: 'Caps. 1, 19 e 20 — Estrutura da Matéria e Partículas',
  title: 'Estrutura da Matéria: Viagem pelas Escalas',
  desc: 'Explore 16 ordens de grandeza — do fio de cobre macroscópico (10⁻² m) aos elétrons, núcleo atômico, quarks e Modelo Padrão (10⁻¹⁸ m). Use o scroll do mouse ou os controles para mergulhar na matéria.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      elementKey: 'Cu',
      logScale: -2.0,
      targetLogScale: -2.0,
      atomModel: 'quantum', // 'bohr' | 'quantum'
      nucleonType: 'proton', // 'proton' | 'neutron'
      temperature: 300, // K
      showForces: true,
      electricField: false,
      showLabels: true,
      playing: true,
      autoTour: false,
      t: 0,
      photonEvent: null, // { phase, progress, color, emitted }
      // Pre-seeded deterministic particles
      grains: [],
      nucleons: [],
      freeElectrons: [],
      gasMolecules: [],
    };

    // Deterministic seeded PRNG for stable Voronoi grains & nucleons
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Generate crystal grain seeds
    for (let i = 0; i < 24; i++) {
      state.grains.push({
        x: 0.08 + rand() * 0.84,
        y: 0.08 + rand() * 0.84,
        angle: rand() * Math.PI,
        shade: (rand() - 0.5) * 28,
      });
    }

    // Generate free electrons for lattice view
    for (let i = 0; i < 36; i++) {
      state.freeElectrons.push({
        x: rand(),
        y: rand(),
        vx: (rand() - 0.5) * 0.25,
        vy: (rand() - 0.5) * 0.25,
      });
    }

    // Generate H2 gas molecules
    for (let i = 0; i < 22; i++) {
      state.gasMolecules.push({
        x: rand(),
        y: rand(),
        vx: (rand() - 0.5) * 0.3,
        vy: (rand() - 0.5) * 0.3,
        rot: rand() * Math.PI * 2,
        vrot: (rand() - 0.5) * 3,
      });
    }

    function rebuildNucleons() {
      const el = ELEMENTS[state.elementKey];
      const total = Math.min(el.A, 48); // Visual cap for clean 3D cluster readability
      const protonsVis = el.A === 1 ? 1 : Math.max(1, Math.round((el.Z / el.A) * total));
      const list = [];
      let s = el.Z * 97 + el.A * 13;
      const r2 = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

      // Fibonacci sphere packing in layers
      for (let i = 0; i < total; i++) {
        const isProton = i < protonsVis;
        if (total === 1) {
          list.push({ x: 0, y: 0, z: 0, isProton: true, phase: 0 });
        } else {
          const frac = (i + 0.5) / total;
          const shellR = Math.cbrt(frac) * 1.0;
          const phi = Math.acos(1 - 2 * ((i * 0.6180339887) % 1));
          const theta = 2 * Math.PI * i * 0.38196601125;
          list.push({
            x: shellR * Math.sin(phi) * Math.cos(theta),
            y: shellR * Math.sin(phi) * Math.sin(theta),
            z: shellR * Math.cos(phi),
            isProton,
            phase: r2() * Math.PI * 2,
          });
        }
      }
      // Interleave protons and neutrons spatially
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(r2() * (i + 1));
        const tmp = list[i].isProton;
        list[i].isProton = list[j].isProton;
        list[j].isProton = tmp;
      }
      state.nucleons = list;
    }
    rebuildNucleons();

    // --- Action buttons ---
    const tourBtn = document.createElement('button');
    tourBtn.className = 'btn primary';
    tourBtn.textContent = '▶ Viagem Automática';
    tourBtn.onclick = () => {
      state.autoTour = !state.autoTour;
      if (state.autoTour && state.logScale <= -17.5) {
        state.logScale = -2.0;
        state.targetLogScale = -2.0;
      }
      tourBtn.textContent = state.autoTour ? '⏸ Parar Viagem' : '▶ Viagem Automática';
    };

    const photonBtn = document.createElement('button');
    photonBtn.className = 'btn';
    photonBtn.textContent = '✨ Excitar Átomo (Fóton)';
    photonBtn.onclick = () => {
      state.autoTour = false;
      tourBtn.textContent = '▶ Viagem Automática';
      if (state.targetLogScale > -9.6 || state.targetLogScale < -11.4) {
        state.targetLogScale = -10.2;
      }
      state.photonEvent = { progress: 0, excited: false, emitted: false };
    };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    actionsEl.append(tourBtn, photonBtn, pauseBtn);

    // --- Controls panel ---
    const zoomSlider = addSlider(controlsEl, {
      label: 'Escala de Zoom (10ˣ m)',
      min: -18.0, max: -2.0, step: 0.05, value: state.logScale,
      format: (v) => `10^(${v.toFixed(1)}) m`,
      onChange: (v) => {
        state.autoTour = false;
        tourBtn.textContent = '▶ Viagem Automática';
        state.targetLogScale = v;
      },
    });

    const scaleBtns = addButtonGroup(controlsEl, {
      label: 'Saltar para Escala',
      columns: 2,
      value: 'macro',
      options: SCALE_LEVELS.map((l) => ({ value: l.id, label: l.label })),
      onChange: (id) => {
        const lv = SCALE_LEVELS.find((x) => x.id === id);
        if (lv) {
          state.autoTour = false;
          tourBtn.textContent = '▶ Viagem Automática';
          state.targetLogScale = lv.exp;
        }
      },
    });

    addSelect(controlsEl, {
      label: 'Material / Elemento Químico',
      value: state.elementKey,
      options: [
        { value: 'Cu', label: 'Cobre (²⁹Cu) — Condutor Metálico' },
        { value: 'Au', label: 'Ouro (⁷⁹Au) — Lâmina de Rutherford' },
        { value: 'C', label: 'Carbono (⁶C) — Grafite / Orgânico' },
        { value: 'Si', label: 'Silício (¹⁴Si) — Semicondutor' },
        { value: 'H', label: 'Hidrogênio (¹H) — Átomo Mais Simples' },
      ],
      onChange: (v) => {
        state.elementKey = v;
        rebuildNucleons();
        refreshInfoBox();
      },
    });

    addButtonGroup(controlsEl, {
      label: 'Representação Atômica',
      columns: 2,
      value: state.atomModel,
      options: [
        { value: 'quantum', label: 'Nuvem Quântica' },
        { value: 'bohr', label: 'Camadas de Bohr' },
      ],
      onChange: (v) => { state.atomModel = v; },
    });

    addButtonGroup(controlsEl, {
      label: 'Núcleon em Foco (10⁻¹⁵ m)',
      columns: 2,
      value: state.nucleonType,
      options: [
        { value: 'proton', label: 'Próton (uud • +1e)' },
        { value: 'neutron', label: 'Nêutron (udd • 0)' },
      ],
      onChange: (v) => { state.nucleonType = v; },
    });

    addSlider(controlsEl, {
      label: 'Agitação Térmica (T)',
      min: 50, max: 900, step: 10, value: state.temperature, unit: ' K',
      onChange: (v) => { state.temperature = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar forças e interações',
      checked: state.showForces,
      onChange: (v) => { state.showForces = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Aplicar Campo Elétrico E⃗ (corrente)',
      checked: state.electricField,
      onChange: (v) => { state.electricField = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar rótulos explicativos',
      checked: state.showLabels,
      onChange: (v) => { state.showLabels = v; },
    });

    const infoBox = addInfoBox(controlsEl, '');
    let lastLevelId = '';

    function refreshInfoBox() {
      const lv = getLevelForExp(state.logScale);
      const el = ELEMENTS[state.elementKey];
      lastLevelId = lv.id;
      scaleBtns.setActive(lv.id);
      infoBox.innerHTML = `
        <h4>${lv.title}</h4>
        <p>${lv.id === 'macro' ? el.descMacro : lv.physics}</p>
        <div class="meta-row"><span>Força dominante:</span><strong>${lv.force}</strong></div>
        <div class="meta-row"><span>Energia típica:</span><strong>${lv.energy}</strong></div>
        <div class="meta-row"><span>Analogia:</span><span>${lv.analogy}</span></div>
      `;
    }
    refreshInfoBox();

    // Mouse wheel zooming on canvas
    const onWheel = (e) => {
      e.preventDefault();
      state.autoTour = false;
      tourBtn.textContent = '▶ Viagem Automática';
      const delta = e.deltaY > 0 ? 0.45 : -0.45;
      state.targetLogScale = Math.max(-18.0, Math.min(-2.0, state.targetLogScale - delta));
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });

    function update(dt) {
      if (state.playing) {
        state.t += dt;
      }

      if (state.autoTour) {
        state.targetLogScale -= dt * 0.72;
        if (state.targetLogScale <= -17.8) {
          state.targetLogScale = -17.8;
          state.autoTour = false;
          tourBtn.textContent = '▶ Viagem Automática';
        }
      }

      // Smooth zoom interpolation
      const diff = state.targetLogScale - state.logScale;
      if (Math.abs(diff) > 0.002) {
        state.logScale += diff * Math.min(1, dt * 6.5);
        zoomSlider.setDisplayValue(state.logScale);
      } else {
        state.logScale = state.targetLogScale;
      }

      const lv = getLevelForExp(state.logScale);
      if (lv.id !== lastLevelId) {
        refreshInfoBox();
      }

      // Update free electrons (lattice scale)
      if (state.playing) {
        const thermalV = Math.sqrt(state.temperature / 300);
        const drift = state.electricField && ELEMENTS[state.elementKey].freeElectrons ? 0.35 : 0;
        for (const fe of state.freeElectrons) {
          fe.x += (fe.vx * thermalV + drift) * dt;
          fe.y += fe.vy * thermalV * dt;
          if (fe.x > 1) fe.x -= 1;
          if (fe.x < 0) fe.x += 1;
          if (fe.y > 1) fe.y -= 1;
          if (fe.y < 0) fe.y += 1;
        }
        for (const m of state.gasMolecules) {
          m.x += m.vx * thermalV * dt;
          m.y += m.vy * thermalV * dt;
          m.rot += m.vrot * dt;
          if (m.x > 0.96 || m.x < 0.04) m.vx *= -1;
          if (m.y > 0.94 || m.y < 0.06) m.vy *= -1;
        }
      }

      // Photon excitation timeline
      if (state.photonEvent && state.playing) {
        state.photonEvent.progress += dt * 0.55;
        if (state.photonEvent.progress >= 1.8) {
          state.photonEvent = null;
        }
      }

      const el = ELEMENTS[state.elementKey];
      const rNucleus = 1.2 * Math.cbrt(el.A);
      setTelemetry(telemetryEl, [
        ['Escala', formatScale(state.logScale)],
        ['Elemento', `${el.name} (Z=${el.Z}, A=${el.A})`],
        ['Nível', lv.title.split(' ')[0] + ' ' + (lv.title.split(' ')[1] || '')],
        ['R núcleo', `${rNucleus.toFixed(2)} fm`],
        ['Carga elem.', 'e = 1,60×10⁻¹⁹ C'],
      ]);
    }

    // =========================================================================
    // LAYER RENDERERS
    // =========================================================================

    function drawMacroLayer(alpha, w, h, el) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const zoomFactor = Math.pow(10, (-2.0 - state.logScale) * 0.65);
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoomFactor, zoomFactor);
      ctx.translate(-w / 2, -h / 2);

      if (el.symbol === 'H') {
        // Pressurized glass cylinder of H2 gas
        const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 240);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.05)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 195, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.5)';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Swirling subtle mist
        for (let i = 0; i < 40; i++) {
          const ang = state.t * 0.4 + i * 0.6;
          const r = 30 + ((i * 37) % 150);
          ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
          ctx.beginPath();
          ctx.arc(w / 2 + Math.cos(ang) * r, h / 2 + Math.sin(ang * 1.1) * r * 0.7, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Metallic bar / wire / wafer with realistic specular sheen
        const barW = 540;
        const barH = 190;
        const bx = (w - barW) / 2;
        const by = (h - barH) / 2;

        const grad = ctx.createLinearGradient(bx, by, bx, by + barH);
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(0.22, el.color);
        grad.addColorStop(0.45, el.shine);
        grad.addColorStop(0.75, el.color);
        grad.addColorStop(1, '#0f172a');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, barW, barH, 24);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Brushed surface texture lines
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        for (let y = by + 12; y < by + barH - 10; y += 7) {
          ctx.beginPath();
          ctx.moveTo(bx + 15, y);
          ctx.lineTo(bx + barW - 15, y);
          ctx.stroke();
        }

        // Cross-section ellipse on left end
        ctx.fillStyle = el.color;
        ctx.beginPath();
        ctx.ellipse(bx + 20, h / 2, 22, barH / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = el.shine;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Target reticle pointing into the microscopic world
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (state.showLabels) {
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Amostra de ${el.name} (${el.symbol}) — ${el.type}`, w / 2, h / 2 - 122);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillText(`ρ = ${el.density}  •  Amplie o zoom para ver os grãos cristalinos`, w / 2, h / 2 + 128);
      }
      ctx.restore();
    }

    function drawGrainsLayer(alpha, w, h, el) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const zoomFactor = Math.pow(10, (-5.0 - state.logScale) * 0.45);
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoomFactor, zoomFactor);
      ctx.translate(-w / 2, -h / 2);

      if (el.symbol === 'H') {
        // Microscopic view of H2 gas cloud
        for (const m of state.gasMolecules) {
          const mx = m.x * w;
          const my = m.y * h;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.beginPath();
          ctx.arc(mx, my, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Draw stylized polycrystalline grains (polygons around seed points)
        const baseColor = el.symbol === 'Cu' ? [185, 105, 62] :
                          el.symbol === 'Au' ? [202, 160, 28] :
                          el.symbol === 'Si' ? [80, 105, 145] : [85, 95, 110];

        for (let i = 0; i < state.grains.length; i++) {
          const g = state.grains[i];
          const gx = g.x * w;
          const gy = g.y * h;
          const rad = 115;
          const sides = 6 + (i % 3);

          ctx.beginPath();
          for (let s = 0; s < sides; s++) {
            const ang = g.angle + (s / sides) * Math.PI * 2;
            const rr = rad * (0.78 + 0.25 * Math.sin(i * 3 + s * 2));
            const px = gx + Math.cos(ang) * rr;
            const py = gy + Math.sin(ang) * rr;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();

          const r = Math.max(0, Math.min(255, baseColor[0] + g.shade));
          const gr = Math.max(0, Math.min(255, baseColor[1] + g.shade));
          const b = Math.max(0, Math.min(255, baseColor[2] + g.shade));
          ctx.fillStyle = `rgba(${r},${gr},${b},0.32)`;
          ctx.fill();
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Crystal orientation hatching inside each grain
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.lineWidth = 1;
          for (let k = -120; k <= 120; k += 12) {
            const dx = Math.cos(g.angle) * 140;
            const dy = Math.sin(g.angle) * 140;
            const nx = -Math.sin(g.angle) * k;
            const ny = Math.cos(g.angle) * k;
            ctx.beginPath();
            ctx.moveTo(gx + nx - dx, gy + ny - dy);
            ctx.lineTo(gx + nx + dx, gy + ny + dy);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      if (state.showLabels) {
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          el.symbol === 'H' ? 'Gás H₂ em agitação térmica microscópica' : 'Domínios Policristalinos (Grãos e Contornos de Grão)',
          w / 2, 42
        );
      }
      ctx.restore();
    }

    function drawLatticeLayer(alpha, w, h, el) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const zoomFactor = Math.pow(10, (-8.8 - state.logScale) * 0.72);
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoomFactor, zoomFactor);
      ctx.translate(-w / 2, -h / 2);

      const vibAmp = (state.temperature / 300) * 3.8;

      if (el.latticeType === 'gas') {
        // Diatomic H2 molecules bouncing
        for (const m of state.gasMolecules) {
          const mx = m.x * w;
          const my = m.y * h;
          const dx = Math.cos(m.rot) * 11;
          const dy = Math.sin(m.rot) * 11;
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(mx - dx, my - dy);
          ctx.lineTo(mx + dx, my + dy);
          ctx.stroke();

          for (const sign of [-1, 1]) {
            const grad = ctx.createRadialGradient(mx + sign * dx - 3, my + sign * dy - 3, 2, mx + sign * dx, my + sign * dy, 12);
            grad.addColorStop(0, '#e0f2fe');
            grad.addColorStop(1, '#0284c7');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(mx + sign * dx, my + sign * dy, 11, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Crystal lattice nodes
        const spacingX = el.latticeType === 'hex' ? 76 : 74;
        const spacingY = el.latticeType === 'hex' ? 66 : 74;
        const cols = 11;
        const rows = 7;
        const startX = w / 2 - ((cols - 1) * spacingX) / 2;
        const startY = h / 2 - ((rows - 1) * spacingY) / 2;

        const pts = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const offsetX = el.latticeType === 'hex' && r % 2 === 1 ? spacingX / 2 : 0;
            const phase = r * 1.7 + c * 2.3;
            const vx = Math.sin(state.t * 8 + phase) * vibAmp;
            const vy = Math.cos(state.t * 7.3 + phase * 1.3) * vibAmp;
            const px = startX + c * spacingX + offsetX + vx;
            const py = startY + r * spacingY + vy;
            pts.push({ x: px, y: py, r, c });
          }
        }

        // Bonds
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 2;
        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
            if (d < spacingX * 1.15) {
              ctx.beginPath();
              ctx.moveTo(pts[i].x, pts[i].y);
              ctx.lineTo(pts[j].x, pts[j].y);
              ctx.stroke();
            }
          }
        }

        // Lattice ions
        for (const p of pts) {
          const grad = ctx.createRadialGradient(p.x - 5, p.y - 5, 2, p.x, p.y, 17);
          grad.addColorStop(0, el.shine);
          grad.addColorStop(0.7, el.color);
          grad.addColorStop(1, '#1e293b');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
          ctx.fill();

          if (el.freeElectrons) {
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('+', p.x, p.y);
          }
        }

        // Free conduction electron sea!
        if (el.freeElectrons) {
          for (const fe of state.freeElectrons) {
            const fx = 60 + fe.x * (w - 120);
            const fy = 40 + fe.y * (h - 80);
            ctx.fillStyle = '#38bdf8';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(fx, fy, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            if (state.electricField) {
              drawArrow(ctx, fx, fy, fx + 14, fy, 'rgba(56, 189, 248, 0.65)', 1.3);
            }
          }
        }

        if (state.electricField && state.showForces) {
          drawArrow(ctx, w - 130, 62, w - 210, 62, '#fbbf24', 3);
          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 12px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('Campo E⃗ (elétrons derivam →)', w - 170, 50);
        }
      }

      if (state.showLabels) {
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Rede Atômica de ${el.name} • Espaçamento a ≈ ${el.latticeA}`, w / 2, 34);
      }
      ctx.restore();
    }

    function drawAtomLayer(alpha, w, h, el) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const zoomFactor = Math.pow(10, (-10.2 - state.logScale) * 0.72);
      const cx = w / 2;
      const cy = h / 2;
      ctx.translate(cx, cy);
      ctx.scale(zoomFactor, zoomFactor);

      const shells = el.shells;
      const maxR = 190;
      const minR = 46;
      const shellStep = shells.length > 1 ? (maxR - minR) / (shells.length - 1) : 0;

      // Quantum probability cloud mode
      if (state.atomModel === 'quantum') {
        for (let s = shells.length - 1; s >= 0; s--) {
          const r = shells.length === 1 ? 110 : minR + s * shellStep;
          const grad = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r + 28);
          grad.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
          grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
          grad.addColorStop(0.82, 'rgba(129, 140, 248, 0.08)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, r + 28, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle 2p/3d orbital lobes for visual richness on Z > 2
        if (el.Z > 2) {
          ctx.save();
          ctx.rotate(state.t * 0.18);
          for (let k = 0; k < 2; k++) {
            ctx.rotate(Math.PI / 2);
            const lobeGrad = ctx.createRadialGradient(75, 0, 4, 75, 0, 68);
            lobeGrad.addColorStop(0, 'rgba(129, 140, 248, 0.22)');
            lobeGrad.addColorStop(1, 'rgba(129, 140, 248, 0)');
            ctx.fillStyle = lobeGrad;
            ctx.beginPath();
            ctx.ellipse(75, 0, 65, 34, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(-75, 0, 65, 34, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Draw shells and electrons
      const shellNames = ['K', 'L', 'M', 'N', 'O', 'P'];
      shells.forEach((count, sIdx) => {
        const r = shells.length === 1 ? 110 : minR + sIdx * shellStep;
        ctx.strokeStyle = state.atomModel === 'bohr' ? 'rgba(56, 189, 248, 0.38)' : 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = state.atomModel === 'bohr' ? 1.5 : 1;
        if (state.atomModel === 'quantum') ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        if (state.showLabels && state.atomModel === 'bohr') {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`${shellNames[sIdx]} (${count}e⁻)`, r + 6, -4);
        }

        // Electrons on this shell
        const speed = (1.6 / (sIdx + 1)) * (sIdx % 2 === 0 ? 1 : -1);
        for (let eIdx = 0; eIdx < count; eIdx++) {
          let er = r;
          // Photon excitation jumps the outermost electron to r + 34 temporarily
          const isExcitedElectron =
            state.photonEvent &&
            sIdx === shells.length - 1 &&
            eIdx === 0 &&
            state.photonEvent.progress > 0.5 &&
            state.photonEvent.progress < 1.25;
          if (isExcitedElectron) er += 36;

          const ang = state.t * speed + (eIdx / count) * Math.PI * 2 + sIdx;
          const jitter = state.atomModel === 'quantum' ? Math.sin(state.t * 6 + eIdx * 3) * 7 : 0;
          const ex = Math.cos(ang) * (er + jitter);
          const ey = Math.sin(ang) * (er + jitter);

          // Electrostatic Coulomb attraction vector on 1 valence electron
          if (state.showForces && sIdx === shells.length - 1 && eIdx === 0) {
            const dx = -ex;
            const dy = -ey;
            const d = Math.hypot(dx, dy);
            drawArrow(ctx, ex, ey, ex + (dx / d) * 34, ey + (dy / d) * 34, '#f87171', 2);
          }

          ctx.fillStyle = isExcitedElectron ? '#fbbf24' : '#38bdf8';
          ctx.shadowColor = isExcitedElectron ? '#fbbf24' : '#38bdf8';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      // Photon animation (absorption -> emission)
      if (state.photonEvent) {
        const p = state.photonEvent.progress;
        const outerR = shells.length === 1 ? 110 : maxR;
        if (p < 0.5) {
          // Incoming violet photon
          const tFrac = p / 0.5;
          const px = -290 + tFrac * (290 - outerR);
          drawWavePacket(ctx, px, 0, 38, '#a78bfa', 'h·f (absorvido)');
        } else if (p > 1.25) {
          // Outgoing green-cyan emitted photon
          const tFrac = (p - 1.25) / 0.55;
          const px = outerR + tFrac * 240;
          drawWavePacket(ctx, px, 0, 38, '#34d399', 'ΔE = h·f (emitido)');
        }
      }

      // Tiny glowing nucleus at center (exaggerated slightly so visible)
      const nucGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 12);
      nucGrad.addColorStop(0, '#fef08a');
      nucGrad.addColorStop(0.4, '#f87171');
      nucGrad.addColorStop(1, 'rgba(248, 113, 113, 0)');
      ctx.fillStyle = nucGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (state.showLabels) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `Átomo de ${el.name} (${el.symbol}) — ${el.Z} prótons, ${el.N} nêutrons, ${el.Z} elétrons`,
          w / 2, 34
        );
        ctx.restore();
      }
    }

    function drawWavePacket(ctx, x, y, len, color, label) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = -len / 2; i <= len / 2; i += 2) {
        const env = Math.cos((i / (len / 2)) * (Math.PI / 2));
        const wy = Math.sin(i * 0.55 - state.t * 18) * 9 * env;
        if (i === -len / 2) ctx.moveTo(x + i, y + wy);
        else ctx.lineTo(x + i, y + wy);
      }
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y - 16);
      ctx.restore();
    }

    function drawVoidLayer(alpha, w, h) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = w / 2;
      const cy = h / 2;

      // Concentric logarithmic distance rings showing immense empty space
      const rings = [40, 95, 165, 250];
      const labels = ['10⁻¹³ m', '10⁻¹² m', '10⁻¹¹ m', 'Camada K →'];
      rings.forEach((r, idx) => {
        const pulse = (state.t * 14) % 40;
        ctx.strokeStyle = `rgba(129, 140, 248, ${0.26 - idx * 0.05})`;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, r + pulse * 0.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        if (state.showLabels) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(labels[idx], cx + r + 8, cy - 4);
        }
      });

      // Electric field lines radiating out from the distant tiny nucleus
      if (state.showForces) {
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * Math.PI * 2;
          drawArrow(
            ctx,
            cx + Math.cos(ang) * 28,
            cy + Math.sin(ang) * 28,
            cx + Math.cos(ang) * 145,
            cy + Math.sin(ang) * 145,
            'rgba(248, 113, 113, 0.25)',
            1.4
          );
        }
      }

      // Tiny bright core in the center
      const coreR = Math.max(3, 3 + (-11.4 - state.logScale) * 5);
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreR * 3);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#f87171');
      grad.addColorStop(1, 'rgba(248, 113, 113, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 3, 0, Math.PI * 2);
      ctx.fill();

      if (state.showLabels) {
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('99,9999999999% do átomo é espaço vazio (campos eletromagnéticos)', cx, 36);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillText('Analogia: Átomo = Estádio (100 m)  |  Núcleo = Grão de areia (1 mm)', cx, h - 54);
      }
      ctx.restore();
    }

    function drawNucleusLayer(alpha, w, h, el) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = w / 2;
      const cy = h / 2;
      const zoomFactor = Math.pow(10, (-14.5 - state.logScale) * 0.65);
      ctx.translate(cx, cy);
      ctx.scale(zoomFactor, zoomFactor);

      const clusterR = el.A === 1 ? 1 : 22 + Math.cbrt(el.A) * 20;
      const nucR = el.A === 1 ? 34 : 18;

      // Rotate cluster slowly in 3D
      const rotY = state.t * 0.45;
      const rotX = 0.35;
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

      const projected = state.nucleons.map((n) => {
        const jx = Math.sin(state.t * 9 + n.phase) * 1.6;
        const jy = Math.cos(state.t * 8.4 + n.phase) * 1.6;
        const x1 = n.x * clusterR * cosY - n.z * clusterR * sinY;
        const z1 = n.x * clusterR * sinY + n.z * clusterR * cosY;
        const y2 = n.y * clusterR * cosX - z1 * sinX;
        const z2 = n.y * clusterR * sinX + z1 * cosX;
        return { x: x1 + jx, y: y2 + jy, z: z2, isProton: n.isProton };
      });

      projected.sort((a, b) => a.z - b.z);

      // Strong nuclear force binding glow
      if (state.showForces) {
        const glow = ctx.createRadialGradient(0, 0, clusterR * 0.3, 0, 0, clusterR + 55);
        glow.addColorStop(0, 'rgba(52, 211, 153, 0.22)');
        glow.addColorStop(0.65, 'rgba(52, 211, 153, 0.08)');
        glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, clusterR + 55, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw each nucleon as a 3D shaded sphere
      for (const p of projected) {
        const depth = (p.z + clusterR + 10) / (2 * clusterR + 20);
        const r = nucR * (0.86 + depth * 0.22);

        const grad = ctx.createRadialGradient(p.x - r * 0.32, p.y - r * 0.32, r * 0.1, p.x, p.y, r);
        if (p.isProton) {
          grad.addColorStop(0, '#fecaca');
          grad.addColorStop(0.45, '#ef4444');
          grad.addColorStop(1, '#7f1d1d');
        } else {
          grad.addColorStop(0, '#e2e8f0');
          grad.addColorStop(0.45, '#64748b');
          grad.addColorStop(1, '#1e293b');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = `bold ${Math.round(r * 0.62)}px JetBrains Mono, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.isProton ? 'p⁺' : 'n⁰', p.x, p.y);
      }

      // Force arrows (Strong attraction vs Coulomb repulsion)
      if (state.showForces && el.A > 1) {
        drawArrow(ctx, clusterR + 30, -35, clusterR + 80, -55, '#f87171', 2.5);
        drawArrow(ctx, -clusterR - 30, 35, -clusterR - 80, 55, '#f87171', 2.5);
        drawArrow(ctx, clusterR + 65, 25, clusterR + 22, 12, '#34d399', 2.8);
        if (state.showLabels) {
          ctx.fillStyle = '#f87171';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText('Repulsão Elétrica (p⁺↔p⁺)', clusterR + 86, -54);
          ctx.fillStyle = '#34d399';
          ctx.fillText('Força Forte Residual (atração)', clusterR + 72, 30);
        }
      }

      ctx.restore();

      if (state.showLabels) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        const rFm = (1.2 * Math.cbrt(el.A)).toFixed(2);
        ctx.fillText(`Núcleo de ${el.name} (${el.Z}p⁺ + ${el.N}n⁰)  •  Raio R ≈ ${rFm} fm`, w / 2, 34);
        ctx.restore();
      }
    }

    function drawNucleonQuarkLayer(alpha, w, h) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = w / 2;
      const cy = h / 2;
      const zoomFactor = Math.pow(10, (-15.8 - state.logScale) * 0.55);
      ctx.translate(cx, cy);
      ctx.scale(zoomFactor, zoomFactor);

      const isProton = state.nucleonType === 'proton';
      const bagR = 148;

      // Nucleon confinement boundary (gluon sea glow)
      const bagGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, bagR + 18);
      bagGrad.addColorStop(0, isProton ? 'rgba(239, 68, 68, 0.14)' : 'rgba(100, 116, 139, 0.16)');
      bagGrad.addColorStop(0.85, isProton ? 'rgba(239, 68, 68, 0.08)' : 'rgba(148, 163, 184, 0.08)');
      bagGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bagGrad;
      ctx.beginPath();
      ctx.arc(0, 0, bagR + 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isProton ? 'rgba(248, 113, 113, 0.5)' : 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, bagR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle virtual quark-antiquark sea fluctuations
      for (let i = 0; i < 14; i++) {
        const ang = state.t * (0.8 + (i % 4) * 0.3) + i * 2.1;
        const rr = 35 + ((i * 29) % 90);
        const vx = Math.cos(ang) * rr;
        const vy = Math.sin(ang * 1.2) * rr;
        const op = 0.12 + 0.12 * Math.sin(state.t * 5 + i);
        ctx.fillStyle = `rgba(186, 230, 253, ${op.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(vx, vy, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3 Valence Quarks with RGB Color Charge
      const quarks = isProton
        ? [
            { label: 'u', charge: '+2/3 e', color: '#ef4444', colorName: 'Vermelho' },
            { label: 'u', charge: '+2/3 e', color: '#22c55e', colorName: 'Verde' },
            { label: 'd', charge: '−1/3 e', color: '#3b82f6', colorName: 'Azul' },
          ]
        : [
            { label: 'u', charge: '+2/3 e', color: '#ef4444', colorName: 'Vermelho' },
            { label: 'd', charge: '−1/3 e', color: '#22c55e', colorName: 'Verde' },
            { label: 'd', charge: '−1/3 e', color: '#3b82f6', colorName: 'Azul' },
          ];

      const qPos = quarks.map((q, idx) => {
        const baseAng = state.t * 1.15 + (idx * Math.PI * 2) / 3;
        const rad = 74 + Math.sin(state.t * 3.4 + idx * 2) * 14;
        return { ...q, x: Math.cos(baseAng) * rad, y: Math.sin(baseAng) * rad };
      });

      // Oscillating Gluon Springs (Flux Tubes) connecting every pair of quarks!
      if (state.showForces) {
        const pairs = [[0, 1], [1, 2], [2, 0]];
        for (const [i, j] of pairs) {
          const a = qPos[i], b = qPos[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const nx = -dy / dist;
          const ny = dx / dist;

          const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, a.color);
          grad.addColorStop(0.5, '#fbbf24');
          grad.addColorStop(1, b.color);

          ctx.strokeStyle = grad;
          ctx.lineWidth = 3;
          ctx.beginPath();
          const steps = 36;
          for (let s = 0; s <= steps; s++) {
            const f = s / steps;
            const env = Math.sin(f * Math.PI);
            const wave = Math.sin(f * Math.PI * 10 - state.t * 14) * 9 * env;
            const px = a.x + dx * f + nx * wave;
            const py = a.y + dy * f + ny * wave;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          if (state.showLabels) {
            ctx.fillStyle = '#fbbf24';
            ctx.font = '10px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('glúon (g)', (a.x + b.x) / 2, (a.y + b.y) / 2 - 8);
          }
        }
      }

      // Draw Quarks
      for (const q of qPos) {
        ctx.shadowColor = q.color;
        ctx.shadowBlur = 18;
        ctx.fillStyle = q.color;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 17px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(q.label, q.x, q.y - 3);

        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(q.charge, q.x, q.y + 12);
      }

      ctx.restore();

      if (state.showLabels) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        const eq = isProton
          ? 'Próton (uud): (+2/3) + (+2/3) + (−1/3) = +1e  •  Carga de cor total: Branca (neutra)'
          : 'Nêutron (udd): (+2/3) + (−1/3) + (−1/3) = 0  •  Carga de cor total: Branca (neutra)';
        ctx.fillText(eq, w / 2, 34);
        ctx.restore();
      }
    }

    function drawStandardModelLayer(alpha, w, h) {
      ctx.save();
      ctx.globalAlpha = alpha;

      // Left side: Elementary point-like excitation in quantum vacuum
      const px = 195;
      const py = h / 2 - 15;

      // Shimmering quantum vacuum ripples
      for (let r = 20; r <= 125; r += 26) {
        const waveR = r + ((state.t * 25) % 26);
        const op = Math.max(0, 0.35 - (waveR / 155) * 0.35);
        ctx.strokeStyle = `rgba(129, 140, 248, ${op.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, waveR, 0, Math.PI * 2);
        ctx.stroke();
      }

      const ptGrad = ctx.createRadialGradient(px, py, 1, px, py, 24);
      ptGrad.addColorStop(0, '#ffffff');
      ptGrad.addColorStop(0.3, '#38bdf8');
      ptGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = ptGrad;
      ctx.beginPath();
      ctx.arc(px, py, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Partícula Elementar (Pontual)', px, py + 145);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText('Raio < 10⁻¹⁸ m • Campo Quântico', px, py + 163);

      // Right side: Compact Standard Model Periodic Table
      const tx = 360;
      const ty = 56;
      const cellW = 82;
      const cellH = 54;
      const gap = 8;

      ctx.fillStyle = '#e8eefc';
      ctx.font = '700 13px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('MODELO PADRÃO DAS PARTÍCULAS FUNDAMENTAIS', tx, ty - 14);

      const cells = [
        // Row 0: Up-type Quarks + Gluon + Higgs
        { r: 0, c: 0, sym: 'u', name: 'Up', q: '+2/3', col: '#a855f7' },
        { r: 0, c: 1, sym: 'c', name: 'Charm', q: '+2/3', col: '#a855f7' },
        { r: 0, c: 2, sym: 't', name: 'Top', q: '+2/3', col: '#a855f7' },
        { r: 0, c: 3, sym: 'g', name: 'Glúon', q: 'Forte', col: '#f97316' },
        { r: 0, c: 4, sym: 'H⁰', name: 'Higgs', q: 'Massa', col: '#eab308' },
        // Row 1: Down-type Quarks + Photon
        { r: 1, c: 0, sym: 'd', name: 'Down', q: '−1/3', col: '#a855f7' },
        { r: 1, c: 1, sym: 's', name: 'Strange', q: '−1/3', col: '#a855f7' },
        { r: 1, c: 2, sym: 'b', name: 'Bottom', q: '−1/3', col: '#a855f7' },
        { r: 1, c: 3, sym: 'γ', name: 'Fóton', q: 'EM', col: '#f97316' },
        // Row 2: Charged Leptons + Z0
        { r: 2, c: 0, sym: 'e⁻', name: 'Elétron', q: '−1', col: '#10b981' },
        { r: 2, c: 1, sym: 'μ⁻', name: 'Múon', q: '−1', col: '#10b981' },
        { r: 2, c: 2, sym: 'τ⁻', name: 'Tau', q: '−1', col: '#10b981' },
        { r: 2, c: 3, sym: 'Z⁰', name: 'Bóson Z', q: 'Fraca', col: '#f97316' },
        // Row 3: Neutrinos + W+-
        { r: 3, c: 0, sym: 'νₑ', name: 'Neutrino e', q: '0', col: '#10b981' },
        { r: 3, c: 1, sym: 'ν_μ', name: 'Neutrino μ', q: '0', col: '#10b981' },
        { r: 3, c: 2, sym: 'ν_τ', name: 'Neutrino τ', q: '0', col: '#10b981' },
        { r: 3, c: 3, sym: 'W±', name: 'Bóson W', q: 'Fraca', col: '#f97316' },
      ];

      for (const cell of cells) {
        const x = tx + cell.c * (cellW + gap);
        const y = ty + cell.r * (cellH + gap);
        ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
        ctx.strokeStyle = cell.col;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(x, y, cellW, cellH, 7);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cell.col;
        ctx.font = 'bold 16px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(cell.sym, x + 8, y + 22);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(cell.q, x + cellW - 6, y + 16);

        ctx.fillStyle = '#e8eefc';
        ctx.font = '10px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(cell.name, x + 8, y + 42);
      }

      // 4 Fundamental Forces Comparison Strip at bottom right
      const fy = ty + 4 * (cellH + gap) + 12;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.9)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx, fy, 442, 102, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('AS 4 FORÇAS FUNDAMENTAIS (Intensidade relativa | Mediador | Alcance)', tx + 10, fy + 18);

      const forces = [
        ['1. Nuclear Forte', '1', 'Glúon (g)', '~10⁻¹⁵ m', '#34d399'],
        ['2. Eletromagnética', '10⁻²', 'Fóton (γ)', 'Infinito', '#38bdf8'],
        ['3. Nuclear Fraca', '10⁻⁶', 'W±, Z⁰', '~10⁻¹⁸ m', '#fbbf24'],
        ['4. Gravitacional', '10⁻³⁹', 'Gráviton (?)', 'Infinito', '#f87171'],
      ];
      forces.forEach((f, idx) => {
        const y = fy + 38 + idx * 17;
        ctx.fillStyle = f[4];
        ctx.font = '600 11px JetBrains Mono, monospace';
        ctx.fillText(f[0], tx + 10, y);
        ctx.fillStyle = '#e8eefc';
        ctx.fillText(f[1], tx + 175, y);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(f[2], tx + 245, y);
        ctx.fillText(f[3], tx + 350, y);
      });

      ctx.restore();
    }

    function drawLogRuler(w, h) {
      const rx = 28;
      const ry = h - 26;
      const rw = w - 56;

      ctx.save();
      // Background track
      ctx.fillStyle = 'rgba(18, 25, 48, 0.88)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(rx - 10, ry - 14, rw + 20, 32, 8);
      ctx.fill();
      ctx.stroke();

      // Axis line
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + rw, ry);
      ctx.stroke();

      // Ticks every 2 powers of 10
      for (let e = -2; e >= -18; e -= 2) {
        const frac = (-2 - e) / 16;
        const x = rx + frac * rw;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, ry - 5);
        ctx.lineTo(x, ry + 5);
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`10^${e}`, x, ry + 15);
      }

      // Current position glowing marker
      const curFrac = (-2 - state.logScale) / 16;
      const curX = rx + curFrac * rw;
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(curX, ry, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Calibrated scale bar at top-right
      const barW = 110;
      const bx = w - barW - 20;
      const by = 22;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by - 5); ctx.lineTo(bx, by + 5);
      ctx.moveTo(bx, by); ctx.lineTo(bx + barW, by);
      ctx.moveTo(bx + barW, by - 5); ctx.lineTo(bx + barW, by + 5);
      ctx.stroke();

      ctx.fillStyle = '#e8eefc';
      ctx.font = '600 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      const barExp = state.logScale - 0.6;
      ctx.fillText(formatScale(barExp).split('•')[1].trim(), bx + barW / 2, by + 16);
      ctx.restore();
    }

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Deep lab radial background
      const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.65);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#050811');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const el = ELEMENTS[state.elementKey];
      const e = state.logScale;

      // Cross-faded scale bands (16 orders of magnitude!)
      const wMacro = e > -3.9 ? Math.min(1, (e - -3.9) / 1.4) : 0;
      const wGrains = bandWeight(e, -5.2, 2.3);
      const wLattice = bandWeight(e, -8.5, 1.9);
      const wAtom = bandWeight(e, -10.4, 1.5);
      const wVoid = bandWeight(e, -12.5, 1.6);
      const wNucleus = bandWeight(e, -14.5, 1.3);
      const wQuark = bandWeight(e, -15.9, 1.2);
      const wStd = e < -16.5 ? Math.min(1, (-16.5 - e) / 0.9) : 0;

      if (wMacro > 0.01) drawMacroLayer(wMacro, w, h, el);
      if (wGrains > 0.01) drawGrainsLayer(wGrains, w, h, el);
      if (wLattice > 0.01) drawLatticeLayer(wLattice, w, h, el);
      if (wAtom > 0.01) drawAtomLayer(wAtom, w, h, el);
      if (wVoid > 0.01) drawVoidLayer(wVoid, w, h);
      if (wNucleus > 0.01) drawNucleusLayer(wNucleus, w, h, el);
      if (wQuark > 0.01) drawNucleonQuarkLayer(wQuark, w, h);
      if (wStd > 0.01) drawStandardModelLayer(wStd, w, h);

      drawLogRuler(w, h);
    }

    function destroy() {
      canvas.removeEventListener('wheel', onWheel);
    }

    return { update, draw, destroy };
  },
};
