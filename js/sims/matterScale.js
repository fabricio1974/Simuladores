import { addSlider, addSelect, addCheckbox, addButtonGroup, addInfoBox, setTelemetry, drawArrow } from '../ui.js';
import { createCamera3D, drawSphere3D, renderScene3D } from '../engine3d.js';
import { getElementByZ } from '../periodic.js';

// Atom palette for 3D molecules
const CPK = {
  C:  { light: '#94a3b8', main: '#334155', dark: '#0f172a', r: 15, label: 'C' },
  H:  { light: '#ffffff', main: '#e2e8f0', dark: '#64748b', r: 10, label: 'H' },
  O:  { light: '#fca5a5', main: '#ef4444', dark: '#7f1d1d', r: 15, label: 'O' },
  Na: { light: '#d8b4fe', main: '#a855f7', dark: '#581c87', r: 16, label: 'Na⁺' },
  Cl: { light: '#86efac', main: '#22c55e', dark: '#14532d', r: 20, label: 'Cl⁻' },
  Cu: { light: '#fdba74', main: '#d97745', dark: '#7c2d12', r: 16, label: 'Cu' },
  Au: { light: '#fef08a', main: '#eab308', dark: '#713f12', r: 17, label: 'Au' },
  Si: { light: '#bfdbfe', main: '#64748b', dark: '#1e293b', r: 15, label: 'Si' },
};

const MATERIALS = {
  Cu: {
    key: 'Cu', name: 'Cobre (Fio Elétrico)', formula: 'Cu', focusAtom: 'Cobre', symbol: 'Cu',
    Z: 29, N: 34, A: 63, shells: [2, 8, 18, 1],
    type: 'Condutor Metálico (Rede FCC)', color: '#d97745', shine: '#f5b084',
    density: '8,96 g/cm³', latticeA: '0,361 nm', freeElectrons: true,
    macroKind: 'metal', microKind: 'grains', molKind: 'metal3d',
    descMacro: 'Fio metálico de cobre puro usado em instalações elétricas devido ao "mar de elétrons" livres que facilita a corrente.',
    descMicro: 'Grãos policristalinos de cobre. Contornos entre grãos espalham elétrons e influenciam a resistividade (2ª Lei de Ohm).',
    descMol: 'Rede metálica cúbica 3D de cátions Cu⁺ vibrando com a temperatura, imersos em elétrons livres de condução.',
  },
  Water: {
    key: 'Water', name: 'Água (H₂O)', formula: 'H₂O', focusAtom: 'Oxigênio (da água)', symbol: 'O',
    Z: 8, N: 8, A: 16, shells: [2, 6],
    type: 'Líquido Molecular Polar', color: '#0ea5e9', shine: '#bae6fd',
    density: '1,00 g/cm³', latticeA: '0,096 nm (O–H)', freeElectrons: false,
    macroKind: 'water', microKind: 'hbonds', molKind: 'water3d',
    descMacro: 'Gota de água líquida. Apesar de neutra no total, suas moléculas são dipolos elétricos permanentes!',
    descMicro: 'Rede dinâmica de pontes de hidrogênio: o polo negativo (O) atrai os polos positivos (H) de moléculas vizinhas.',
    descMol: 'Molécula angular 3D (104,5°) de H₂O com dipolo elétrico (δ⁻ no Oxigênio, δ⁺ nos Hidrogênios). Ative o Campo E para vê-la girar e se alinhar!',
  },
  Salt: {
    key: 'Salt', name: 'Sal de Cozinha (NaCl)', formula: 'NaCl', focusAtom: 'Sódio (do sal)', symbol: 'Na',
    Z: 11, N: 12, A: 23, shells: [2, 8, 1],
    type: 'Cristal Iônico (Cúbico)', color: '#cbd5e1', shine: '#ffffff',
    density: '2,16 g/cm³', latticeA: '0,564 nm', freeElectrons: false,
    macroKind: 'salt', microKind: 'saltCubes', molKind: 'nacl3d',
    descMacro: 'Cristal de sal de cozinha (cloreto de sódio). Sólido é isolante elétrico, mas dissolvido em água libera íons condutores!',
    descMicro: 'Microcristais cúbicos empilhados. A forma cúbica macroscópica do sal reflete diretamente sua rede iônica atômica.',
    descMol: 'Rede cristalina iônica 3D alternando cátions Na⁺ (roxo) e ânions Cl⁻ (verde) fortemente ligados por atração eletrostática.',
  },
  Wood: {
    key: 'Wood', name: 'Madeira (Celulose)', formula: '(C₆H₁₀O₅)ₙ', focusAtom: 'Carbono (da celulose)', symbol: 'C',
    Z: 6, N: 6, A: 12, shells: [2, 4],
    type: 'Biopolímero Isolante', color: '#92400e', shine: '#d97706',
    density: '0,70 g/cm³', latticeA: '1,03 nm (celobiose)', freeElectrons: false,
    macroKind: 'wood', microKind: 'woodFibers', molKind: 'cellulose3d',
    descMacro: 'Madeira seca é um isolante elétrico natural formado por fibras orgânicas ricas em celulose e lignina.',
    descMicro: 'Feixes de microfibras vegetais e vasos condutores de seiva. Quando úmida, os sais dissolvidos na água a tornam condutora.',
    descMol: 'Cadeia 3D de celulose: anéis hexagonais de glicose (Carbono + Oxigênio + grupos −OH) unidos em longas fibras rígidas.',
  },
  Soap: {
    key: 'Soap', name: 'Sabão (Estearato de Sódio)', formula: 'C₁₇H₃₅COONa', focusAtom: 'Carbono (do sabão)', symbol: 'C',
    Z: 6, N: 6, A: 12, shells: [2, 4],
    type: 'Tensoativo Anfifílico', color: '#f472b6', shine: '#fbcfe8',
    density: '1,05 g/cm³', latticeA: '~2,5 nm (molécula)', freeElectrons: false,
    macroKind: 'soap', microKind: 'micelle', molKind: 'soap3d',
    descMacro: 'Barra de sabão e espuma. Suas moléculas possuem uma ponta que ama água (polar) e outra que ama gordura (apolar).',
    descMicro: 'Micela de sabão em ação: as caudas apolares prendem a gotícula de óleo/sujeira no centro, enquanto as cabeças polares interagem com a água!',
    descMol: 'Molécula anfifílica 3D: cabeça polar carregada (−COO⁻ Na⁺, hidrofílica) ligada a uma longa cauda apolar em zigue-zague (hidrofóbica).',
  },
  Plastic: {
    key: 'Plastic', name: 'Plástico (Polietileno)', formula: '(−CH₂−CH₂−)ₙ', focusAtom: 'Carbono (do plástico)', symbol: 'C',
    Z: 6, N: 6, A: 12, shells: [2, 4],
    type: 'Polímero Isolante Elétrico', color: '#38bdf8', shine: '#e0f2fe',
    density: '0,94 g/cm³', latticeA: '0,25 nm (monômero)', freeElectrons: false,
    macroKind: 'plastic', microKind: 'polymerWeb', molKind: 'polyethylene3d',
    descMacro: 'Plástico polietileno (usado para encapar fios elétricos): excelente isolante porque todos os elétrons estão presos em ligações covalentes.',
    descMicro: 'Longas cadeias poliméricas emaranhadas como fios de espaguete, dando flexibilidade e resistência ao material.',
    descMol: 'Cadeia carbônica 3D em zigue-zague (−CH₂−CH₂−)ₙ sem elétrons livres. Mesmo aplicando Campo E, não há corrente elétrica!',
  },
  Au: {
    key: 'Au', name: 'Ouro (Lâmina de Rutherford)', formula: 'Au', focusAtom: 'Ouro', symbol: 'Au',
    Z: 79, N: 118, A: 197, shells: [2, 8, 18, 32, 18, 1],
    type: 'Metal Nobre (FCC)', color: '#eab308', shine: '#fef08a',
    density: '19,3 g/cm³', latticeA: '0,408 nm', freeElectrons: true,
    macroKind: 'metal', microKind: 'grains', molKind: 'metal3d',
    descMacro: 'Lâmina finíssima de ouro — usada por Rutherford (1911) com partículas alfa para descobrir o núcleo atômico.',
    descMicro: 'Grãos metálicos extremamente maleáveis de ouro puro (pode ser batido em folhas de poucos centenas de átomos).',
    descMol: 'Rede cúbica 3D de átomos pesados de Ouro (Z=79) com mar de elétrons livres.',
  },
  Si: {
    key: 'Si', name: 'Silício (Chip / Painel Solar)', formula: 'Si', focusAtom: 'Silício', symbol: 'Si',
    Z: 14, N: 14, A: 28, shells: [2, 8, 4],
    type: 'Semicondutor Cristalino', color: '#475569', shine: '#93c5fd',
    density: '2,33 g/cm³', latticeA: '0,543 nm', freeElectrons: false,
    macroKind: 'metal', microKind: 'grains', molKind: 'silicon3d',
    descMacro: 'Pastilha (wafer) de silício: semicondutor essencial em microchips e células fotovoltaicas.',
    descMicro: 'Cristal de silício ultrapuro com defeitos controlados (dopagem) para conduzir corrente sob demanda.',
    descMol: 'Rede tetraédrica 3D de átomos de Silício com 4 ligações covalentes cada.',
  },
  H: {
    key: 'H', name: 'Hidrogênio (Gás H₂)', formula: 'H₂', focusAtom: 'Hidrogênio', symbol: 'H',
    Z: 1, N: 0, A: 1, shells: [1],
    type: 'Gás Molecular Simples', color: '#38bdf8', shine: '#bae6fd',
    density: '0,09 kg/m³', latticeA: '0,074 nm (H–H)', freeElectrons: false,
    macroKind: 'gas', microKind: 'gasCloud', molKind: 'h2_3d',
    descMacro: 'Gás hidrogênio: o elemento mais simples e abundante do Universo (combustível das estrelas via fusão nuclear).',
    descMicro: 'Moléculas diatômicas H₂ movendo-se em alta velocidade pela agitação térmica.',
    descMol: 'Molécula diatômica 3D de H₂: dois prótons compartilhando um par de elétrons em ligação covalente.',
  },
  Glass: {
    key: 'Glass', name: 'Vidro (Sílica SiO₂)', formula: 'SiO₂', focusAtom: 'Silício (do vidro)', symbol: 'Si',
    Z: 14, N: 14, A: 28, shells: [2, 8, 4],
    type: 'Sólido Amorfo Isolante', color: '#94a3b8', shine: '#e0f2fe',
    density: '2,50 g/cm³', latticeA: '0,162 nm (Si–O)', freeElectrons: false,
    macroKind: 'plastic', microKind: 'polymerWeb', molKind: 'glass3d',
    descMacro: 'Vidro comum (sílica fundida): sólido amorfo transparente e excelente isolante elétrico (usado em eletrização por atrito!).',
    descMicro: 'Estrutura amorfa (sem padrão cristalino de longo alcance), o que permite a passagem uniforme da luz visível.',
    descMol: 'Rede 3D desordenada de tetraedros SiO₄ ligados por átomos de Oxigênio — sem elétrons livres de condução.',
  },
  Graphite: {
    key: 'Graphite', name: 'Grafite (Lápis / Grafeno)', formula: 'C', focusAtom: 'Carbono (do grafite)', symbol: 'C',
    Z: 6, N: 6, A: 12, shells: [2, 4],
    type: 'Semimetal Condutor (Camadas)', color: '#475569', shine: '#cbd5e1',
    density: '2,26 g/cm³', latticeA: '0,142 nm (C–C)', freeElectrons: true,
    macroKind: 'metal', microKind: 'grains', molKind: 'graphite3d',
    descMacro: 'Grafite de lápis: embora feito só de Carbono (não-metal), conduz eletricidade graças aos elétrons livres entre suas camadas!',
    descMicro: 'Lâminas microscópicas empilhadas que deslizam facilmente umas sobre as outras (por isso o lápis risca o papel!).',
    descMol: 'Folhas hexagonais 3D de grafeno empilhadas com elétrons π deslocalizados que se movem livremente sob Campo E.',
  },
};

const SCALE_LEVELS = [
  {
    id: 'macro', label: '1. Macro (10⁻² m)', exp: -2.0, min: -2.0, max: -3.8,
    title: 'Escala Macroscópica',
    force: 'Eletromagnética (coesão) + Gravidade',
    energy: '~0,025 eV (térmica ambiente)',
    analogy: 'Objetos do cotidiano visíveis a olho nu.',
  },
  {
    id: 'micro', label: '2. Micro (10⁻⁵ m)', exp: -5.0, min: -3.8, max: -7.0,
    title: 'Escala Microscópica (Fibras / Micelas / Grãos)',
    force: 'Eletromagnética (forças intermoleculares)',
    energy: '~0,05 – 1 eV',
    analogy: 'Espessura de um fio de cabelo (~70 μm) a uma célula.',
  },
  {
    id: 'molecule', label: '3. Molécula 3D (10⁻⁹ m)', exp: -8.8, min: -7.0, max: -9.6,
    title: 'Escala Nanométrica (Moléculas & Redes 3D)',
    force: 'Eletromagnética (ligações químicas)',
    energy: '~1 – 10 eV',
    analogy: 'Largura do DNA (~2 nm). Arraste para girar a molécula em 3D!',
  },
  {
    id: 'atom', label: '4. Átomo 3D (10⁻¹⁰ m)', exp: -10.2, min: -9.6, max: -11.4,
    title: 'Escala Atômica (Eletrosfera 3D)',
    force: 'Eletromagnética (Atração de Coulomb)',
    energy: '~10 eV – 10 keV',
    analogy: '1 Ångström (10⁻¹⁰ m). Clique no átomo para excitar com fóton!',
  },
  {
    id: 'void', label: '5. Vazio (10⁻¹² m)', exp: -12.3, min: -11.4, max: -13.7,
    title: 'O Grande Vazio Intra-atômico',
    force: 'Eletromagnética (Campo Nuclear)',
    energy: '~10 keV – 1 MeV',
    analogy: 'Se o átomo fosse um estádio (100 m), o núcleo seria 1 grão de areia (1 mm)!',
  },
  {
    id: 'nucleus', label: '6. Núcleo 3D (10⁻¹⁴ m)', exp: -14.5, min: -13.7, max: -15.2,
    title: 'Escala Nuclear 3D (Prótons e Nêutrons)',
    force: 'Nuclear Forte (residual) vs. Repulsão Elétrica',
    energy: '~1 – 100 MeV',
    analogy: 'Concentra > 99,97% da massa do átomo! Arraste para girar em 3D.',
  },
  {
    id: 'nucleon', label: '7. Quarks 3D (10⁻¹⁵ m)', exp: -15.8, min: -15.2, max: -16.8,
    title: 'Escala Subnuclear 3D (Quarks e Glúons)',
    force: 'Força Nuclear Forte (QCD — Carga de Cor)',
    energy: '~1 GeV',
    analogy: 'Interior de 1 próton ou nêutron (~0,84 fm). Arraste para girar em 3D!',
  },
  {
    id: 'standard', label: '8. Modelo Padrão (10⁻¹⁸m)', exp: -17.6, min: -16.8, max: -18.0,
    title: 'Partículas Fundamentais (Modelo Padrão)',
    force: 'As 4 Forças Fundamentais (Forte, EM, Fraca, Gravidade)',
    energy: '> 100 GeV (escala do LHC)',
    analogy: 'Clique em qualquer partícula da tabela para ver seus detalhes!',
  },
];

const STANDARD_CELLS = [
  { r: 0, c: 0, sym: 'u', name: 'Quark Up', q: '+2/3 e', mass: '2,2 MeV/c²', role: 'Compõe prótons (uud) e nêutrons (udd).', col: '#a855f7' },
  { r: 0, c: 1, sym: 'c', name: 'Quark Charm', q: '+2/3 e', mass: '1,28 GeV/c²', role: '2ª geração, produzido em colisores.', col: '#a855f7' },
  { r: 0, c: 2, sym: 't', name: 'Quark Top', q: '+2/3 e', mass: '173 GeV/c²', role: 'Partícula elementar mais pesada conhecida.', col: '#a855f7' },
  { r: 0, c: 3, sym: 'g', name: 'Glúon', q: '0', mass: '0', role: 'Mediador da Força Nuclear Forte (liga quarks).', col: '#f97316' },
  { r: 0, c: 4, sym: 'H⁰', name: 'Bóson de Higgs', q: '0', mass: '125 GeV/c²', role: 'Campo que confere massa às partículas elementares.', col: '#eab308' },

  { r: 1, c: 0, sym: 'd', name: 'Quark Down', q: '−1/3 e', mass: '4,7 MeV/c²', role: 'Compõe prótons (uud) e nêutrons (udd).', col: '#a855f7' },
  { r: 1, c: 1, sym: 's', name: 'Quark Strange', q: '−1/3 e', mass: '96 MeV/c²', role: 'Presente em káons e raios cósmicos.', col: '#a855f7' },
  { r: 1, c: 2, sym: 'b', name: 'Quark Bottom', q: '−1/3 e', mass: '4,18 GeV/c²', role: '3ª geração, usado para estudar assimetria matéria/antimatéria.', col: '#a855f7' },
  { r: 1, c: 3, sym: 'γ', name: 'Fóton', q: '0', mass: '0', role: 'Mediador da Força Eletromagnética (luz, ondas de rádio, raios X).', col: '#f97316' },

  { r: 2, c: 0, sym: 'e⁻', name: 'Elétron', q: '−1 e', mass: '0,511 MeV/c²', role: 'Forma a eletrosfera dos átomos e a corrente elétrica!', col: '#10b981' },
  { r: 2, c: 1, sym: 'μ⁻', name: 'Múon', q: '−1 e', mass: '105,7 MeV/c²', role: 'Primo pesado do elétron, chega à Terra via raios cósmicos.', col: '#10b981' },
  { r: 2, c: 2, sym: 'τ⁻', name: 'Tau', q: '−1 e', mass: '1,78 GeV/c²', role: 'Lépton carregado mais pesado e instável.', col: '#10b981' },
  { r: 2, c: 3, sym: 'Z⁰', name: 'Bóson Z', q: '0', mass: '91,2 GeV/c²', role: 'Mediador neutro da Força Nuclear Fraca.', col: '#f97316' },

  { r: 3, c: 0, sym: 'νₑ', name: 'Neutrino (e)', q: '0', mass: '< 1 eV/c²', role: 'Atravessa a Terra quase sem interagir; emitido no decaimento β.', col: '#10b981' },
  { r: 3, c: 1, sym: 'ν_μ', name: 'Neutrino (μ)', q: '0', mass: '< 0,17 MeV', role: 'Associado ao múon na interação fraca.', col: '#10b981' },
  { r: 3, c: 2, sym: 'ν_τ', name: 'Neutrino (τ)', q: '0', mass: '< 18 MeV', role: 'Associado ao lépton tau.', col: '#10b981' },
  { r: 3, c: 3, sym: 'W±', name: 'Bóson W', q: '±1 e', mass: '80,4 GeV/c²', role: 'Muda o sabor dos quarks (transforma nêutron em próton no decaimento β).', col: '#f97316' },
];

// Build 3D molecular geometry for each everyday material
function buildMolecule3D(kind, mat) {
  const atoms = [];
  const bonds = [];
  const addA = (spec, x, y, z, extra = {}) => {
    atoms.push({ ...spec, x, y, z, ...extra });
    return atoms.length - 1;
  };

  if (kind === 'water3d') {
    // Cluster of 3 water molecules, central one big & clear with 104.5 deg angle
    const o0 = addA({ ...CPK.O, r: 28, label: 'O (δ⁻)' }, 0, -18, 0, { glow: true });
    const ang = (104.5 * Math.PI) / 180;
    const d = 78;
    const h1 = addA({ ...CPK.H, r: 18, label: 'H (δ⁺)' }, -Math.sin(ang / 2) * d, -18 + Math.cos(ang / 2) * d, 0);
    const h2 = addA({ ...CPK.H, r: 18, label: 'H (δ⁺)' }, Math.sin(ang / 2) * d, -18 + Math.cos(ang / 2) * d, 0);
    bonds.push({ i: o0, j: h1, width: 7, color: 'rgba(226,232,240,0.8)' });
    bonds.push({ i: o0, j: h2, width: 7, color: 'rgba(226,232,240,0.8)' });

    // 2 neighboring H2O molecules linked by dashed-look faint H-bonds
    const o1 = addA({ ...CPK.O, r: 18, label: 'O' }, -145, 75, -45);
    const h1a = addA({ ...CPK.H, r: 11, label: 'H' }, -180, 105, -25);
    const h1b = addA({ ...CPK.H, r: 11, label: 'H' }, -115, 108, -60);
    bonds.push({ i: o1, j: h1a, width: 4 }, { i: o1, j: h1b, width: 4 }, { i: h1, j: o1, width: 2, color: 'rgba(56,189,248,0.45)' });

    const o2 = addA({ ...CPK.O, r: 18, label: 'O' }, 145, 72, 48);
    const h2a = addA({ ...CPK.H, r: 11, label: 'H' }, 182, 98, 28);
    const h2b = addA({ ...CPK.H, r: 11, label: 'H' }, 118, 105, 68);
    bonds.push({ i: o2, j: h2a, width: 4 }, { i: o2, j: h2b, width: 4 }, { i: h2, j: o2, width: 2, color: 'rgba(56,189,248,0.45)' });
  } else if (kind === 'nacl3d') {
    // 3x3x3 cubic NaCl ionic crystal
    const step = 62;
    const idxMap = new Map();
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const isNa = (ix + iy + iz + 6) % 2 === 0;
          const id = addA(isNa ? CPK.Na : CPK.Cl, ix * step, iy * step, iz * step);
          idxMap.set(`${ix},${iy},${iz}`, id);
        }
      }
    }
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const id = idxMap.get(`${ix},${iy},${iz}`);
          if (ix < 1) bonds.push({ i: id, j: idxMap.get(`${ix + 1},${iy},${iz}`), width: 2.5, color: 'rgba(148,163,184,0.35)' });
          if (iy < 1) bonds.push({ i: id, j: idxMap.get(`${ix},${iy + 1},${iz}`), width: 2.5, color: 'rgba(148,163,184,0.35)' });
          if (iz < 1) bonds.push({ i: id, j: idxMap.get(`${ix},${iy},${iz + 1}`), width: 2.5, color: 'rgba(148,163,184,0.35)' });
        }
      }
    }
  } else if (kind === 'cellulose3d') {
    // Cellobiose (2 linked glucose rings forming wood cellulose chain!)
    const ringOffsets = [-95, 75];
    let prevBridgeC = null;
    ringOffsets.forEach((ox, rIdx) => {
      const flip = rIdx % 2 === 0 ? 1 : -1;
      const r = 46;
      const ringIds = [];
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const x = ox + Math.cos(ang) * r;
        const y = Math.sin(ang) * r * 0.72 * flip;
        const z = (k % 2 === 0 ? 12 : -12) * flip; // chair conformation!
        const isRingO = k === 5;
        const id = addA(isRingO ? CPK.O : CPK.C, x, y, z);
        ringIds.push(id);
        // Add -OH groups on carbons 1, 2, 3
        if (!isRingO && (k === 1 || k === 2 || k === 4)) {
          const ohO = addA({ ...CPK.O, r: 12 }, x + Math.cos(ang) * 34, y + Math.sin(ang) * 34 * flip, z + 18 * flip);
          const ohH = addA({ ...CPK.H, r: 8 }, x + Math.cos(ang) * 52, y + Math.sin(ang) * 52 * flip, z + 26 * flip);
          bonds.push({ i: id, j: ohO, width: 4 }, { i: ohO, j: ohH, width: 3 });
        }
      }
      for (let k = 0; k < 6; k++) {
        bonds.push({ i: ringIds[k], j: ringIds[(k + 1) % 6], width: 5, color: 'rgba(203,213,225,0.75)' });
      }
      if (prevBridgeC !== null) {
        const bridgeO = addA(CPK.O, (ringOffsets[0] + ringOffsets[1]) / 2, 0, 8);
        bonds.push({ i: prevBridgeC, j: bridgeO, width: 5 }, { i: bridgeO, j: ringIds[3], width: 5 });
      }
      prevBridgeC = ringIds[0];
    });
  } else if (kind === 'soap3d') {
    // Amphiphilic soap molecule: hydrophobic zigzag hydrocarbon tail (10 C) + hydrophilic polar head (-COO- Na+)
    let prevC = null;
    const nCarbons = 10;
    for (let k = 0; k < nCarbons; k++) {
      const x = -185 + k * 34;
      const y = (k % 2 === 0 ? -16 : 16);
      const z = Math.sin(k * 0.6) * 14;
      const cId = addA(CPK.C, x, y, z);
      if (prevC !== null) bonds.push({ i: prevC, j: cId, width: 5 });
      prevC = cId;
      // Add H atoms on non-head carbons
      if (k < nCarbons - 1) {
        const dir = k % 2 === 0 ? -1 : 1;
        const h1 = addA({ ...CPK.H, r: 8.5 }, x, y + dir * 24, z + 18);
        const h2 = addA({ ...CPK.H, r: 8.5 }, x, y + dir * 24, z - 18);
        bonds.push({ i: cId, j: h1, width: 3 }, { i: cId, j: h2, width: 3 });
      }
    }
    // Polar Carboxylate Head (-COO- and Na+)
    const lastX = -185 + (nCarbons - 1) * 34;
    const oTop = addA({ ...CPK.O, r: 17, label: 'O⁻' }, lastX + 32, -22, 12, { glow: true });
    const oBot = addA({ ...CPK.O, r: 17, label: 'O' }, lastX + 32, 34, -10, { glow: true });
    const naIon = addA({ ...CPK.Na, r: 18, label: 'Na⁺' }, lastX + 76, -12, 16, { glow: true });
    bonds.push({ i: prevC, j: oTop, width: 5, doubleBond: true }, { i: prevC, j: oBot, width: 5 });
    bonds.push({ i: oTop, j: naIon, width: 2.5, color: 'rgba(168,85,247,0.55)' });
  } else if (kind === 'polyethylene3d') {
    // Zigzag insulating polymer (-CH2-CH2-)n
    let prevC = null;
    for (let k = 0; k < 10; k++) {
      const x = -175 + k * 39;
      const y = k % 2 === 0 ? -20 : 20;
      const z = (k % 3 - 1) * 14;
      const cId = addA(CPK.C, x, y, z);
      if (prevC !== null) bonds.push({ i: prevC, j: cId, width: 5.5 });
      prevC = cId;
      const dir = k % 2 === 0 ? -1 : 1;
      const h1 = addA({ ...CPK.H, r: 9.5 }, x, y + dir * 27, z + 21);
      const h2 = addA({ ...CPK.H, r: 9.5 }, x, y + dir * 27, z - 21);
      bonds.push({ i: cId, j: h1, width: 3.5 }, { i: cId, j: h2, width: 3.5 });
    }
  } else if (kind === 'glass3d') {
    // Amorphous SiO2 linked SiO4 tetrahedra
    const centers = [[-85, -20, 15], [15, 25, -25], [105, -25, 20]];
    const siIds = [];
    centers.forEach(([cx, cy, cz], idx) => {
      const si = addA({ ...CPK.Si, r: 16, label: 'Si' }, cx, cy, cz);
      siIds.push(si);
      const offsets = [[36, 30, 28], [-34, 32, -24], [28, -36, -26], [-30, -28, 30]];
      offsets.forEach(([ox, oy, oz], k) => {
        if (idx > 0 && k === 3) return;
        const o = addA({ ...CPK.O, r: 12, label: 'O' }, cx + ox, cy + oy, cz + oz);
        bonds.push({ i: si, j: o, width: 4.2 });
      });
    });
    // Bridging oxygens between Si centers
    const b1 = addA({ ...CPK.O, r: 13, label: 'O' }, -35, 6, -5);
    const b2 = addA({ ...CPK.O, r: 13, label: 'O' }, 62, 0, -2);
    bonds.push({ i: siIds[0], j: b1, width: 4.5 }, { i: b1, j: siIds[1], width: 4.5 });
    bonds.push({ i: siIds[1], j: b2, width: 4.5 }, { i: b2, j: siIds[2], width: 4.5 });
  } else if (kind === 'graphite3d') {
    // Two stacked hexagonal graphene sheets
    const r = 42;
    for (const layerY of [-55, 55]) {
      const centers = [[-65, 0], [65, 0], [0, 72], [0, -72]];
      const pts = [];
      for (const [cx, cz] of centers) {
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          const x = Math.round(cx + Math.cos(ang) * r);
          const z = Math.round(cz + Math.sin(ang) * r);
          if (!pts.some((p) => Math.hypot(p.x - x, p.z - z) < 12)) {
            const id = addA({ ...CPK.C, r: 13, label: 'C' }, x, layerY, z);
            pts.push({ id, x, z });
          }
        }
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          if (Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z) < r * 1.18) {
            bonds.push({ i: pts[i].id, j: pts[j].id, width: 4.2, color: 'rgba(148,163,184,0.68)' });
          }
        }
      }
    }
  } else if (kind === 'silicon3d') {
    // Diamond-cubic tetrahedral unit of Silicon
    const center = addA(CPK.Si, 0, 0, 0);
    const dirs = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    dirs.forEach(([dx, dy, dz]) => {
      const n1 = addA(CPK.Si, dx * 62, dy * 62, dz * 62);
      bonds.push({ i: center, j: n1, width: 5 });
      // Secondary neighbors
      const n2 = addA({ ...CPK.Si, r: 12 }, dx * 124, dy * 62, dz * 62);
      const n3 = addA({ ...CPK.Si, r: 12 }, dx * 62, dy * 124, dz * 62);
      bonds.push({ i: n1, j: n2, width: 3.5 }, { i: n1, j: n3, width: 3.5 });
    });
  } else if (kind === 'h2_3d') {
    // 3 diatomic H2 molecules in 3D space
    const pairs = [
      [[-36, 0, 0], [36, 0, 0], 26],
      [[-120, -75, -55], [-80, -45, -35], 16],
      [[95, 65, 50], [135, 90, 25], 16],
    ];
    for (const [p1, p2, r] of pairs) {
      const a = addA({ ...CPK.H, r, label: 'H' }, p1[0], p1[1], p1[2], { glow: r > 20 });
      const b = addA({ ...CPK.H, r, label: 'H' }, p2[0], p2[1], p2[2], { glow: r > 20 });
      bonds.push({ i: a, j: b, width: r > 20 ? 8 : 4.5, color: 'rgba(186,230,253,0.8)' });
    }
  } else {
    // Metallic 3x3x3 3D Lattice (Cu / Au)
    const spec = mat.symbol === 'Au' ? CPK.Au : CPK.Cu;
    const step = 66;
    const idxMap = new Map();
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const id = addA({ ...spec, label: `${spec.label}⁺` }, ix * step, iy * step, iz * step);
          idxMap.set(`${ix},${iy},${iz}`, id);
        }
      }
    }
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const id = idxMap.get(`${ix},${iy},${iz}`);
          if (ix < 1) bonds.push({ i: id, j: idxMap.get(`${ix + 1},${iy},${iz}`), width: 2, color: 'rgba(148,163,184,0.22)' });
          if (iy < 1) bonds.push({ i: id, j: idxMap.get(`${ix},${iy + 1},${iz}`), width: 2, color: 'rgba(148,163,184,0.22)' });
          if (iz < 1) bonds.push({ i: id, j: idxMap.get(`${ix},${iy},${iz + 1}`), width: 2, color: 'rgba(148,163,184,0.22)' });
        }
      }
    }
  }
  return { atoms, bonds };
}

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
  cap: 'Caps. 1, 19 e 20 — Estrutura da Matéria em Escalas 3D',
  title: 'Estrutura da Matéria: Viagem 3D pelas Escalas',
  desc: 'Compare materiais cotidianos (Água, Sal, Madeira, Sabão, Plástico, Cobre, Ouro) de 10⁻² m até 10⁻¹⁸ m. Arraste para girar moléculas, átomos, núcleos e quarks em 3D, ou clique na régua inferior para dar zoom.',

  init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
    const state = {
      matKey: 'Soap',
      focusZ: 0, // 0 = padrão do material; > 0 = elemento específico (Z=1..118)
      logScale: -8.8, // Starts right on 3D Molecule view so students immediately see 3D everyday molecules!
      targetLogScale: -8.8,
      atomModel: 'quantum',
      nucleonType: 'proton',
      temperature: 300,
      showForces: true,
      showBondElectrons: true,
      electricField: false,
      showLabels: true,
      playing: true,
      autoTour: false,
      t: 0,
      photonEvent: null,
      draggingRuler: false,
      selectedParticle: STANDARD_CELLS[0],
      grains: [],
      nucleons: [],
      freeElectrons: [],
      mol3D: { atoms: [], bonds: [] },
    };

    // Ruler hit-test region at bottom of canvas
    const isOverRuler = (mx, my) => my >= canvas.height - 46 && mx >= 18 && mx <= canvas.width - 18;

    // 3D Orbital Camera (disabled when clicking the bottom ruler or Standard Model table)
    const cam = createCamera3D(canvas, {
      rotX: 0.32,
      rotY: 0.4,
      autoSpin: 0.28,
      focal: 680,
      canDrag: (mx, my) => !isOverRuler(mx, my) && state.logScale > -16.8,
    });

    // Deterministic seeded PRNG
    let seed = 1337;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    for (let i = 0; i < 24; i++) {
      state.grains.push({ x: 0.08 + rand() * 0.84, y: 0.08 + rand() * 0.84, angle: rand() * Math.PI, shade: (rand() - 0.5) * 28 });
    }
    for (let i = 0; i < 32; i++) {
      state.freeElectrons.push({
        x: (rand() - 0.5) * 220,
        y: (rand() - 0.5) * 220,
        z: (rand() - 0.5) * 220,
        vx: (rand() - 0.5) * 90,
        vy: (rand() - 0.5) * 90,
        vz: (rand() - 0.5) * 90,
      });
    }

    function getActiveAtom(mat) {
      if (state.focusZ > 0) {
        const el = getElementByZ(state.focusZ);
        if (el) {
          return {
            focusAtom: el.name,
            symbol: el.sym,
            Z: el.z,
            N: el.neutrons,
            A: el.A,
            shells: el.shells,
          };
        }
      }
      return {
        focusAtom: mat.focusAtom,
        symbol: mat.symbol,
        Z: mat.Z,
        N: mat.N,
        A: mat.A,
        shells: mat.shells,
      };
    }

    function rebuildMaterial() {
      const mat = MATERIALS[state.matKey];
      state.mol3D = buildMolecule3D(mat.molKind, mat);

      // Rebuild 3D Nucleus for active focus atom (default of material or user-chosen Z)
      const atom = getActiveAtom(mat);
      const total = Math.min(atom.A, 48);
      const protonsVis = atom.A === 1 ? 1 : Math.max(1, Math.round((atom.Z / atom.A) * total));
      const list = [];
      let s = atom.Z * 97 + atom.A * 13;
      const r2 = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      for (let i = 0; i < total; i++) {
        if (total === 1) {
          list.push({ x: 0, y: 0, z: 0, isProton: true, phase: 0 });
        } else {
          const shellR = Math.cbrt((i + 0.5) / total);
          const phi = Math.acos(1 - 2 * ((i * 0.6180339887) % 1));
          const theta = 2 * Math.PI * i * 0.38196601125;
          list.push({
            x: shellR * Math.sin(phi) * Math.cos(theta),
            y: shellR * Math.sin(phi) * Math.sin(theta),
            z: shellR * Math.cos(phi),
            isProton: i < protonsVis,
            phase: r2() * Math.PI * 2,
          });
        }
      }
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(r2() * (i + 1));
        const tmp = list[i].isProton;
        list[i].isProton = list[j].isProton;
        list[j].isProton = tmp;
      }
      state.nucleons = list;
    }
    rebuildMaterial();

    // --- Action buttons ---
    const tourBtn = document.createElement('button');
    tourBtn.className = 'btn primary';
    tourBtn.textContent = '▶ Viagem Automática';
    tourBtn.onclick = () => {
      state.autoTour = !state.autoTour;
      if (state.autoTour && state.logScale <= -17.3) {
        state.logScale = -2.0;
        state.targetLogScale = -2.0;
      }
      tourBtn.textContent = state.autoTour ? '⏸ Parar Viagem' : '▶ Viagem Automática';
    };

    const photonBtn = document.createElement('button');
    photonBtn.className = 'btn';
    photonBtn.textContent = '✨ Excitar Átomo';
    photonBtn.onclick = () => {
      state.autoTour = false;
      tourBtn.textContent = '▶ Viagem Automática';
      if (state.targetLogScale > -9.6 || state.targetLogScale < -11.4) {
        state.targetLogScale = -10.2;
      }
      state.photonEvent = { progress: 0 };
    };

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'btn';
    pauseBtn.textContent = 'Pausar';
    pauseBtn.onclick = () => {
      state.playing = !state.playing;
      pauseBtn.textContent = state.playing ? 'Pausar' : 'Continuar';
    };

    actionsEl.append(tourBtn, photonBtn, pauseBtn);

    // --- Controls ---
    addSelect(controlsEl, {
      label: 'Material do Cotidiano / Elemento',
      value: state.matKey,
      options: [
        { value: 'Soap', label: '🧼 Sabão (Estearato — Anfifílica)' },
        { value: 'Wood', label: '🪵 Madeira (Celulose — Isolante)' },
        { value: 'Water', label: '💧 Água (H₂O — Dipolo Polar)' },
        { value: 'Salt', label: '🧂 Sal de Cozinha (NaCl — Iônico)' },
        { value: 'Plastic', label: '🧴 Plástico (Polietileno — Isolante)' },
        { value: 'Glass', label: '🪟 Vidro (Sílica SiO₂ — Amorfo)' },
        { value: 'Graphite', label: '✏️ Grafite (C — Condutor em Folhas)' },
        { value: 'Cu', label: '🔌 Cobre (Cu — Condutor Metálico)' },
        { value: 'Au', label: '🥇 Ouro (Au — Lâmina de Rutherford)' },
        { value: 'Si', label: '💻 Silício (Si — Semicondutor)' },
        { value: 'H', label: '🎈 Hidrogênio (H₂ — Gás Simples)' },
      ],
      onChange: (v) => {
        state.matKey = v;
        rebuildMaterial();
        refreshInfoBox();
      },
    });

    const atomSel = addSelect(controlsEl, {
      label: 'Átomo em Foco (Zoom 10⁻¹⁰ / 10⁻¹⁴ m)',
      value: '0',
      options: [
        { value: '0', label: 'Padrão do Material (Automático)' },
        { value: '1', label: 'Hidrogênio (H • Z=1)' },
        { value: '2', label: 'Hélio (He • Z=2)' },
        { value: '6', label: 'Carbono (C • Z=6)' },
        { value: '7', label: 'Nitrogênio (N • Z=7)' },
        { value: '8', label: 'Oxigênio (O • Z=8)' },
        { value: '11', label: 'Sódio (Na • Z=11)' },
        { value: '14', label: 'Silício (Si • Z=14)' },
        { value: '17', label: 'Cloro (Cl • Z=17)' },
        { value: '26', label: 'Ferro (Fe • Z=26)' },
        { value: '29', label: 'Cobre (Cu • Z=29)' },
        { value: '47', label: 'Prata (Ag • Z=47)' },
        { value: '79', label: 'Ouro (Au • Z=79)' },
        { value: '92', label: 'Urânio (U • Z=92)' },
      ],
      onChange: (v) => {
        state.focusZ = parseInt(v, 10) || 0;
        rebuildMaterial();
        refreshInfoBox();
      },
    });

    function applyExternalFocusAtom(el) {
      if (!el || !el.z) return;
      const val = String(el.z);
      if (!Array.from(atomSel.options).some((o) => o.value === val)) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = `${el.name} (${el.sym} • Z=${el.z})`;
        atomSel.appendChild(opt);
      }
      atomSel.value = val;
      state.focusZ = el.z;
      state.autoTour = false;
      tourBtn.textContent = '▶ Viagem Automática';
      state.targetLogScale = -10.2;
      rebuildMaterial();
      refreshInfoBox();
    }

    const onExternalFocusAtom = (ev) => applyExternalFocusAtom(ev.detail);
    window.addEventListener('fisicalab:focus-atom', onExternalFocusAtom);
    if (window.__fisicaLabFocusAtom) {
      const pending = window.__fisicaLabFocusAtom;
      window.__fisicaLabFocusAtom = null;
      applyExternalFocusAtom(pending);
    }

    const zoomSlider = addSlider(controlsEl, {
      label: 'Profundidade do Zoom (10⁻ˣ m)',
      min: 2.0, max: 18.0, step: 0.05, value: -state.logScale,
      format: (v) => `10^(−${v.toFixed(1)}) m`,
      onChange: (v) => {
        state.autoTour = false;
        tourBtn.textContent = '▶ Viagem Automática';
        state.targetLogScale = -v;
      },
    });

    const scaleBtns = addButtonGroup(controlsEl, {
      label: 'Saltar para Escala',
      columns: 2,
      value: 'molecule',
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

    addButtonGroup(controlsEl, {
      label: 'Modelo Atômico (10⁻¹⁰ m)',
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
      label: 'Mostrar elétrons da ligação química',
      checked: state.showBondElectrons,
      onChange: (v) => { state.showBondElectrons = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Mostrar forças e interações',
      checked: state.showForces,
      onChange: (v) => { state.showForces = v; },
    });

    addCheckbox(controlsEl, {
      label: 'Aplicar Campo Elétrico (E) externo',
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
      const mat = MATERIALS[state.matKey];
      lastLevelId = lv.id;
      scaleBtns.setActive(lv.id);

      let body = '';
      const atom = getActiveAtom(mat);
      if (lv.id === 'macro') body = mat.descMacro;
      else if (lv.id === 'micro') body = mat.descMicro;
      else if (lv.id === 'molecule') body = mat.descMol;
      else if (lv.id === 'atom') body = `Átomo em foco: <strong>${atom.focusAtom} (${atom.symbol})</strong> — ${atom.Z}p⁺, ${atom.N}n⁰, ${atom.Z}e⁻ em ${atom.shells.length} camada(s). Clique para excitar um elétron!`;
      else if (lv.id === 'void') body = 'Mais de 99,9999999999% do átomo é espaço vazio permeado por campos eletromagnéticos.';
      else if (lv.id === 'nucleus') body = `Núcleo de <strong>${atom.focusAtom} (${atom.symbol})</strong> (${atom.Z}p⁺ + ${atom.N}n⁰). A Força Nuclear Forte vence a repulsão entre prótons.`;
      else if (lv.id === 'nucleon') body = 'Prótons (uud) e nêutrons (udd) são formados por 3 quarks confinados por glúons (energia dos glúons gera ~99% da massa!).';
      else body = `Selecionada: <strong>${state.selectedParticle.name} (${state.selectedParticle.sym})</strong> — ${state.selectedParticle.role}`;

      infoBox.innerHTML = `
        <h4>${lv.title}</h4>
        <p>${body}</p>
        <div class="meta-row"><span>Força:</span><strong>${lv.force}</strong></div>
        <div class="meta-row"><span>Energia:</span><strong>${lv.energy}</strong></div>
        <div class="meta-row"><span>Dica:</span><span>${lv.analogy}</span></div>
      `;
    }
    refreshInfoBox();

    // --- Interactive Canvas Listeners (Wheel, Ruler Drag, Click Atom, Click Standard Model) ---
    const updateRulerFromX = (mx) => {
      const rx = 28;
      const rw = canvas.width - 56;
      const frac = Math.max(0, Math.min(1, (mx - rx) / rw));
      state.autoTour = false;
      tourBtn.textContent = '▶ Viagem Automática';
      state.targetLogScale = -2.0 - frac * 16.0;
    };

    const onWheel = (e) => {
      e.preventDefault();
      state.autoTour = false;
      tourBtn.textContent = '▶ Viagem Automática';
      // Scroll UP (deltaY < 0) = ZOOM IN (more negative exponent toward 10^-18 m)
      const delta = e.deltaY > 0 ? 0.45 : -0.45;
      state.targetLogScale = Math.max(-18.0, Math.min(-2.0, state.targetLogScale + delta));
    };

    const onPointerDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my = (e.clientY - rect.top) * (canvas.height / rect.height);

      if (isOverRuler(mx, my)) {
        state.draggingRuler = true;
        updateRulerFromX(mx);
        return;
      }

      // Click on Standard Model table cells at 10^-17 .. 10^-18
      if (state.logScale < -16.6) {
        const tx = 355, ty = 56, cellW = 84, cellH = 54, gap = 8;
        for (const cell of STANDARD_CELLS) {
          const x = tx + cell.c * (cellW + gap);
          const y = ty + cell.r * (cellH + gap);
          if (mx >= x && mx <= x + cellW && my >= y && my <= y + cellH) {
            state.selectedParticle = cell;
            refreshInfoBox();
            return;
          }
        }
      }
    };

    const onPointerMove = (e) => {
      if (!state.draggingRuler) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
      updateRulerFromX(mx);
    };

    const onPointerUp = (e) => {
      if (state.draggingRuler) {
        state.draggingRuler = false;
        return;
      }
      // If it was a short click (not a 3D drag) at Atomic scale, fire photon excitation!
      if (e.target !== canvas) return;
      if (cam.movedDist < 6 && state.logScale <= -9.5 && state.logScale >= -11.5) {
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
        const my = (e.clientY - rect.top) * (canvas.height / rect.height);
        if (!isOverRuler(mx, my)) {
          state.photonEvent = { progress: 0 };
        }
      }
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    function update(dt) {
      if (state.playing) state.t += dt;

      // Water dipole aligns gently with external E field if enabled!
      if (state.electricField && state.matKey === 'Water' && state.logScale < -7.0 && state.logScale > -9.6 && !cam.dragging) {
        cam.rotY += (0 - cam.rotY) * Math.min(1, dt * 3.5);
        cam.rotX += (0 - cam.rotX) * Math.min(1, dt * 3.5);
      } else {
        cam.update(dt, state.playing);
      }

      if (state.autoTour) {
        state.targetLogScale -= dt * 0.72;
        if (state.targetLogScale <= -17.8) {
          state.targetLogScale = -17.8;
          state.autoTour = false;
          tourBtn.textContent = '▶ Viagem Automática';
        }
      }

      const diff = state.targetLogScale - state.logScale;
      if (Math.abs(diff) > 0.002) {
        state.logScale += diff * Math.min(1, dt * 6.5);
        zoomSlider.setDisplayValue(-state.logScale);
      } else {
        state.logScale = state.targetLogScale;
        zoomSlider.setDisplayValue(-state.logScale);
      }

      const lv = getLevelForExp(state.logScale);
      if (lv.id !== lastLevelId) refreshInfoBox();

      // Update 3D free conduction electrons
      if (state.playing) {
        const thermalV = Math.sqrt(state.temperature / 300);
        const mat = MATERIALS[state.matKey];
        const driftX = state.electricField && mat.freeElectrons ? 130 : 0;
        for (const fe of state.freeElectrons) {
          fe.x += (fe.vx * thermalV + driftX) * dt;
          fe.y += fe.vy * thermalV * dt;
          fe.z += fe.vz * thermalV * dt;
          if (fe.x > 120) fe.x -= 240;
          if (fe.x < -120) fe.x += 240;
          if (fe.y > 120) fe.y -= 240;
          if (fe.y < -120) fe.y += 240;
          if (fe.z > 120) fe.z -= 240;
          if (fe.z < -120) fe.z += 240;
        }
      }

      if (state.photonEvent && state.playing) {
        state.photonEvent.progress += dt * 0.58;
        if (state.photonEvent.progress >= 1.8) state.photonEvent = null;
      }

      const mat = MATERIALS[state.matKey];
      const atom = getActiveAtom(mat);
      const rNucleus = 1.2 * Math.cbrt(atom.A);
      setTelemetry(telemetryEl, [
        ['Escala', formatScale(state.logScale)],
        ['Material', `${mat.name} (${mat.formula})`],
        ['Foco Atômico', `${atom.symbol} (Z=${atom.Z}, A=${atom.A})`],
        ['R núcleo', `${rNucleus.toFixed(2)} fm`],
        ['Interação', 'Arraste = girar 3D | Scroll = zoom'],
      ]);
    }

    // =========================================================================
    // LAYER RENDERERS
    // =========================================================================

    function drawMacroLayer(alpha, w, h, mat) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const zoomFactor = Math.pow(10, (-2.0 - state.logScale) * 0.65);
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoomFactor, zoomFactor);
      ctx.translate(-w / 2, -h / 2);

      const cx = w / 2, cy = h / 2;

      if (mat.macroKind === 'water') {
        const grad = ctx.createRadialGradient(cx - 40, cy - 40, 12, cx, cy, 155);
        grad.addColorStop(0, '#e0f2fe');
        grad.addColorStop(0.35, '#38bdf8');
        grad.addColorStop(0.85, '#0369a1');
        grad.addColorStop(1, '#082f49');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 150);
        ctx.bezierCurveTo(cx + 125, cy - 20, cx + 145, cy + 135, cx, cy + 135);
        ctx.bezierCurveTo(cx - 145, cy + 135, cx - 125, cy - 20, cx, cy - 150);
        ctx.fill();
      } else if (mat.macroKind === 'salt') {
        // 3D-looking crystalline salt cube
        const s = 105;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.fillRect(cx - s, cy - s + 25, s * 1.6, s * 1.6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.moveTo(cx - s, cy - s + 25);
        ctx.lineTo(cx - s + 48, cy - s - 22);
        ctx.lineTo(cx + s * 0.6 + 48, cy - s - 22);
        ctx.lineTo(cx + s * 0.6, cy - s + 25);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.beginPath();
        ctx.moveTo(cx + s * 0.6, cy - s + 25);
        ctx.lineTo(cx + s * 0.6 + 48, cy - s - 22);
        ctx.lineTo(cx + s * 0.6 + 48, cy + s * 0.6 - 22);
        ctx.lineTo(cx + s * 0.6, cy + s * 0.6 + 25);
        ctx.closePath();
        ctx.fill();
      } else if (mat.macroKind === 'wood') {
        const bw = 480, bh = 185, bx = cx - bw / 2, by = cy - bh / 2;
        const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
        grad.addColorStop(0, '#78350f');
        grad.addColorStop(0.5, '#b45309');
        grad.addColorStop(1, '#451a03');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 14);
        ctx.fill();
        // Wood grain curves
        ctx.strokeStyle = 'rgba(69, 26, 3, 0.48)';
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 14; k++) {
          const y0 = by + 12 + k * 13;
          ctx.beginPath();
          for (let x = bx + 6; x < bx + bw - 6; x += 20) {
            const wy = y0 + Math.sin(x * 0.02 + k) * 6;
            if (x === bx + 6) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }
      } else if (mat.macroKind === 'soap') {
        const bw = 340, bh = 175, bx = cx - bw / 2, by = cy - bh / 2;
        const grad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
        grad.addColorStop(0, '#fbcfe8');
        grad.addColorStop(0.5, '#f472b6');
        grad.addColorStop(1, '#be185d');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 48);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Floating soap bubbles
        for (let i = 0; i < 12; i++) {
          const bx2 = cx - 220 + ((i * 83) % 440);
          const by2 = cy - 130 + ((i * 59) % 260) + Math.sin(state.t * 2 + i) * 6;
          const br = 12 + (i % 4) * 7;
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
          ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
          ctx.beginPath();
          ctx.arc(bx2, by2, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (mat.macroKind === 'plastic') {
        const bw = 420, bh = 180, bx = cx - bw / 2, by = cy - bh / 2;
        const grad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
        grad.addColorStop(0.5, 'rgba(186, 230, 253, 0.25)');
        grad.addColorStop(1, 'rgba(14, 165, 233, 0.45)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (mat.macroKind === 'gas') {
        const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 195);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.05)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 175, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Metallic bar (Cu / Au / Si)
        const barW = 500, barH = 175, bx = cx - barW / 2, by = cy - barH / 2;
        const grad = ctx.createLinearGradient(bx, by, bx, by + barH);
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(0.24, mat.color);
        grad.addColorStop(0.46, mat.shine);
        grad.addColorStop(0.76, mat.color);
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx, by, barW, barH, 24);
        ctx.fill();
      }

      // Zoom reticle
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (state.showLabels) {
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${mat.name} (${mat.formula}) — ${mat.type}`, cx, cy - 135);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillText(`ρ = ${mat.density}  •  Use o scroll ou clique na régua para mergulhar`, cx, cy + 150);
      }
      ctx.restore();
    }

    function drawMicroLayer(alpha, w, h, mat) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = w / 2, cy = h / 2;

      if (mat.microKind === 'micelle') {
        // Soap Micelle trapping an oil droplet in the center!
        const oilGrad = ctx.createRadialGradient(cx - 15, cy - 15, 5, cx, cy, 62);
        oilGrad.addColorStop(0, '#fef08a');
        oilGrad.addColorStop(1, '#ca8a04');
        ctx.fillStyle = oilGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 58, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#422006';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Gordura', cx, cy - 3);
        ctx.fillText('(apolar)', cx, cy + 12);

        const count = 26;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + state.t * 0.25;
          const x1 = cx + Math.cos(ang) * 60;
          const y1 = cy + Math.sin(ang) * 60;
          const x2 = cx + Math.cos(ang) * 142;
          const y2 = cy + Math.sin(ang) * 142;

          // Hydrophobic zigzag tail pointing into oil
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (let s = 0; s <= 6; s++) {
            const f = s / 6;
            const perp = (s % 2 === 0 ? 1 : -1) * 4;
            const px = x1 + (x2 - x1) * f - Math.sin(ang) * perp;
            const py = y1 + (y2 - y1) * f + Math.cos(ang) * perp;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Hydrophilic polar head pointing outward to water
          drawSphere3D(ctx, x2, y2, 11, '#fbcfe8', '#ec4899', '#831843', '−');
        }
        if (state.showLabels) {
          ctx.fillStyle = '#38bdf8';
          ctx.font = '12px JetBrains Mono, monospace';
          ctx.fillText('ÁGUA (polar) ao redor da micela', cx, 42);
        }
      } else if (mat.microKind === 'woodFibers') {
        // Microscopic plant cellulose fibers
        for (let i = 0; i < 16; i++) {
          const yBase = 55 + i * 26;
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(217, 119, 6, 0.55)' : 'rgba(180, 83, 9, 0.45)';
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let x = 40; x <= w - 40; x += 24) {
            const y = yBase + Math.sin(x * 0.015 + i * 0.9) * 10;
            if (x === 40) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        if (state.showLabels) {
          ctx.fillStyle = '#fef3c7';
          ctx.font = '600 13px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Microfibras de Celulose (parede celular da madeira)', cx, 36);
        }
      } else if (mat.microKind === 'polymerWeb') {
        // Entangled polymer spaghetti strands
        for (let i = 0; i < 12; i++) {
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(129, 140, 248, 0.45)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          for (let s = 0; s <= 24; s++) {
            const x = 60 + (s / 24) * (w - 120);
            const y = 70 + ((i * 47) % 340) + Math.sin(s * 0.6 + i * 1.4 + state.t * 0.8) * 38;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        if (state.showLabels) {
          ctx.fillStyle = '#e8eefc';
          ctx.font = '600 13px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Cadeias poliméricas emaranhadas de Polietileno', cx, 36);
        }
      } else if (mat.microKind === 'hbonds') {
        // Microscopic H2O clusters linked by dashed H-bonds
        for (let i = 0; i < 16; i++) {
          const x = 100 + (i % 4) * 195 + Math.sin(state.t * 1.5 + i) * 12;
          const y = 95 + Math.floor(i / 4) * 98 + Math.cos(state.t * 1.3 + i) * 10;
          drawSphere3D(ctx, x, y, 12, '#fca5a5', '#ef4444', '#7f1d1d', '');
          drawSphere3D(ctx, x - 13, y + 11, 7, '#fff', '#e2e8f0', '#64748b', '');
          drawSphere3D(ctx, x + 13, y + 11, 7, '#fff', '#e2e8f0', '#64748b', '');
          if (i % 4 < 3) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(x + 18, y + 8);
            ctx.lineTo(x + 175, y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        if (state.showLabels) {
          ctx.fillStyle = '#e8eefc';
          ctx.font = '600 13px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Pontes de Hidrogênio entre moléculas de Água', cx, 36);
        }
      } else if (mat.microKind === 'saltCubes') {
        for (let i = 0; i < 10; i++) {
          const x = 110 + (i % 5) * 145;
          const y = 135 + Math.floor(i / 5) * 185;
          const sz = 52 + (i % 3) * 14;
          ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x - sz / 2, y - sz / 2, sz, sz);
          ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
        }
        if (state.showLabels) {
          ctx.fillStyle = '#e8eefc';
          ctx.font = '600 13px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Microcristais Cúbicos de Cloreto de Sódio (NaCl)', cx, 36);
        }
      } else {
        // Polycrystalline metal grains
        for (let i = 0; i < state.grains.length; i++) {
          const g = state.grains[i];
          const gx = g.x * w, gy = g.y * h;
          ctx.beginPath();
          for (let s = 0; s < 7; s++) {
            const ang = g.angle + (s / 7) * Math.PI * 2;
            const rr = 95 * (0.78 + 0.22 * Math.sin(i * 3 + s * 2));
            const px = gx + Math.cos(ang) * rr;
            const py = gy + Math.sin(ang) * rr;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.save();
          ctx.globalAlpha = alpha * 0.28;
          ctx.fillStyle = mat.color;
          ctx.fill();
          ctx.restore();
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        if (state.showLabels) {
          ctx.fillStyle = '#e8eefc';
          ctx.font = '600 13px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Grãos Policristalinos de ${mat.name}`, cx, 36);
        }
      }
      ctx.restore();
    }

    function drawMolecule3DLayer(alpha, w, h, mat) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = w / 2, cy = h / 2 - 4;
      const zoomScale = Math.pow(10, (-8.8 - state.logScale) * 0.55);
      const vibAmp = (state.temperature / 300) * 2.8;

      // Apply thermal vibration to atoms
      const vibratedAtoms = state.mol3D.atoms.map((a, idx) => ({
        ...a,
        x: a.x + Math.sin(state.t * 8.5 + idx * 1.9) * vibAmp,
        y: a.y + Math.cos(state.t * 7.8 + idx * 2.3) * vibAmp,
        z: a.z + Math.sin(state.t * 8.1 + idx * 1.3) * vibAmp,
      }));

      // Include free conduction electrons in the same 3D space for metals!
      const extraElectrons = mat.freeElectrons
        ? state.freeElectrons.map((fe) => ({
            x: fe.x, y: fe.y, z: fe.z,
            r: 4.5, light: '#e0f2fe', main: '#38bdf8', dark: '#0284c7', glow: true,
          }))
        : [];

      // Atomic Chemical Bond Visualization: shared valence electron pairs (covalent) or transfer (ionic)!
      const bondElectrons = [];
      if (state.showBondElectrons && !mat.freeElectrons) {
        if (mat.key === 'Salt') {
          // Ionic bond: show valence electron transferring from Na+ to Cl- along nearest pairs
          for (let bIdx = 0; bIdx < Math.min(6, state.mol3D.bonds.length); bIdx++) {
            const b = state.mol3D.bonds[bIdx];
            const a = vibratedAtoms[b.i], c = vibratedAtoms[b.j];
            if (!a || !c) continue;
            const isANa = a.label === 'Na⁺';
            const src = isANa ? a : c;
            const dst = isANa ? c : a;
            const frac = (state.t * 0.75 + bIdx * 0.27) % 1;
            const arc = Math.sin(frac * Math.PI) * 18;
            bondElectrons.push({
              x: src.x + (dst.x - src.x) * frac,
              y: src.y + (dst.y - src.y) * frac - arc,
              z: src.z + (dst.z - src.z) * frac,
              r: 4.6, light: '#fef08a', main: '#fbbf24', dark: '#b45309', glow: true,
            });
          }
        } else {
          // Covalent bond: figure-8 shared valence electron pairs oscillating between bonded nuclei!
          const maxShow = Math.min(18, state.mol3D.bonds.length);
          for (let bIdx = 0; bIdx < maxShow; bIdx++) {
            const b = state.mol3D.bonds[bIdx];
            const a = vibratedAtoms[b.i], c = vibratedAtoms[b.j];
            if (!a || !c) continue;
            const dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z;
            const len = Math.hypot(dx, dy, dz) || 1;
            // Perpendicular vector for figure-8 orbital excursion
            let px = -dy, py = dx, pz = 0;
            const plen = Math.hypot(px, py, pz);
            if (plen < 0.01) { px = 0; py = -dz; pz = dy; }
            const pNorm = Math.hypot(px, py, pz) || 1;
            px /= pNorm; py /= pNorm; pz /= pNorm;
            // Polar bias in Water (H2O): electrons spend more time near Oxygen (δ-)
            const bias = mat.key === 'Water' ? (a.label === 'O' ? -0.18 : c.label === 'O' ? 0.18 : 0) : 0;
            const pairs = b.double ? 2 : 1;
            for (let p = 0; p < pairs; p++) {
              for (let eSide = 0; eSide < 2; eSide++) {
                const ph = state.t * 3.1 + bIdx * 0.9 + p * 1.4 + eSide * Math.PI;
                const u = 0.5 + bias + 0.44 * Math.sin(ph); // travels between atom A and atom B
                const lateral = Math.sin(2 * ph) * (10 + p * 6); // figure-8 loop passing right through overlap!
                bondElectrons.push({
                  x: a.x + dx * u + px * lateral,
                  y: a.y + dy * u + py * lateral,
                  z: a.z + dz * u + pz * lateral,
                  r: 4.2, light: '#ffffff', main: eSide === 0 ? '#38bdf8' : '#fbbf24', dark: '#0369a1', glow: true,
                });
              }
            }
          }
        }
      }

      renderScene3D(ctx, cam, cx, cy, zoomScale, [...vibratedAtoms, ...extraElectrons, ...bondElectrons], state.mol3D.bonds);

      // Shared electron overlap glow & bond mechanism pill
      if (state.showBondElectrons && state.showLabels) {
        if (mat.key === 'Water') {
          const oAtom = vibratedAtoms[0];
          if (oAtom) {
            const op = cam.project(oAtom.x, oAtom.y - 30, oAtom.z, cx, cy, zoomScale);
            ctx.fillStyle = '#f87171';
            ctx.font = 'bold 12px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('δ⁻ (atrai e⁻)', op.sx, op.sy);
          }
        }
        const bondMsg = mat.freeElectrons
          ? 'Ligação Metálica: cátions fixos + mar de elétrons livres (e⁻)'
          : mat.key === 'Salt'
          ? 'Ligação Iônica: transferência de e⁻ (Na → Cl) formando Na⁺ e Cl⁻'
          : mat.key === 'Water'
          ? 'Ligação Covalente Polar: pares de e⁻ compartilhados puxados para o O (δ⁻)'
          : 'Ligação Covalente: pares de elétrons (e⁻) compartilhados em órbita entre os átomos';
        ctx.fillStyle = 'rgba(12, 19, 36, 0.82)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cx - 260, h - 78, 520, 24, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#bae6fd';
        ctx.font = '600 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(bondMsg, cx, h - 62);
      }

      // External Electric Field overlay
      if (state.electricField && state.showForces) {
        drawArrow(ctx, w - 110, 62, w - 210, 62, '#fbbf24', 3);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        const msg = mat.freeElectrons
          ? 'Campo E → Elétrons livres derivam (corrente!)'
          : mat.key === 'Water'
          ? 'Campo E → Dipolo H₂O gira e se alinha!'
          : 'Campo E → Isolante (elétrons presos)';
        ctx.fillText(msg, w - 165, 48);
      }

      if (state.showLabels) {
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Estrutura 3D: ${mat.name} (${mat.formula})  •  Arraste com o mouse para girar!`, cx, 32);
        if (mat.key === 'Soap') {
          const tailP = cam.project(-140, -52, 0, cx, cy, zoomScale);
          const headP = cam.project(155, -52, 0, cx, cy, zoomScale);
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText('Cauda Apolar (gordura)', tailP.sx, tailP.sy);
          ctx.fillStyle = '#f472b6';
          ctx.fillText('Cabeça Polar (água)', headP.sx, headP.sy);
        }
      }
      ctx.restore();
    }

    function drawAtom3DLayer(alpha, w, h, mat) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = w / 2, cy = h / 2;
      const zoomScale = Math.pow(10, (-10.2 - state.logScale) * 0.6);

      const atom = getActiveAtom(mat);
      const shells = atom.shells;
      const maxR = 175;
      const minR = 52;
      const shellStep = shells.length > 1 ? (maxR - minR) / (shells.length - 1) : 0;

      // Quantum cloud glow
      if (state.atomModel === 'quantum') {
        const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, (maxR + 30) * zoomScale);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
        grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
        grad.addColorStop(0.85, 'rgba(129, 140, 248, 0.09)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR + 30) * zoomScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw 3D tilted orbital ellipses and collect electrons for z-sorting
      const drawItems = [{
        z: 0,
        draw: () => {
          const np = cam.project(0, 0, 0, cx, cy, zoomScale);
          drawSphere3D(ctx, np.sx, np.sy, 11 * np.scale * zoomScale, '#fef08a', '#ef4444', '#7f1d1d', '');
        },
      }];

      shells.forEach((count, sIdx) => {
        const r = shells.length === 1 ? 112 : minR + sIdx * shellStep;
        const tiltX = (sIdx * 0.55) % Math.PI;
        const tiltZ = (sIdx * 0.85) % Math.PI;

        // Draw 3D ring path
        ctx.strokeStyle = state.atomModel === 'bohr' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = state.atomModel === 'bohr' ? 1.5 : 1;
        ctx.beginPath();
        for (let k = 0; k <= 48; k++) {
          const a = (k / 48) * Math.PI * 2;
          const lx = Math.cos(a) * r;
          const ly = Math.sin(a) * r * Math.cos(tiltX);
          const lz = Math.sin(a) * r * Math.sin(tiltX);
          const rx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
          const ry = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
          const p = cam.project(rx, ry, lz, cx, cy, zoomScale);
          if (k === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();

        const speed = (1.55 / (sIdx + 1)) * (sIdx % 2 === 0 ? 1 : -1);
        for (let eIdx = 0; eIdx < count; eIdx++) {
          const isExcited =
            state.photonEvent &&
            sIdx === shells.length - 1 &&
            eIdx === 0 &&
            state.photonEvent.progress > 0.5 &&
            state.photonEvent.progress < 1.25;
          const er = r + (isExcited ? 34 : 0);
          const a = state.t * speed + (eIdx / count) * Math.PI * 2 + sIdx;
          const lx = Math.cos(a) * er;
          const ly = Math.sin(a) * er * Math.cos(tiltX);
          const lz = Math.sin(a) * er * Math.sin(tiltX);
          const rx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
          const ry = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
          const p = cam.project(rx, ry, lz, cx, cy, zoomScale);

          drawItems.push({
            z: p.z,
            draw: () => {
              if (state.showForces && sIdx === shells.length - 1 && eIdx === 0) {
                const dx = cx - p.sx, dy = cy - p.sy;
                const d = Math.hypot(dx, dy) || 1;
                drawArrow(ctx, p.sx, p.sy, p.sx + (dx / d) * 32, p.sy + (dy / d) * 32, '#f87171', 2);
              }
              drawSphere3D(
                ctx, p.sx, p.sy, 5 * p.scale * zoomScale,
                '#ffffff', isExcited ? '#fbbf24' : '#38bdf8', '#0369a1', ''
              );
            },
          });
        }
      });

      drawItems.sort((a, b) => a.z - b.z);
      for (const it of drawItems) it.draw();

      // Atomic-Scale Chemical Bond Visualization (valence electron sharing / transfer with neighbor!)
      if (state.showBondElectrons) {
        const bondDist = (shells.length === 1 ? 155 : maxR + 75);
        const nbP = cam.project(bondDist, 0, 0, cx, cy, zoomScale);
        const midP = cam.project(bondDist * 0.5, 0, 0, cx, cy, zoomScale);

        // Shared orbital overlap glow between the two atoms
        ctx.save();
        const ovGrad = ctx.createRadialGradient(midP.sx, midP.sy, 4, midP.sx, midP.sy, 58 * zoomScale);
        ovGrad.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
        ovGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = ovGrad;
        ctx.beginPath(); ctx.arc(midP.sx, midP.sy, 58 * zoomScale, 0, Math.PI * 2); ctx.fill();

        // Neighbor atom valence shell + nucleus
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(nbP.sx, nbP.sy, 54 * nbP.scale * zoomScale, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        drawSphere3D(ctx, nbP.sx, nbP.sy, 9 * nbP.scale * zoomScale, '#cbd5e1', '#64748b', '#1e293b', '');

        // Figure-8 shared bonding electron pair (or ionic transfer for Salt)
        for (let eIdx = 0; eIdx < 2; eIdx++) {
          const ph = state.t * 2.8 + eIdx * Math.PI;
          const bx3 = mat.key === 'Salt'
            ? ((state.t * 0.65 + eIdx * 0.5) % 1) * bondDist
            : bondDist * (0.5 + 0.46 * Math.sin(ph));
          const by3 = Math.sin(2 * ph) * 26;
          const bz3 = Math.cos(ph) * 18;
          const ep = cam.project(bx3, by3, bz3, cx, cy, zoomScale);
          ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 12;
          drawSphere3D(ctx, ep.sx, ep.sy, 5.5 * ep.scale * zoomScale, '#ffffff', '#fbbf24', '#b45309', '');
        }
        ctx.fillStyle = '#fde047'; ctx.font = 'bold 11px JetBrains Mono, monospace'; ctx.textAlign = 'center';
        ctx.fillText(mat.key === 'Salt' ? 'e⁻ transferido (Ligação Iônica)' : 'Par de e⁻ compartilhado (Ligação Química)', midP.sx, midP.sy - 46 * zoomScale);
        ctx.restore();
      }

      // Photon wave packet animation
      if (state.photonEvent) {
        const p = state.photonEvent.progress;
        const outerR = (shells.length === 1 ? 112 : maxR) * zoomScale;
        if (p < 0.5) {
          const px = cx - 290 + (p / 0.5) * (290 - outerR);
          drawWavePacket(ctx, px, cy, 40, '#a78bfa', 'h·f (absorvido)');
        } else if (p > 1.25) {
          const px = cx + outerR + ((p - 1.25) / 0.55) * 230;
          drawWavePacket(ctx, px, cy, 40, '#34d399', 'ΔE = h·f (emitido)');
        }
      }

      if (state.showLabels) {
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Átomo 3D: ${atom.focusAtom} (${atom.symbol}) — ${atom.Z}p⁺, ${atom.N}n⁰, ${atom.Z}e⁻`, cx, 32);
      }
      ctx.restore();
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
      const cx = w / 2, cy = h / 2;
      const rings = [42, 98, 168, 248];
      const labels = ['10⁻¹³ m', '10⁻¹² m', '10⁻¹¹ m', 'Camada K →'];
      rings.forEach((r, idx) => {
        ctx.strokeStyle = `rgba(129, 140, 248, ${0.26 - idx * 0.05})`;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (state.showLabels) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(labels[idx], cx + r + 8, cy - 4);
        }
      });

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
        ctx.fillText('99,9999999999% do átomo é espaço vazio (Experimento de Rutherford)', cx, 34);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '12px JetBrains Mono, monospace';
        ctx.fillText('Analogia: Átomo = Estádio (100 m)  |  Núcleo = Grão de areia (1 mm)', cx, h - 54);
      }
      ctx.restore();
    }

    function drawNucleus3DLayer(alpha, w, h, mat) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = w / 2, cy = h / 2;
      const atom = getActiveAtom(mat);
      const zoomScale = Math.pow(10, (-14.5 - state.logScale) * 0.55);
      const clusterR = atom.A === 1 ? 1 : 24 + Math.cbrt(atom.A) * 21;
      const nucR = atom.A === 1 ? 36 : 19;

      if (state.showForces) {
        const glow = ctx.createRadialGradient(cx, cy, clusterR * 0.3, cx, cy, (clusterR + 55) * zoomScale);
        glow.addColorStop(0, 'rgba(52, 211, 153, 0.22)');
        glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, (clusterR + 55) * zoomScale, 0, Math.PI * 2);
        ctx.fill();
      }

      const atoms = state.nucleons.map((n) => ({
        x: n.x * clusterR + Math.sin(state.t * 9 + n.phase) * 1.5,
        y: n.y * clusterR + Math.cos(state.t * 8.4 + n.phase) * 1.5,
        z: n.z * clusterR,
        r: nucR,
        light: n.isProton ? '#fecaca' : '#e2e8f0',
        main: n.isProton ? '#ef4444' : '#64748b',
        dark: n.isProton ? '#7f1d1d' : '#1e293b',
        label: n.isProton ? 'p⁺' : 'n⁰',
      }));
      renderScene3D(ctx, cam, cx, cy, zoomScale, atoms, []);

      if (state.showLabels) {
        const rFm = (1.2 * Math.cbrt(atom.A)).toFixed(2);
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Núcleo 3D de ${atom.focusAtom} (${atom.Z}p⁺ + ${atom.N}n⁰) • R ≈ ${rFm} fm`, cx, 32);
      }
      ctx.restore();
    }

    function drawQuarks3DLayer(alpha, w, h) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cx = w / 2, cy = h / 2;
      const zoomScale = Math.pow(10, (-15.8 - state.logScale) * 0.5);
      const isProton = state.nucleonType === 'proton';
      const bagR = 148 * zoomScale;

      const bagGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, bagR + 14);
      bagGrad.addColorStop(0, isProton ? 'rgba(239, 68, 68, 0.14)' : 'rgba(100, 116, 139, 0.16)');
      bagGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bagGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, bagR + 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isProton ? 'rgba(248, 113, 113, 0.45)' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, bagR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const specs = isProton
        ? [
            { label: 'u', sub: '+2/3', light: '#fca5a5', main: '#ef4444', dark: '#7f1d1d' },
            { label: 'u', sub: '+2/3', light: '#86efac', main: '#22c55e', dark: '#14532d' },
            { label: 'd', sub: '−1/3', light: '#93c5fd', main: '#3b82f6', dark: '#1e3a8a' },
          ]
        : [
            { label: 'u', sub: '+2/3', light: '#fca5a5', main: '#ef4444', dark: '#7f1d1d' },
            { label: 'd', sub: '−1/3', light: '#86efac', main: '#22c55e', dark: '#14532d' },
            { label: 'd', sub: '−1/3', light: '#93c5fd', main: '#3b82f6', dark: '#1e3a8a' },
          ];

      // 3D orbiting quarks
      const q3D = specs.map((q, idx) => {
        const ang = state.t * 1.1 + (idx * Math.PI * 2) / 3;
        const rad = 76 + Math.sin(state.t * 3 + idx * 2) * 12;
        const x = Math.cos(ang) * rad;
        const y = Math.sin(ang) * rad * 0.72;
        const z = Math.sin(ang * 1.5 + idx) * 58;
        return { ...q, x, y, z, p: cam.project(x, y, z, cx, cy, zoomScale) };
      });

      // Draw 3D wavy gluon flux tubes connecting the 3 quarks
      if (state.showForces) {
        const pairs = [[0, 1], [1, 2], [2, 0]];
        for (const [i, j] of pairs) {
          const a = q3D[i].p, b = q3D[j].p;
          const dx = b.sx - a.sx, dy = b.sy - a.sy;
          const dist = Math.hypot(dx, dy) || 1;
          const nx = -dy / dist, ny = dx / dist;
          const grad = ctx.createLinearGradient(a.sx, a.sy, b.sx, b.sy);
          grad.addColorStop(0, q3D[i].main);
          grad.addColorStop(0.5, '#fbbf24');
          grad.addColorStop(1, q3D[j].main);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let s = 0; s <= 32; s++) {
            const f = s / 32;
            const env = Math.sin(f * Math.PI);
            const wave = Math.sin(f * Math.PI * 10 - state.t * 14) * 8 * env;
            const px = a.sx + dx * f + nx * wave;
            const py = a.sy + dy * f + ny * wave;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }

      // Depth-sorted quarks
      q3D.sort((a, b) => a.p.z - b.p.z);
      for (const q of q3D) {
        const r = 24 * q.p.scale * zoomScale;
        ctx.save();
        ctx.shadowColor = q.main;
        ctx.shadowBlur = 16;
        drawSphere3D(ctx, q.p.sx, q.p.sy, r, q.light, q.main, q.dark, q.label);
        ctx.restore();
      }

      if (state.showLabels) {
        ctx.fillStyle = '#e8eefc';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        const eq = isProton
          ? 'Próton 3D (uud): (+2/3) + (+2/3) + (−1/3) = +1e  •  Arraste para girar'
          : 'Nêutron 3D (udd): (+2/3) + (−1/3) + (−1/3) = 0  •  Arraste para girar';
        ctx.fillText(eq, cx, 32);
      }
      ctx.restore();
    }

    function drawStandardModelLayer(alpha, w, h) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const px = 175, py = 185;

      // Quantum vacuum ripples
      for (let r = 18; r <= 108; r += 24) {
        const waveR = r + ((state.t * 24) % 24);
        const op = Math.max(0, 0.35 - (waveR / 135) * 0.35);
        ctx.strokeStyle = `rgba(129, 140, 248, ${op.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, waveR, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawSphere3D(ctx, px, py, 16, '#ffffff', state.selectedParticle.col, '#0f172a', state.selectedParticle.sym);

      // Selected particle detail card on bottom-left
      const sp = state.selectedParticle;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = sp.col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(24, 305, 308, 138, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sp.col;
      ctx.font = 'bold 15px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${sp.name} (${sp.sym})`, 38, 332);
      ctx.fillStyle = '#e8eefc';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(`Carga: ${sp.q}   |   Massa: ${sp.mass}`, 38, 354);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px Inter, sans-serif';
      // Simple word wrap for role
      const words = sp.role.split(' ');
      let line = '', ly = 380;
      for (const word of words) {
        if ((line + word).length > 38) {
          ctx.fillText(line, 38, ly);
          line = word + ' ';
          ly += 18;
        } else {
          line += word + ' ';
        }
      }
      if (line) ctx.fillText(line, 38, ly);

      // Interactive Standard Model table on right
      const tx = 355, ty = 56, cellW = 84, cellH = 54, gap = 8;
      ctx.fillStyle = '#e8eefc';
      ctx.font = '700 13px Inter, sans-serif';
      ctx.fillText('MODELO PADRÃO (clique em qualquer partícula)', tx, ty - 14);

      for (const cell of STANDARD_CELLS) {
        const x = tx + cell.c * (cellW + gap);
        const y = ty + cell.r * (cellH + gap);
        const isSel = cell.sym === sp.sym;
        ctx.fillStyle = isSel ? 'rgba(56, 189, 248, 0.22)' : 'rgba(18, 25, 48, 0.92)';
        ctx.strokeStyle = isSel ? '#ffffff' : cell.col;
        ctx.lineWidth = isSel ? 2.4 : 1.5;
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
        ctx.fillText(cell.q.replace(' e', ''), x + cellW - 6, y + 16);
        ctx.fillStyle = '#e8eefc';
        ctx.font = '10px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(cell.name.replace('Quark ', '').replace('Bóson ', ''), x + 8, y + 42);
      }

      // 4 Fundamental Forces bar
      const fy = ty + 4 * (cellH + gap) + 12;
      ctx.fillStyle = 'rgba(18, 25, 48, 0.9)';
      ctx.strokeStyle = '#26335c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx, fy, 452, 102, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.fillText('AS 4 FORÇAS FUNDAMENTAIS (Intensidade | Mediador | Alcance)', tx + 10, fy + 18);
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
        ctx.fillText(f[3], tx + 355, y);
      });
      ctx.restore();
    }

    function drawLogRuler(w, h) {
      const rx = 28, ry = h - 24, rw = w - 56;
      ctx.save();
      ctx.fillStyle = 'rgba(18, 25, 48, 0.92)';
      ctx.strokeStyle = state.draggingRuler ? '#38bdf8' : '#26335c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(rx - 10, ry - 14, rw + 20, 32, 8);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + rw, ry);
      ctx.stroke();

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

      const curFrac = (-2 - state.logScale) / 16;
      const curX = rx + curFrac * rw;
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(curX, ry, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Top-right scale bar
      const barW = 104, bx = w - barW - 18, by = 20;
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
      ctx.fillText(formatScale(state.logScale - 0.6).split('•')[1].trim(), bx + barW / 2, by + 16);
      ctx.restore();
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.65);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#050811');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const mat = MATERIALS[state.matKey];
      const e = state.logScale;

      const wMacro = e > -3.9 ? Math.min(1, (e - -3.9) / 1.4) : 0;
      const wMicro = bandWeight(e, -5.2, 2.3);
      const wMol = bandWeight(e, -8.5, 1.9);
      const wAtom = bandWeight(e, -10.4, 1.5);
      const wVoid = bandWeight(e, -12.5, 1.6);
      const wNucleus = bandWeight(e, -14.5, 1.3);
      const wQuark = bandWeight(e, -15.9, 1.2);
      const wStd = e < -16.5 ? Math.min(1, (-16.5 - e) / 0.9) : 0;

      if (wMacro > 0.01) drawMacroLayer(wMacro, w, h, mat);
      if (wMicro > 0.01) drawMicroLayer(wMicro, w, h, mat);
      if (wMol > 0.01) drawMolecule3DLayer(wMol, w, h, mat);
      if (wAtom > 0.01) drawAtom3DLayer(wAtom, w, h, mat);
      if (wVoid > 0.01) drawVoidLayer(wVoid, w, h);
      if (wNucleus > 0.01) drawNucleus3DLayer(wNucleus, w, h, mat);
      if (wQuark > 0.01) drawQuarks3DLayer(wQuark, w, h);
      if (wStd > 0.01) drawStandardModelLayer(wStd, w, h);

      drawLogRuler(w, h);
    }

    function destroy() {
      cam.destroy();
      window.removeEventListener('fisicalab:focus-atom', onExternalFocusAtom);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    }

    return { update, draw, destroy };
  },
};
