# Relatório de 10 Loops de Melhoria (Rodada 3) — FísicaLab 3D

Terceira rodada de 10 loops orientados por relatório elevando o nível didático e visual (marcadores preditivos, medidores analógicos, zonas físicas especiais e demonstrações instantâneas para sala de aula) nos 18 novos simuladores.

---

## Loop 1 — 1º Ano: Cinemática & Vetores

### Auditoria Pré-Melhoria
1. **`kinematics.js`**:
   - Quando há frenagem ($v_0 > 0, a < 0$), falta marcar diretamente na pista o ponto exato de parada ($s_{\text{parada}} = s_0 + v_0^2/(2|a|)$).
   - No modo Queda Livre, mostrar o tempo teórico de chegada no chão dentro do tubo do vácuo reforça a equação $t = \sqrt{2h_0/g}$.
2. **`vectors.js`**:
   - No modo 2D, falta opção de **Grade Polar** (círculos concêntricos) para leitura visual de módulo.
   - No modo Barco no Rio, falta marcar o **ponto previsto de chegada** na margem superior antes mesmo de o barco atravessar.

### Checklist Loop 1
- [x] `kinematics.js`: Desenhado marcador de ponto de parada em frenagem na pista + badge de $t_{\text{queda}}$ no tubo de vácuo.
- [x] `vectors.js`: Adicionado toggle de Grade Polar em 2D + marcador de chegada prevista na margem superior no modo Rio.

---

## Loop 2 — 1º Ano: Velocímetro no Looping & Velocidade do Projétil

### Auditoria Pré-Melhoria
1. **`circularMotion.js`**:
   - No modo Globo da Morte, um **velocímetro em arco (gauge)** no canto superior esquerdo mostrando a zona vermelha ($v < v_{\min}$) vs. zona verde ($v \ge v_{\min}$) comunica o limiar crítico instantaneamente.
2. **`collisions.js`**:
   - No modo Pêndulo Balístico, o projétil tinha velocidade fixa (`180 m/s`); adicionar slider dedicado de **Velocidade do Projétil ($v_0$)** (60 a 320 m/s) permite testar alturas diferentes.

### Checklist Loop 2
- [x] `circularMotion.js`: Adicionado velocímetro em arco (zona vermelha/verde em torno de $v_{\min}$) no modo Globo da Morte.
- [x] `collisions.js`: Adicionado slider de velocidade do projétil $v_0$ (60–320 m/s) para o Pêndulo Balístico.

---

## Loop 3 — 1º Ano: Arraste da Escada & Alcance Máximo de Torricelli

### Auditoria Pré-Melhoria
1. **`statics.js`**:
   - No modo Escada na Parede, o ângulo só podia ser ajustado pelo slider; permitir **arrastar a base da escada** diretamente no chão torna a descoberta do limite de escorregamento tátil.
2. **`hydrodynamics.js`**:
   - No modo Torricelli, desenhar o **jato fantasma tracejado do alcance máximo ($y = H/2$)** evidencia imediatamente o teorema $X_{\max} = H$.

### Checklist Loop 3
- [x] `statics.js`: Habilitado arraste direto do pé da escada no chão (com `drawHandle`) + arco visual do ângulo $\theta$.
- [x] `hydrodynamics.js`: Desenhado jato fantasma tracejado do alcance máximo ($y = H/2$) no modo Torricelli.

---

## Loop 4 — 2º Ano: Legenda Óptica, Luminosidade Solar & Princípio de Landauer

### Auditoria Pré-Melhoria
1. **`opticalInstruments.js`**:
   - Falta legenda discreta de cores (Objeto verde • Imagem Real âmbar • Virtual rosa) no topo esquerdo.
2. **`blackbodyGreenhouse.js`**:
   - No modo Corpo Negro, falta mostrar a **Luminosidade Relativa ao Sol** $(T/5778)^4$ para destacar a força da 4ª potência na Lei de Stefan-Boltzmann.
3. **`entropyMicrostates.js`**:
   - No modo Demônio de Maxwell, contabilizar cada acionamento da porta como **informação gasta (bits — Princípio de Landauer)** fecha o paradoxo da 2ª Lei!

### Checklist Loop 4
- [x] `opticalInstruments.js`: Adicionada legenda compacta de cores no topo esquerdo.
- [x] `blackbodyGreenhouse.js`: Adicionada razão $(T/5778)^4$ (em relação ao Sol) na telemetria.
- [x] `entropyMicrostates.js`: Contabilizados acionamentos da porta em **bits (Landauer)** na telemetria.

---

## Loop 5 — 3º Ano: Medidor de Energia $U$ & Polos N/S 3D no Solenoide

### Auditoria Pré-Melhoria
1. **`capacitorsRc.js`**:
   - Falta uma **barra visual vertical de Energia Armazenada $U$** no modo Placas Paralelas para evidenciar visualmente como o dielétrico aumenta $U$ (com bateria ligada) ou reduz $U$ (com bateria desligada).
2. **`magneticSources3d.js`**:
   - No modo Solenoide 3D, falta desenhar os badges **N** (vermelho) e **S** (azul) nas duas extremidades do solenoide em 3D, invertendo-os ao inverter a corrente!

### Checklist Loop 5
- [x] `capacitorsRc.js`: Adicionada barra vertical de Energia Armazenada $U$ no modo Placas Paralelas.
- [x] `magneticSources3d.js`: Desenhados polos **N** e **S** em 3D nas extremidades do Solenoide.

---

## Loop 6 — 3º Ano: Alta Tensão ($I_1/I_2$), Linhas de Balmer & Potência do Reator

### Auditoria Pré-Melhoria
1. **`motorTransformer3d.js`**:
   - No modo Transformador, faltava mostrar a relação inversa das correntes ($I_1/I_2 = V_2/V_1$ para potência constante $P = 600\text{ W}$), essencial para explicar por que linhas de transmissão usam alta tensão.
2. **`bohrSpectra3d.js`**:
   - Faltam botões rápidos das **4 linhas visíveis de Balmer** (`Hα 656`, `Hβ 486`, `Hγ 434`, `Hδ 410 nm`) para ajustar o laser instantaneamente em sala de aula.
3. **`nuclearReactions3d.js`**:
   - Falta um medidor visual de **Potência Térmica do Reator (MW)** ao lado do fator $k$.

### Checklist Loop 6
- [x] `motorTransformer3d.js`: Calculadas e exibidas correntes $I_1 \to I_2$ ($P = 600\text{ W}$) na telemetria do Transformador.
- [x] `bohrSpectra3d.js`: Adicionados botões de atalho `Hα`, `Hβ`, `Hγ`, `Hδ` disparando o fóton de Balmer exato.
- [x] `nuclearReactions3d.js`: Adicionada leitura de Potência Térmica (MW) no painel de criticidade do reator.

---

## Loop 7 — Astronomia Parte 1: Zona Habitável 3D & Fusão no Núcleo Estelar

### Auditoria Pré-Melhoria
1. **`solarSystem3d.js`**:
   - No modo Sistema Solar 3D, falta destacar visualmente a **Zona Habitável (Goldilocks)** onde água líquida pode existir em superfície (entre Vênus e Marte, englobando a Terra).
2. **`stellarEvolution3d.js`**:
   - Falta indicar explicitamente qual **reação de fusão nuclear** está ocorrendo no núcleo em cada estágio (`Nuvem H₂`, `H → He`, `He → C/O`, `C/O → Fe`, `Sem fusão`).

### Checklist Loop 7
- [x] `solarSystem3d.js`: Adicionado toggle e anel 3D verde translúcido da **Zona Habitável** no Sistema Solar 3D.
- [x] `stellarEvolution3d.js`: Adicionada legenda dinâmica da reação de fusão ativa no núcleo da estrela abaixo da visualização 3D.

---

## Loop 8 — Astronomia Parte 2: Anel de Einstein Instantâneo & Fóton Esticado

### Auditoria Pré-Melhoria
1. **`blackHole3d.js`**:
   - No modo Lente Gravitacional, falta um botão de atalho **"🎯 Anel de Einstein"** para alinhar perfeitamente a galáxia atrás da lente em um clique.
2. **`cosmologyRedshift.js`**:
   - Falta uma visualização direta de uma **onda de luz sendo esticada junto com o espaço** ($\lambda \propto a(t)$, passando de azul/violeta para vermelho) para explicar intuitivamente o Redshift Cosmológico.

### Checklist Loop 8
- [x] `blackHole3d.js`: Adicionados botões `🎯 Anel de Einstein` e `🌙 Arcos Múltiplos` no modo Lente Gravitacional.
- [x] `cosmologyRedshift.js`: Adicionado painel superior esquerdo com fóton sendo esticado em tempo real ($\lambda \propto a(t)$).

---

## Loop 9 — Auditoria de Qualidade & Limpeza de Memória

### Checklist Loop 9
- [x] Auditoria automatizada de `addEventListener` vs `removeEventListener` e `cam.destroy()` nos **18 novos simuladores**: **0 vazamentos**.

---

## Loop 10 — Auditoria Final Integrada (Rodada 3)

### Checklist Loop 10
- [x] Validação sintática (`node --check`) nos **49 arquivos JS**: **0 erros**.
- [x] Smoke test automatizado multi-modo + ações (`init` → `update` → `draw` → todos os modos, presets e botões → `destroy`): **18/18 aprovados | 142 estados renderizados com 0 erros**.

---

## Resumo Acumulado
- **30 loops de melhoria concluídos** (Rodadas 1, 2 e 3) com relatórios intercalados, cobrindo os **44 simuladores** (1º, 2º, 3º Ano e 🌌 Astronomia & Astrofísica).
