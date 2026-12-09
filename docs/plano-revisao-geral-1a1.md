# Plano Detalhado de Mudanças e Melhorias (1 a 1) — FísicaLab 3D

Este documento especifica todas as correções arquiteturais, visuais, físicas e pedagógicas solicitadas para o **FísicaLab 3D**, antes da aplicação no código. A execução será feita **1 a 1**, validando cada simulador antes de passar ao próximo.

---

## 0. Melhorias Globais (Aplicadas a Todo o Site)

### 0.1 Nova Aba Recolhível: **Análise Gráfica**
- **Arquivos**: `index.html`, `styles.css`, `js/main.js`, `js/ui.js` (e novo módulo `js/charts.js`).
- **O que será feito**:
  - Criar um painel recolhível dedicado **"📈 Análise Gráfica"** (com botão de expandir/recolher e seletor de variáveis quando houver múltiplos gráficos).
  - Criar um helper reutilizável (`js/charts.js`) com **eixos X e Y devidamente graduados** (ticks numéricos, unidades, grade sutil, legenda de cores, cursor de tempo/ponto atual e suporte ao tema escuro e projetor claro).
  - Todo simulador poderá registrar séries de dados em tempo real nessa aba (Energia, Cinemática, Gases, Calorimetria, MHS, Máquinas Térmicas, etc.) sem poluir o canvas principal.

### 0.2 Renderização Real de Fórmulas em **LaTeX (KaTeX)**
- **Arquivos**: `index.html`, `styles.css`, `js/ui.js`, `js/main.js`.
- **O que será feito**:
  - Integrar **KaTeX** (CDN leve + fallback automático para texto legível caso esteja offline) no `index.html`.
  - Atualizar `addFormulaBox()` em `js/ui.js` para aceitar strings LaTeX (ex.: `F_{\text{at}} = \mu \cdot N`, `\frac{1}{f} = \frac{1}{p} + \frac{1}{p'}`, `P \cdot V = n \cdot R \cdot T`, `v = \frac{c}{n}`) e renderizá-las com tipografia matemática real (frações verticais, raízes, vetores `\vec{F}`, gregas e subscritos).
  - Migrar progressivamente as fórmulas de cada simulador revisado para LaTeX real.

---

## 1. Simulador de Órbitas (`js/sims/gravity3d.js` e `js/sims/solarSystem3d.js`)
- **Correção de Z-Sorting (Sol vs. Órbita)**:
  - Dividir os segmentos da órbita (e da elipse de referência) em **camada traseira** (`z < z_Sol`, desenhada *antes* do Sol) e **camada frontal** (`z >= z_Sol`, desenhada *depois* do Sol). Assim, quando a câmera estiver inclinada, a parte da frente da órbita passa **na frente** do Sol, e a parte de trás passa **atrás** do Sol.
- **Fundo Espacial 3D Realista**:
  - Substituir o fundo estático por uma **esfera celeste 3D** que gira em paralaxe com a câmera (`cam.project` em raio distante):
    - Estrelas com magnitudes variadas e cores espectrais reais (azuladas O/B, brancas A/F, douradas G/K, alaranjadas M) + cintilação sutil.
    - Faixa tênue da **Via Láctea** inclinada em 3D (aglomerado de microestrelas + poeira/nebulosidade suave), transmitindo a sensação real do espaço profundo do Sistema Solar.

---

## 2. Plano Inclinado e Dinâmica de Forças (`js/sims/inclinedPlane.js`)
- **Vetores Atrás do Bloco**:
  - Alterar a ordem de desenho para renderizar as setas de força (`P`, `Px`, `Py`, `N`, `f_at`, `F`, `T`) **por trás do bloco** (com rótulos posicionados com margem externa limpa), eliminando a sobreposição sobre o texto `5 kg`.
- **Controles de Tempo Mais Visuais**:
  - Botões de destaque claro (`▶ Iniciar / ⏸ Pausar`, `⏭ Passo +0,1s`, `↺ Reiniciar`) com indicador visual de estado (Rodando / Pausado).
- **Novos Toggles de Visualização**:
  - `Mostrar Vetores de Força` (liga/desliga todos os vetores).
  - `Modo Apenas DCL (Diagrama de Corpo Livre)`: oculta rampa/cenário e mostra **somente a grade cartesiana + ponto/bloco isolado + vetores de força e decomposição**.
- **Novas Situações-Problema de Forças**:
  1. **Plano Inclinado** (existente, refinado).
  2. **Polia Fixa (Máquina de Atwood)** — dois blocos ligados por fio em polia fixa ($T$, $P_1$, $P_2$, $a$).
  3. **Polia Móvel** — força aplicada vs. tração dividida ($F = P/2$ ou $P/2^n$).
  4. **Carrinho de Mercado (Puxar vs. Empurrar)** — força $\vec{F}$ inclinada em ângulo $\alpha$ (decomposição $F_x, F_y$ mostrando por que *puxar* diminui a Normal e o atrito, enquanto *empurrar* aumenta a Normal!).
  5. **Voo de Avião** — equilíbrio e aceleração com 4 forças: **Peso ($\vec{P}$)**, **Sustentação ($\vec{L}$)**, **Empuxo ($\vec{E}$)** e **Arrasto ($\vec{D}$)**.

---

## 3. Energia Mecânica (`js/sims/energy.js`)
- **Novas Pistas + Montanha-Russa com Looping**:
  - Adicionar pistas variadas (Rampa em U, Colinas Duplas, Salto/Rampa, **Montanha-Russa com Looping circular**).
- **Física Realista de Descolamento (Queda para Fora da Pista)**:
  - Calcular a força Normal $N = m\left(\frac{v^2}{R} - g\cos\theta\right)$ ao longo do looping/colinas; quando $N < 0$ (velocidade insuficiente no topo do looping), a bolinha **descola da pista** e entra em queda parabólica livre em vez de ficar "colada" artificialmente.
- **Energias Dissipativas Separadas**:
  - Dividir a dissipação em **Energia Térmica ($E_{\text{térm}}$ — atrito)** e **Energia Sonora ($E_{\text{son}}$ — ruído/vibração)** com sliders independentes, mantendo $E_{\text{total}} = E_c + E_p + E_{\text{térm}} + E_{\text{son}} = \text{constante}$.
- **Gráficos das Energias**:
  - Plotar em tempo real na aba **Análise Gráfica** as curvas de $E_c(t)$, $E_p(t)$, $E_{\text{mec}}(t)$, $E_{\text{térm}}(t)$ e $E_{\text{son}}(t)$ com eixos graduados.

---

## 4. Lançamento Oblíquo (`js/sims/projectile.js`)
- **Visualização 3D e Planos Cartesianos**:
  - Adicionar alternância `2D Clássico` / `3D Cartesiano` com eixos $X, Y, Z$ graduados e câmera livre (`createCamera3D`).
  - Botões rápidos de câmera: **Visão Livre 3D**, **Plano XY (Lateral)**, **Plano YZ (Frontal)** e **Plano ZX (Superior / Planta)**.
  - Permitir velocidade lateral / vento em $Z$ (ou curva) para explorar o movimento nos 3 eixos.
- **Cenários de Futebol**:
  - **Cobrança de Falta com Barreira** (goleiro, trave, barreira a 9,15 m, ângulo de chute, efeito curva/Magnus em $Z$).
  - **Chute a Gol / Encoberta no Goleiro** e **Tiro de Meta**.

---

## 5. Hidrostática (`js/sims/hydrostatics.js`)
- **Novo Modo: Vasos Comunicantes (Tubo em U)**:
  - Tubo em U com líquidos imiscíveis de densidades configuráveis (ex.: **Água + Óleo**, **Água + Mercúrio**, **Água + Álcool**).
  - Eixo vertical graduado a partir da interface ($y = 0$), marcando explicitamente $h_1$ ($h_{\text{água}}$) e $h_2$ ($h_{\text{óleo}}$) com demonstração visual de $d_1 \cdot h_1 = d_2 \cdot h_2$ (baseado na imagem de referência enviada).
- **Novo Modo: Pressão por Profundidade (Recipiente com 3 Furos)**:
  - Cilindro transparente com água e **3 furos em alturas diferentes** (superior = baixa pressão / jato mais fraco; médio; inferior = alta pressão / jato mais forte), seta lateral `"A pressão aumenta com a profundidade"`, permitindo variar nível da água, densidade do líquido e gravidade (baseado na imagem de referência enviada).

---

## 6. Termometria e Dilatação Térmica (`js/sims/thermalExpansion.js`)
- **Remoção do Texto Amarelo**:
  - Retirar a frase amarela `"Chapa com Furo: ao aquecer, o FURO também AUMENTA (como se fosse feito do mesmo metal)!"` do canvas (mantendo explicações apenas no balão `ⓘ` ou fórmulas).
- **Dilatação Volumétrica em 3D**:
  - Adicionar modo **Cubo / Bloco 3D** rotacionável (`createCamera3D`) com cubo fantasma tracejado do volume inicial $V_0$ vs. cubo sólido expandindo em $X, Y, Z$ ($\Delta V = V_0 \gamma \Delta T$).
- **Botões Interativos de Aquecer e Resfriar**:
  - Adicionar botões **🔥 Aquecer** e **❄️ Resfriar** (acionamento contínuo ao segurar ou por clique) com animação de chama/gelo sob a chapa/cubo.
- **Chapa Bimetálica — Circuito Completo do Ferro de Passar Roupas**:
  - Adicionar modo/opção mostrando o **circuito elétrico completo de um ferro de passar**: tomada CA, seletor de temperatura, resistência elétrica (que brilha laranja quando fechada), lâmpada piloto e a **lâmina bimetálica** curvando e abrindo/fechando o contato do termostato automaticamente!

---

## 7. Calorimetria (`js/sims/calorimetry.js`)
- **Graduação Completa dos Gráficos**:
  - Adicionar **escalas numéricas precisas** nos eixos X (Tempo $t$ em s ou Calor $Q$ em cal/kJ) e Y (Temperatura $T$ em °C) com grade de referência tanto na **Curva de Aquecimento ($T\times Q$)** quanto no gráfico de **Convergência ao Equilíbrio Térmico ($\Sigma Q = 0$)** (corrigindo o gráfico sem escala visto na captura).
  - Limpar o painel direito para mostrar **somente os controles relevantes do modo selecionado** (Curva vs. Calorímetro vs. Propagação).

---

## 8. Propagação de Calor (`js/sims/calorimetry.js` — aba Propagação aprimorada)
- **Seletor Individual do Mecanismo**:
  - Em vez de espremer os 3 mecanismos juntos, permitir selecionar explicitamente:
    1. **Condução (Sólidos)** — animação ampliada da barra + vibração atômica/elétrons livres, escolha do material (Cobre, Alumínio, Ferro, Vidro, Madeira, Isopor), comprimento $L$, área $A$ e temperaturas $T_1, T_2$.
    2. **Convecção (Fluidos)** — animação rica de correntes de convecção com escolha do cenário/fluido (**Panela no Fogão**, **Ar-Condicionado no Quarto**, **Brisa Marítima/Terrestre**) e troca de fluido (Água, Ar, Óleo).
    3. **Irradiação (Vácuo / Ondas IV)** — animação de emissão de ondas infravermelhas no vácuo com escolha da **superfície/emissividade** (Preto Fosco $\varepsilon \approx 0{,}98$, Cinza, Alumínio Espelhado $\varepsilon \approx 0{,}05$ — Garrafa Térmica!).

---

## 9. Gases Perfeitos (`js/sims/gases.js`)
- **Travamento Interativo de Grandezas**:
  - Botões claros com ícone de cadeado **🔒** para travar diretamente:
    - `🔒 Pressão Constante (Isobárica)`
    - `🔒 Volume Constante (Isocórica)`
    - `🔒 Temperatura Constante (Isotérmica)`
    - `🔒 Sem Troca de Calor (Adiabática)`
  - Ao arrastar o êmbolo ou aquecer/resfriar, o simulador respeita fisicamente a grandeza travada.
- **Seletor de Gráficos Graduados**:
  - Permitir escolher livremente qual plano gráfico exibir (e integrar na aba Análise Gráfica): **$P \times V$**, **$V \times T$**, **$P \times T$** (ou visualização dupla), todos com eixos graduados e rastro da transformação.

---

## 10. Máquinas Térmicas (`js/sims/heatEngine.js`)
- **Representações Mais Realistas de Máquinas Reais**:
  - Adicionar e ilustrar com animações mecânicas detalhadas:
    1. **Ciclo de Carnot** (ideal — 2 isotermas + 2 adiabáticas).
    2. **Ciclo Otto** (Motor 4 Tempos com válvulas, vela de ignição, faísca e pistão).
    3. **Ciclo Diesel** (compressão de ar + injeção de combustível por autoignição — isobárica no topo).
    4. **Ciclo Rankine** (Usina a Vapor: Caldeira → Turbina girando → Condensador → Bomba).
    5. **Máquina de Newcomen** (histórica: cilindro a vapor + jato de água fria + vácuo atmosférico puxando o balancim!).
- **Gráficos dos Ciclos**:
  - Diagrama **$P \times V$** graduado com área do trabalho útil $W$ destacada + opção de alternar para **$T \times S$** (Temperatura × Entropia).

---

## 11. Câmara Escura (`js/sims/planeMirrors.js`)
- **Seta Nítida Por Cima das Linhas**:
  - Substituir/reforçar o objeto e a imagem na Câmara Escura por **setas bem definidas** desenhadas **por cima** das linhas dos raios luminosos e das paredes da câmara (nunca escondidas atrás).
- **Cotas Numéricas no Desenho**:
  - Exibir diretamente junto às setas os valores de **altura do objeto ($o$)**, **altura da imagem ($i$)**, **distância objeto-orifício ($p$)** e **profundidade da câmara ($p'$)**, mostrando $\frac{i}{o} = \frac{p'}{p}$.

---

## 12. Lentes e Espelhos Esféricos (`js/sims/optics.js`)
- **Controle Independente de Distância ($p$) sem Alterar Altura ($o$)**:
  - Adicionar slider dedicado para **Distância do Objeto ($p$)** e slider separado para **Altura do Objeto ($o$)**.
  - No canvas, ao arrastar o corpo da seta horizontalmente, travar o movimento apenas no eixo X (mantendo $o$ fixo); arrastar apenas a pontinha muda a altura.
- **Valores no Canvas + Toggles de Limpeza**:
  - Exibir valores de $o$, $i$, $p$, $p'$ e $f$ diretamente no desenho.
  - Adicionar checkboxes nos controles:
    - `Mostrar valores numéricos (o, i, p, p', f)` (liga/desliga).
    - `Mostrar linhas de projeção / raios notáveis` (liga/desliga).

---

## 13. Refração — Perspectiva Atômica (`js/sims/refraction.js`)
- **Novo Modo: "Por que a luz desacelera? (Visão Atômica)"**:
  - Animação física correta mostrando:
    1. A onda eletromagnética incidente no vácuo ($c$) entrando em uma matriz de átomos do material transparente (ex.: vidro, água, diamante).
    2. Os **elétrons** dos átomos oscilando em resposta ao campo elétrico da onda incidente e emitindo **ondas secundárias** defasadas.
    3. A **superposição (soma)** da onda incidente + ondas dos elétrons resultando em uma onda propagante com **velocidade de fase menor ($v = c/n$)** e menor comprimento de onda ($\lambda = \lambda_0 / n$), voltando imediatamente a $c$ ao sair do material!
  - Controles para trocar o índice $n$ (Ar, Água, Vidro, Diamante) e visualizar separadamente: `Onda Incidente`, `Oscilação dos Elétrons` e `Onda Resultante (Superposição)`.

---

## 14. Movimento Harmônico Simples (`js/sims/mhs.js`)
- **Controles de Tempo Aprimorados**:
  - Barra de controle de tempo clara: `▶ Play / ⏸ Pausar`, `⏮ −0,05s`, `⏭ +0,05s` (passo a passo), `↺ Reiniciar` e velocidade (`0,25×`, `0,5×`, `1×`).
- **Gráfico Sincronizado Melhorado**:
  - Eixos $t$ (s) e $x, v, a$ devidamente **graduados**, marcadores de $+A$ e $-A$, indicação do período $T$, legenda clara e leitura numérica em tempo real no ponto atual (integrado também à aba **Análise Gráfica**).

---

## 15. Ondas (`js/sims/waves.js`)
- **Novo Modo 1: Pulso Único em Corda (Reflexão Fixa vs. Móvel)**:
  - Botão `⚡ Disparar Pulso` enviando um único pulso gaussiano pela corda.
  - Seletor de extremidade: **Ponto Fixo** (pulso reflete **invertido**, fase $\Delta\phi = \pi$) vs. **Ponto Móvel (anel livre)** (pulso reflete **sem inverter**, fase $\Delta\phi = 0$).
- **Interferência 2D na Água Corrigida**:
  - Aprimorar o mapa de ondas 2D destacando com clareza visual as regiões de **Interferência Construtiva** (ventres brilhantes / linhas antinodais) e **Interferência Destrutiva** (linhas nodais calmas/escuras) + sonda clicável para medir a diferença de caminho $\Delta d = |d_1 - d_2|$ em múltiplos de $\lambda/2$.
- **Novo Modo 2: Propagação Sonora 2D (Vista Superior — Planta Baixa)**:
  - Simulação de ondas sonoras vistas de cima se propagando em um ambiente com **parede + fenda/porta ajustável** (mostrando **difração** ao atravessar a porta!) e **blocos de materiais** selecionáveis (Concreto — alta reflexão; Madeira; Vidro; Espuma Acústica — alta absorção).
- **Fenda de Young → Rede de Difração ($N$ Fendas)**:
  - Adicionar slider **Número de Fendas ($N$)** de `2` até `8`, mostrando em tempo real os máximos principais ficando mais finos e intensos e o surgimento dos máximos secundários!

---

## 16. Estrutura da Matéria (`js/sims/matterScale.js`)
- **Correção do Zoom Invertido**:
  - Corrigir `onWheel` (`state.targetLogScale + delta` em vez de `- delta`) para que rolar o scroll para cima ("dar zoom") **entre** na matéria ($10^{-2} \to 10^{-18}\text{ m}$) e rolar para baixo **afaste**, e alinhar o slider de zoom para que deslizar para a direita = mais zoom (mais profundo).
- **Interação dos Elétrons nas Ligações Químicas (Escala Molecular/Atômica)**:
  - Na escala atômica/molecular ($10^{-9}\text{ a }10^{-10}\text{ m}$), renderizar explicitamente a dinâmica dos **elétrons de valência formando a ligação**:
    - **Covalente** (ex.: $\text{H}_2\text{O}$, Celulose, Plástico): par de elétrons compartilhado descrevendo trajetória em **figura-de-oito** envolvendo ambos os núcleos + nuvem de densidade eletrônica mais densa no átomo mais eletronegativo (polaridade $\delta^- / \delta^+$).
    - **Iônica** (ex.: $\text{NaCl}$): animação clara do elétron sendo **transferido** do Sódio ($\text{Na}^+$) para o Cloro ($\text{Cl}^-$) e atração eletrostática entre os íons.
    - **Metálica** (ex.: Cobre, Ouro): cátions fixos na rede cristalina cercados por um **mar de elétrons livres** se movendo entre todos os átomos.

---

## Ordem de Execução Sugerida (1 a 1)
1. **Infraestrutura Global**: `js/charts.js` (aba **Análise Gráfica**) + **KaTeX (LaTeX)** em `index.html`, `styles.css`, `js/ui.js`, `js/main.js`.
2. **Órbitas 3D**: `gravity3d.js` + `solarSystem3d.js` (z-sorting Sol/órbita + fundo espacial 3D).
3. **1º Ano**: `inclinedPlane.js` → `energy.js` → `projectile.js` → `hydrostatics.js`.
4. **2º Ano (Termologia)**: `thermalExpansion.js` → `calorimetry.js` (gráficos graduados + propagação selecionável) → `gases.js` → `heatEngine.js`.
5. **2º Ano (Óptica & Ondas)**: `planeMirrors.js` → `optics.js` → `refraction.js` → `mhs.js` → `waves.js`.
6. **3º Ano**: `matterScale.js` (zoom corrigido + elétrons nas ligações químicas).
7. **Validação Final**: `node --check` em todos os arquivos + smoke test multi-modo + teste visual no navegador.
