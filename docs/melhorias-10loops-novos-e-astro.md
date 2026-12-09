# Relatório de 10 Loops de Melhoria — Novos Simuladores & Astronomia

Ciclo iterativo de 10 loops orientados por relatório cobrindo os **18 novos simuladores** (14 de Física + 4 de Astronomia 3D) e o polimento geral do **FísicaLab 3D**.

---

## Loop 1 — 1º Ano: Cinemática & Vetores

### Auditoria Inicial (Pré-Melhoria)
1. **`kinematics.js`**:
   - Falta de presets rápidos de problemas clássicos de vestibular/ENEM (Ultrapassagem MRU×MRUV, Frenagem até parar, Encontro em sentidos opostos).
   - No gráfico $v\times t$, o valor numérico da área ($\Delta s_A$) não aparece desenhado sobre a região sombreada.
   - No modo Queda Livre, faltam atalhos de gravidade (Lua $1{,}6$, Marte $3{,}7$, Terra $9{,}8$, Júpiter $24{,}8\text{ m/s}^2$) e legenda clara de cor (Vetor Peso vs Arrasto).
2. **`vectors.js`**:
   - No modo **Barco no Rio**, o aluno não consegue arrastar diretamente a seta da proa do barco no canvas para apontar a direção.
   - No modo **Vetores 3D**, falta visualizar o **Produto Vetorial $\vec{A}\times\vec{B}$** (vetor perpendicular ao plano de $\vec{A}$ e $\vec{B}$, essencial para Física 3D) e o ângulo $\theta$ entre $\vec{A}$ e $\vec{B}$.

### Checklist Loop 1
- [x] `kinematics.js`: Adicionados presets clássicos (Ultrapassagem, Frenagem, Opostos), rótulo numérico `Δs` sobre a área de $v\times t$ e atalhos de gravidade (Lua/Marte/Terra/Júpiter) na Queda Livre.
- [x] `vectors.js`: Adicionado arraste direto da proa do barco no modo Rio e visualização 3D do produto vetorial $\vec{A}\times\vec{B}$ + ângulo $\theta$.

---

## Loop 2 — 1º Ano: MCU & Colisões

### Auditoria Inicial (Pré-Melhoria)
1. **`circularMotion.js`**:
   - No modo Globo da Morte, faltam rótulos claros dos vetores **Peso ($\vec{P}$)** e **Normal ($\vec{N}$)** e um indicador visual de $v_{\min} = \sqrt{gR}$ no topo do trilho.
   - No modo Polias, falta indicar visualmente com setas o sentido de giro e a velocidade tangencial $v$ na borda de cada polia.
2. **`collisions.js`**:
   - Faltam presets de colisões clássicas (Mesma Massa — troca total de velocidade, Massa Pesada × Leve, 3 Esferas estilo Sinuca) e barras comparativas ao vivo de **Energia Cinética** (Inicial vs Atual) no canvas para deixar evidente a conservação na elástica ($e=1$) e a perda na inelástica ($e<1$).

### Checklist Loop 2
- [x] `circularMotion.js`: Adicionados rótulos $\vec{P}$ e $\vec{N}$, indicador de $v_{\min}=\sqrt{gR}$ no topo do looping e setas de velocidade tangencial nas polias.
- [x] `collisions.js`: Adicionado modo Sinuca (4 esferas), resolução geral $N$-corpos e barra visual de conservação de $E_c$ no canvas.

---

## Loop 3 — 1º Ano: Estática & Hidrodinâmica

### Auditoria Inicial (Pré-Melhoria)
1. **`statics.js`**:
   - Falta o problema clássico de equilíbrio de corpo extenso em 2D: **Escada apoiada na parede lisa** (com atrito no chão $\mu$, ângulo $\theta$ e condição crítica $\tan\theta \ge 1/(2\mu)$).
2. **`hydrodynamics.js`**:
   - Falta o modo **Asa de Avião (Efeito Bernoulli / Sustentação)** mostrando linhas de corrente, zona de baixa pressão no extradorso e vetor sustentação $\vec{L}$ em função do ângulo de ataque.
   - No modo Torricelli, permitir arrastar diretamente o furo para cima/baixo na parede do tanque.

### Checklist Loop 3
- [x] `statics.js`: Implementado modo **Escada na Parede** com $\theta$, $\mu$, vetores de força e cálculo de $\theta_{\min}$.
- [x] `hydrodynamics.js`: Implementado modo **Asa (Sustentação)** com linhas de corrente/estol + arraste direto do furo em Torricelli.

---

## Loop 4 — 2º Ano: Instrumentos Ópticos, Corpo Negro & Entropia

### Auditoria Inicial (Pré-Melhoria)
1. **`opticalInstruments.js`**:
   - Falta uma janela circular **"Visão pela Ocular"** no canto superior direito mostrando o objeto (célula/seta) ampliado e invertido conforme o aumento total $G$.
2. **`blackbodyGreenhouse.js`**:
   - No modo Efeito Estufa, faltam presets climáticos marcantes (**Era Glacial**, **Pré-Industrial**, **Hoje**, **Vênus Extremo**) e um termômetro visual no canvas.
3. **`entropyMicrostates.js`**:
   - Falta o botão clássico de mecânica estatística **"⏪ Reverter Velocidades ($t \to -t$)"** (Paradoxo de Loschmidt) para demonstrar a reversibilidade microscópica vs. irreversibilidade macroscópica!

### Checklist Loop 4
- [x] `opticalInstruments.js`: Adicionada janela circular "Visão pela Ocular" refletindo o aumento total $G$ e orientação.
- [x] `blackbodyGreenhouse.js`: Adicionados presets climáticos (Era Glacial, Terra Atual, +CO₂ Extremo, Estilo Vênus) e termômetro visual.
- [x] `entropyMicrostates.js`: Adicionado botão `⏪ Reverter (t→−t)` invertendo as velocidades de todas as partículas.

---

## Loop 5 — 3º Ano: Capacitores/RC & Fontes de Campo Magnético 3D

### Auditoria Inicial (Pré-Melhoria)
1. **`capacitorsRc.js`**:
   - No modo Circuito RC, o osciloscópio plota apenas $V_C(t)$; falta plotar a curva de **corrente $|i(t)|$** simultaneamente (em âmbar) e um **LED/lâmpada** no circuito cujo brilho cai exponencialmente com $e^{-t/\tau}$.
2. **`magneticSources3d.js`**:
   - Falta uma **Bússola 3D** (agulha Norte vermelha / Sul azul) posicionada próxima ao condutor para evidenciar concretamente o experimento histórico de Oersted (1820) e os polos N/S do solenoide.

### Checklist Loop 5
- [x] `capacitorsRc.js`: Adicionado LED de corrente $|i(t)|$ no circuito RC e curva $|i(t)|$ (âmbar) simultânea a $V_C(t)$ (ciano) no osciloscópio.
- [x] `magneticSources3d.js`: Adicionada bússola 3D com agulha N/S alinhada ao campo $\vec{B}$ local (Oersted & Solenoide).

---

## Loop 6 — 3º Ano: Motor/Transformador 3D, Átomo de Bohr 3D & Nuclear 3D

### Auditoria Inicial (Pré-Melhoria)
1. **`motorTransformer3d.js`**:
   - No modo Transformador, falta o gráfico comparativo em tempo real das ondas senoidais $V_1(t)$ (entrada) e $V_2(t)$ (saída) para evidenciar visualmente elevação/abaixamento de tensão e a ausência de saída em CC.
2. **`bohrSpectra3d.js`**:
   - Os saltos hoje ocorrem apenas escolhendo o nível $n$; falta um **Disparo de Laser por $\lambda$ (nm)** onde o aluno testa se um fóton tem energia exata para ser absorvido ou se atravessa o átomo sem interagir (conceito-chave da quantização).
3. **`nuclearReactions3d.js`**:
   - Falta um painel indicador de **Criticidade do Reator ($k$)** (Subcrítico, Crítico estável, Supercrítico) conforme a profundidade das hastes de Cádmio e o enriquecimento de ${}^{235}\text{U}$.

### Checklist Loop 6
- [x] `motorTransformer3d.js`: Adicionado osciloscópio comparando ondas $V_1(t)$ e $V_2(t)$ no modo Transformador.
- [x] `bohrSpectra3d.js`: Adicionado slider de laser $\lambda$ (nm) + disparo de fóton testando absorção quantizada vs. travessia sem interação.
- [x] `nuclearReactions3d.js`: Adicionado medidor visual do fator de multiplicação $k$ (Subcrítico / Crítico / Supercrítico).

---

## Loop 7 — Astronomia Parte 1: Sistema Solar 3D & Evolução Estelar 3D

### Auditoria Inicial (Pré-Melhoria)
1. **`solarSystem3d.js`**:
   - Faltam **Netuno** (para completar os 8 planetas) e o **Cinturão de Asteroides** entre Marte e Júpiter.
   - Falta poder selecionar/destacar um planeta para ver seus dados orbitais reais (UA, período em anos, velocidade orbital km/s).
2. **`stellarEvolution3d.js`**:
   - No Diagrama H-R, falta desenhar a **trilha evolutiva** completa da estrela escolhida e mostrar a **Classe Espectral (O, B, A, F, G, K, M)** na telemetria e na barra de cores do eixo X.

### Checklist Loop 7
- [x] `solarSystem3d.js`: Adicionados Netuno, Cinturão de Asteroides 3D e seletor de destaque dos 8 planetas com UA, período e velocidade orbital.
- [x] `stellarEvolution3d.js`: Adicionada trilha evolutiva tracejada, eixo de classes espectrais O-B-A-F-G-K-M e classe espectral na telemetria.

---

## Loop 8 — Astronomia Parte 2: Buraco Negro 3D & Cosmologia/Redshift 3D

### Auditoria Inicial (Pré-Melhoria)
1. **`blackHole3d.js`**:
   - Falta o 3º fenômeno clássico da Relatividade Geral ao redor de buracos negros: **Força de Maré / Espaguetificação** (gradiente gravitacional $\Delta a \propto 2GM\Delta r / r^3$ esticando uma estrela/sonda ao cruzar o Limite de Roche).
2. **`cosmologyRedshift.js`**:
   - Falta um mini-gráfico ao vivo da **Lei de Hubble ($v\times d$)** mostrando todas as galáxias alinhadas sobre a reta de inclinação $H_0$, além do cálculo da temperatura da Radiação Cósmica de Fundo ($T_{\text{CMB}} = 2{,}725 / a(t)$).

### Checklist Loop 8
- [x] `blackHole3d.js`: Implementado modo **Força de Maré (Espaguetificação / Limite de Roche)** com fator de estiramento radial $\propto 1/r^3$.
- [x] `cosmologyRedshift.js`: Adicionado mini-gráfico da **Lei de Hubble ($v\times d$)** ao vivo + temperatura da CMB ($2{,}725/a(t)$ K).

---

## Loop 9 — Polimento Visual, Minimalismo & UX Global

### Auditoria Inicial (Pré-Melhoria)
1. **`main.js` — Fórmulas dinâmicas**:
   - Simuladores com múltiplos modos reconstroem seus controles dinamicamente (`buildControls()`), inserindo novos `.formula-box` que não passavam novamente por `foldFormulaBoxes()`, deixando a barra lateral mais cheia após trocar de modo.
2. **`styles.css` — Destaque cósmico da aba Astronomia**:
   - Adicionar brilho sutil (`box-shadow`) e gradiente suave quando a aba `🌌 Astronomia` (`data-year="4"`) estiver ativa, elevando a sensação tecnológica e polida.

### Checklist Loop 9
- [x] `main.js`: Adicionado `MutationObserver` em `controlsEl` garantindo que todo `.formula-box` dinâmico seja dobrado automaticamente em `<details class="fold">`.
- [x] `styles.css`: Refinado destaque visual da aba `🌌 Astronomia` (`data-year="4"`) com borda e brilho cósmico.

---

## Loop 10 — Auditoria Final Integrada & Smoke Test Multi-Modo

### Auditoria & Correções Encontradas na Validação
- O teste de carga ESM em todos os modos identificou e corrigiu 3 ramos `else` duplicados (transformados em `else if`) ao expandir modos de 2 para 3 opções em `statics.js`, `hydrodynamics.js` e `blackHole3d.js`.

### Checklist Loop 10
- [x] Validação sintática (`node --check`) nos **49 arquivos JS** do projeto: **0 erros**.
- [x] Smoke test automatizado multi-modo (`init` → `update` → `draw` → troca de todos os modos/presets → `destroy`) nos **18 novos simuladores**: **18/18 aprovados | 92 estados de modo/preset renderizados com 0 erros**.

---

## Resumo Final
- **Catálogo total**: **44 simuladores** (11 do 1º Ano, 14 do 2º Ano, 15 do 3º Ano e 4 de Astronomia & Astrofísica).
- **10 loops concluídos** com relatórios intercalados, auditoria prévia, implementação e validação automatizada.
