# Relatório de 10 Loops de Melhoria (Rodada 2) — FísicaLab 3D

Segunda rodada de 10 loops orientados por relatório aprofundando física, interatividade direta, recursos visuais 2D/3D e polimento de UX nos 18 novos simuladores (14 de Física + 4 de Astronomia 3D).

---

## Loop 1 — 1º Ano: Cinemática & Vetores

### Auditoria Pré-Melhoria
1. **`kinematics.js`**:
   - Falta o recurso pedagógico de **estroboscópio** (marcas de posição a cada 1 segundo na pista) para tornar visual a diferença entre espaçamentos constantes (MRU) e espaçamentos crescentes (MRUV).
   - Falta controle de velocidade de reprodução (câmera lenta `0,5×`, normal `1×`, rápida `2×`).
2. **`vectors.js`**:
   - No modo 2D, falta desenhar o **arco do ângulo $\theta$** entre $\vec{A}$ e $\vec{B}$ diretamente na origem.
   - No modo Barco no Rio, falta um botão rápido **"🎯 Sem Deriva"** que calcula automaticamente o ângulo exato $\theta = \arccos(-v_c/v_b)$ para atravessar em linha reta perpendicular às margens.

### Checklist Loop 1
- [x] `kinematics.js`: Adicionado estroboscópio (marcas a cada 1 s) na pista e seletor de velocidade (`0,5×`, `1×`, `2×`).
- [x] `vectors.js`: Adicionado arco de ângulo $\theta$ em 2D e atalhos `+Rápido (90°)` / `🎯 Sem Deriva` no modo Rio.

---

## Loop 2 — 1º Ano: MCU & Pêndulo Balístico

### Auditoria Pré-Melhoria
1. **`circularMotion.js`**:
   - No modo MCU, um arco luminoso de rastro atrás da esfera torna a noção de velocidade angular $\omega$ muito mais intuitiva; no modo Polias, mostrar a razão de transmissão (redução/multiplicação de torque).
2. **`collisions.js`**:
   - Falta o experimento clássico de conservação de momento + energia mecânica: **Pêndulo Balístico** (projétil atinge bloco pendurado inelasticamente e sobe até $h_{\max}$).

### Checklist Loop 2
- [x] `circularMotion.js`: Adicionado rastro angular luminoso no MCU e telemetria de transmissão/redução nas polias.
- [x] `collisions.js`: Implementado modo **Pêndulo Balístico** com disparo do projétil, oscilação do pêndulo e cálculo de $h_{\max}$ e $\theta_{\max}$.

---

## Loop 3 — 1º Ano: Estática & Hidrodinâmica

### Auditoria Pré-Melhoria
1. **`statics.js`**:
   - Na gangorra, falta um botão **"⚖️ Auto-Equilibrar"** que calcula a posição exata de equilíbrio ($\Sigma\tau = 0$) para ajudar o aluno a conferir sua conta de torque.
2. **`hydrodynamics.js`**:
   - No Tubo de Venturi, o interior tem cor uniforme; adicionar um gradiente horizontal de pressão (azul = alta pressão nas extremidades, âmbar/ciano = baixa pressão e alta velocidade na garganta) e exibir $v_1$ e $v_2$ diretamente no desenho torna Bernoulli imediato.

### Checklist Loop 3
- [x] `statics.js`: Adicionado botão `⚖️ Auto-Equilibrar` na gangorra posicionando o bloco para $\Sigma\tau = 0$.
- [x] `hydrodynamics.js`: Adicionado gradiente de pressão/velocidade no interior do Tubo de Venturi + rótulos $v_1$ e $v_2$.

---

## Loop 4 — 2º Ano: Telescópio de Newton, Referência Solar & Troca de Calor

### Auditoria Pré-Melhoria
1. **`opticalInstruments.js`**:
   - Faltava o **Telescópio Refletor (Newton)** com espelho primário côncavo + espelho plano secundário a 45°, muito cobrado em óptica e astronomia.
2. **`blackbodyGreenhouse.js`**:
   - No modo Corpo Negro, falta uma curva tracejada de referência do **Sol (5778 K)** para comparação direta ao variar $T$.
3. **`entropyMicrostates.js`**:
   - As partículas não colidiam entre si no modo Quente/Frio; adicionar colisões elásticas entre partículas permite verdadeira termalização (equilíbrio térmico real).

### Checklist Loop 4
- [x] `opticalInstruments.js`: Implementado modo **Refletor (Newton)** com espelho primário côncavo, secundário a 45° e ocular lateral.
- [x] `blackbodyGreenhouse.js`: Adicionada curva tracejada de referência do Sol (5778 K) no espectro de Corpo Negro.
- [x] `entropyMicrostates.js`: Implementadas colisões elásticas partícula-partícula no modo Quente/Frio + cor dinâmica por energia cinética.

---

## Loop 5 — 3º Ano: Dielétricos Reais & Sonda de Campo Magnético 3D

### Auditoria Pré-Melhoria
1. **`capacitorsRc.js`**:
   - Faltam presets de materiais dielétricos reais (Vácuo, Papel, Vidro, Cerâmica) e visualização das cargas superficiais `+` e `−` acumuladas nas placas conforme $Q = C\cdot V$ varia.
2. **`magneticSources3d.js`**:
   - No modo Fio Reto, a bússola fica em distância fixa ($r = 5\text{ cm}$); adicionar um slider de distância $r$ (2 a 20 cm) deslocando a bússola 3D prova ao vivo o decaimento $B = \mu_0 i / (2\pi r)$.

### Checklist Loop 5
- [x] `capacitorsRc.js`: Adicionados presets de dielétricos (Vácuo, Papel, Vidro, Cerâmica) + cargas `+`/`−` proporcionais a $Q$ nas placas.
- [x] `magneticSources3d.js`: Adicionado slider de distância da bússola $r$ (2–20 cm) atualizando posição 3D e $B(r)$.

---

## Loop 6 — 3º Ano: Comutador 3D, Átomos Hidrogenoides ($Z$) & Moderador Nuclear

### Auditoria Pré-Melhoria
1. **`motorTransformer3d.js`**:
   - No Motor CC 3D, falta desenhar o **anel partido do comutador** na extremidade do eixo (que desaparece quando o usuário desativa o comutador).
2. **`bohrSpectra3d.js`**:
   - Falta um **diagrama lateral de níveis de energia (escada $E_1\dots E_6$)** mostrando o salto vertical do elétron junto ao átomo 3D, além da escolha de carga nuclear $Z$ ($\text{H}$, $\text{He}^+$, $\text{Li}^{2+}$).
3. **`nuclearReactions3d.js`**:
   - Falta o **Moderador (Água Pesada $\text{D}_2\text{O}$)** — sem moderador, nêutrons rápidos desaceleram pouco e a probabilidade de fissão cai drasticamente.

### Checklist Loop 6
- [x] `motorTransformer3d.js`: Desenhado anel partido do comutador + escovas no eixo do Motor CC 3D.
- [x] `bohrSpectra3d.js`: Adicionado seletor de átomo hidrogenoide ($\text{H}$, $\text{He}^+$, $\text{Li}^{2+}$) e escada lateral de níveis de energia $E_n$.
- [x] `nuclearReactions3d.js`: Adicionado toggle de Moderador ($\text{D}_2\text{O}$) influenciando a probabilidade de fissão e o fator $k$.

---

## Loop 7 — Astronomia Parte 1: Incidência Solar nas Estações & Diagrama H-R Clicável

### Auditoria Pré-Melhoria
1. **`solarSystem3d.js`**:
   - No modo Estações do Ano, falta um quadro ampliado mostrando os **raios solares paralelos** atingindo o globo inclinado da Terra para tornar óbvio por que o verão recebe luz mais perpendicular (maior intensidade por área).
2. **`stellarEvolution3d.js`**:
   - No Diagrama H-R, clicar diretamente em estrelas de referência (Sol, Sirius, Betelgeuse, Proxima) não interage; torná-lo clicável transforma o diagrama em uma ferramenta exploratória direta.

### Checklist Loop 7
- [x] `solarSystem3d.js`: Adicionado quadro ampliado de incidência solar (raios paralelos + zona dia/noite + eixo inclinado) no modo Estações do Ano.
- [x] `stellarEvolution3d.js`: Estrelas de referência no Diagrama H-R (Sol, Sirius, Betelgeuse, Proxima) agora são clicáveis e saltam diretamente para sua massa/estágio.

---

## Loop 8 — Astronomia Parte 2: Jatos Relativísticos (Quasar) & Modelos Cosmológicos

### Auditoria Pré-Melhoria
1. **`blackHole3d.js`**:
   - Falta o recurso visual icônico de buracos negros ativos (quasares como M87*): **Jatos Relativísticos Polares** perpendiculares ao disco de acreção em 3D, além da **dilatação temporal gravitacional** ($\Delta t'/\Delta t = \sqrt{1 - R_s/r}$) no modo Maré.
2. **`cosmologyRedshift.js`**:
   - A expansão só cresce linearmente; adicionar modelos cosmológicos (**$\Lambda\text{CDM}$ Acelerado — Energia Escura**, **Expansão Constante** e **Big Crunch — Universo Fechado**) mostra os 3 destinos possíveis do Universo!

### Checklist Loop 8
- [x] `blackHole3d.js`: Adicionados Jatos Relativísticos Polares em 3D + dilatação temporal gravitacional $\sqrt{1 - R_s/r}$ na telemetria do modo Maré.
- [x] `cosmologyRedshift.js`: Adicionado seletor de Modelo Cosmológico (`ΛCDM Acelerado`, `Constante`, `Big Crunch`) com aceleração por energia escura e contração/blueshift.

---

## Loop 9 — UX do Catálogo & Ajuda Atualizada

### Auditoria Pré-Melhoria
1. **`main.js`**:
   - O cabeçalho da sidebar exibe apenas `Simuladores` sem refletir o total dinâmico (`44`) nem mencionar a nova seção de Astronomia 3D no balão de ajuda `ⓘ` do catálogo.

### Checklist Loop 9
- [x] `main.js`: Atualizada contagem dinâmica `Simuladores (44)` no cabeçalho do catálogo e atualizado o texto de ajuda `HELP.sidebar` cobrindo Física (1º–3º Ano) e Astronomia 3D.

---

## Loop 10 — Auditoria Final & Smoke Test Multi-Modo (Rodada 2)

### Checklist Loop 10
- [x] Validação sintática (`node --check`) nos **49 arquivos JS**: **0 erros**.
- [x] Smoke test automatizado multi-modo + ações (`init` → `update` → `draw` → todos os botões de modo, preset e ação → `destroy`) nos **18 novos simuladores**: **18/18 aprovados | 138 estados renderizados com 0 erros**.

---

## Resumo Final da Rodada 2
- **20 loops acumulados** (10 na Rodada 1 + 10 na Rodada 2) com relatórios intercalados e validação automatizada de 100% dos modos e ações.
