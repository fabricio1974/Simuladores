# Documento Vivo de Melhorias — Simuladores do 2º Ano (10 Loops)

**Disciplina:** Física — 2º Ano do Ensino Médio (Plano Anual 2027)  
**Referência:** *Os Fundamentos da Física — Vol. 2: Termologia, Óptica e Ondas (Caps. 1 a 19)*  
**Método:** A cada loop (1 a 10), o subagente revisor lê este documento e o código atual dos simuladores do 2º Ano, aponta melhorias/correções e especifica o próximo avanço. Cada item é registrado aqui como `[ ]` antes da implementação e marcado como `[x]` após verificação.

---

## Inventário Inicial do 2º Ano (Antes do Loop 1)
1. `gases.js` — Caps. 8 e 9 (Gases Perfeitos e 1ª Lei)
2. `optics.js` — Caps. 12 e 14 (Espelhos Esféricos e Lentes Delgadas)
3. `refraction.js` — Cap. 13 (Lei de Snell, Prisma e Fibra Óptica)
4. `mhs.js` — Cap. 16 (Massa-Mola, Pêndulo e MCU)
5. `waves.js` — Caps. 17 a 19 (Cordas Vibrantes e Interferência 2D)

---

## Loop 1 — Termometria, Dilatação Térmica & Upgrades em Gases/Óptica ✅

### 1. Melhorias em Simuladores Existentes do 2º Ano
- [x] **`gases.js` — Transformação Adiabática + Rótulos nas Isotermas:**
  - Adicionada transformação `adiabatic` (`Q = 0`, `T·V^(2/3) = cte`), selo `🧱 ISOLADO (Q = 0)` bloqueando 🔥/❄️ e `🌡️ T FIXA` no modo isotérmico, além dos rótulos `200K / 350K / 500K` nas isotermas.
- [x] **`optics.js` — Vergência (Dioptrias) & Presets dos Casos Clássicos:**
  - Adicionada Vergência `V = 100 / f_cm` (di) na telemetria de lentes e `addButtonGroup` com atalhos `p > 2f`, `p = 2f`, `f < p < 2f` e `p < f (Lupa)`.

### 2. Novo Simulador — `thermalExpansion.js` (Caps. 2 e 3)
- [x] Criado `js/sims/thermalExpansion.js` e registrado em `js/main.js` (ícone `🌡️`).
- [x] **Modo 1 — Escalas Termométricas (`°C`, `°F`, `K`):** 3 termômetros sincronizados com arraste vertical (`−273 °C` a `200 °C`) e marcos de referência.
- [x] **Modo 2 — Dilatação Linear e Chapa com Furo:** barra + chapa com furo central demonstrando expansão conjunta do furo.
- [x] **Modo 3 — Lâmina Bimetálica (Termostato / Alarme):** 2 metais selecionáveis + 🔥/❄️ fechando circuito de alarme térmico.
- [x] **Modo 4 — Dilatação Anômala da Água (`0 °C` a `10 °C`):** curva arrastável `ρ(T)` com pico em `4 °C` + corte de lago congelando no topo.
- [x] Cleanup completo de listeners em `destroy()`.

---

## Loop 2 — Calorimetria, Mudanças de Fase & Refinamentos do Loop 1 ✅

### 1. Ajustes Finos nos Arquivos do Loop 1
- [x] **`thermalExpansion.js` — Precisão visual nos 3 modos:** `maxTipY` travado em `±76 px` no pino elétrico, ticks numéricos ao lado de cada termômetro e crosta de gelo exibida apenas quando `waterT <= 3,8 °C`.
- [x] **`gases.js` — Rigor na Adiabática:** re-sincronização de `state.V = prevV * Math.pow(prevT / state.T, 1.5)` nos limites `[150 K, 600 K]`.

### 2. Novo Simulador — `calorimetry.js` (Caps. 4, 5 e 7)
- [x] Criado `js/sims/calorimetry.js` e registrado em `js/main.js` (ícone `🧊`).
- [x] **Modo 1 — Curva de Aquecimento da Água (`−20 °C` a `130 °C`):** 5 trechos exatos, ponto arrastável no gráfico `T × Q`, béquer animado (gelo → líquido → vapor) e fogareiro 🔥.
- [x] **Modo 2 — Calorímetro Interativo (`∑Q = 0`):** bloco metálico quente arrastável (Al, Fe, Cu, Au, Pb) + gráfico ao vivo `T_bloco(t)` e `T_água(t)` convergindo para `T_eq`.
- [x] Cleanup completo de listeners em `destroy()`.

---

## Loop 3 — 2ª Lei da Termodinâmica, Máquinas Térmicas e Ciclo de Carnot ✅

### 1. Ajustes Finos em `calorimetry.js`
- [x] **`calorimetry.js`:** slider renomeado para `'Massa do Bloco (m_b)'`, exibição `Água (200 g)` e limite líquido de `100 °C` com alerta de ebulição.

### 2. Novo Simulador — `heatEngine.js` (Cap. 9)
- [x] Criado `js/sims/heatEngine.js` e registrado em `js/main.js` (ícone `⚙️`).
- [x] **Modo 1 — Máquina Térmica (Ciclo de Carnot):** esquema Sankey proporcional animado + diagrama `P × V` com 4 ramos exatos e área sombreada = `τ`.
- [x] **Modo 2 — Refrigerador (Ciclo Invertido):** fluxo invertido + cálculo de `COP = T_F/(T_Q − T_F)`.
- [x] Interação direta arrastando `T_Q`/`T_F` nos reservatórios, clique no `P × V` para avançar etapa e cleanup em `destroy()`.

---

## Loop 4 — Câmara Escura, Espelho Plano (Campo Visual) e Associação de Espelhos ✅

### 1. Ajustes Finos em `heatEngine.js`
- [x] **`heatEngine.js`:** larguras proporcionais ao `COP` no modo Refrigerador + rótulos `P`, `V` e `τ = área` no Ciclo de Carnot.

### 2. Novo Simulador — `planeMirrors.js` (Caps. 10 e 11)
- [x] Criado `js/sims/planeMirrors.js` e registrado em `js/main.js` (ícone `🪞`).
- [x] **Modo 1 — Associação de 2 Espelhos Planos:** alça arrastável no Espelho 2 (`30°–180°`), presets `120°/90°/60°/45°` e objeto assimétrico `F` com enantiomorfia.
- [x] **Modo 2 — Câmara Escura de Orifício:** vela e anteparo arrastáveis, triângulos semelhantes e imagem invertida (`i/o = p'/p`).
- [x] **Modo 3 — Espelho Plano & Campo Visual:** olho `👁️` e objeto `⭐` arrastáveis com cone do campo visual e raio refletido.
- [x] Cleanup completo de listeners em `destroy()`.

---

## Loop 5 — O Olho Humano, Acomodação Visual, Anomalias e Óculos Corretivos ✅

### 1. Ajustes Finos em `planeMirrors.js`
- [x] **`planeMirrors.js`:** aplicado `ctx.clip()` na caixa da Câmara Escura, adicionadas hachuras opacas nas costas dos Espelhos 1 e 2 e nota de bissetriz quando `360°/α` é ímpar.

### 2. Novo Simulador — `humanEye.js` (Cap. 15 — Foco do Plano 2027)
- [x] Criado `js/sims/humanEye.js` e registrado em `js/main.js` (ícone `👁️`).
- [x] **Corte Anatômico Interativo:** Córnea, Íris, Cristalino dinâmico (acomodação), Retina/Fóvea e Nervo Óptico, com variação axial do globo na Miopia/Hipermetropia.
- [x] **4 Condições Visuais:** Emétrope, Miopia, Hipermetropia e Presbiopia.
- [x] **Objeto arrastável** (`25 cm` a `∞`) + **Óculos Corretivos (`−6,0` a `+6,0 di`)** + botão **"✨ Receitar Lente Ideal"**.
- [x] **Tabela de Snellen (`E / F P / T O Z`)** com `blur()` dinâmico conforme o erro focal na retina + telemetria e cleanup em `destroy()`.

---

## Loop 6 — Upgrades em Óptica Geométrica (Equação de Gauss ao Vivo & Dioptro Plano / Peixe) ✅

### 1. Ajustes Finos em `humanEye.js`
- [x] **`humanEye.js`:** `hyperopia.maxAccomDi = 4.5` + trecho tracejado virtual quando `focusX > retinaX`.

### 2. Upgrade Aprofundado em `optics.js` (Caps. 12 e 14)
- [x] **Equação de Gauss Resolvida ao Vivo no Canvas:** cartão com substituição numérica em tempo real.
- [x] **Atalhos Pedagógicos & Arraste Completo:** botões `∞ Objeto no Foco (p = f)`, `🚗 Retrovisor (Convexo)` e arraste de `hObj` em `−125..+125 cm`.

### 3. Upgrade Aprofundado em `refraction.js` (Cap. 13)
- [x] **4º Modo Interativo — Dioptro Plano (`🐟 Peixe na Piscina`):** peixe e observador arrastáveis, raios refratados + prolongamentos tracejados formando o peixe aparente na profundidade `h' = h·(n_obs/n_obj)`.
- [x] **Velocidade da Luz no Meio (`v = c / n`):** exibida em `×10⁸ m/s` na telemetria.

---

## Loop 7 — Acústica: Efeito Doppler (Mach), Tubos Sonoros e Batimentos ✅

### 1. Ajustes Finos nos Arquivos do Loop 6
- [x] **`optics.js`:** rótulo `"Objeto"` ajustado dinamicamente acima/abaixo quando invertido.
- [x] **`refraction.js`:** adicionado rótulo `"Peixe aparente"` junto ao peixe translúcido.

### 2. Novo Simulador — `acoustics.js` (Cap. 19 — Acústica)
- [x] Criado `js/sims/acoustics.js` e registrado em `js/main.js` (ícone `🔊`).
- [x] **Modo 1 — Efeito Doppler & Cone de Mach:** fonte móvel (`🚑`/`✈️`), Cone de Mach supersônico (`M > 1`) e observador `👂` arrastável com `f_obs` radial exata.
- [x] **Modo 2 — Tubos Sonoros (Aberto vs. Fechado):** comprimento `L` arrastável, harmônicos pares/ímpares, partículas longitudinais e marcadores `N`/`V`.
- [x] **Modo 3 — Batimentos Sonoros (`f_bat = |f₁ − f₂|`):** 3 painéis com envoltória + áudio real opcional via Web Audio API.
- [x] Cleanup completo em `destroy()` (listeners + fechamento seguro de `AudioContext`).

---

## Loop 8 — Amortecimento no MHS, Teste Terra/Lua e Fenda Dupla de Young ✅

### 1. Ajuste Fino em `acoustics.js`
- [x] **`acoustics.js`:** silenciar suavemente `gainNode` quando `state.playing === false` para não manter zumbido em pausa.

### 2. Upgrade Aprofundado em `mhs.js` (Cap. 16 — MHS Amortecido & Gravidade)
- [x] **Slider de Amortecimento (`b`, `0,0` a `1,5`):** integrar com RK4 tanto o Massa-Mola (`x'' = −(k/m)x − (b/m)x'`) quanto o Pêndulo (`θ'' = −(g/L)senθ − (b/m)θ'`), exibindo decaimento no osciloscópio, queda real de `Emec` e regime (`Ideal`, `Subamortecido`, `Crítico/Superamortecido`).
- [x] **Botão `🌙 Lua (g = 1,6)` ↔ `🌍 Terra (g = 9,8)`:** 1 clique provando que o Pêndulo desacelera `2,5×` na Lua enquanto o Massa-Mola mantém o mesmo período `T`.

### 3. Upgrade Aprofundado em `waves.js` (Cap. 18.4 — Fenda Dupla de Young)
- [x] **3º Modo — Experiência da Fenda Dupla de Young:** laser `λ = 380–700 nm` (cor RGB real), separação `d = 0,15–0,80 mm`, fendas `S₁`/`S₂`, anteparo com franjas reais, curva `I(y) = I₀·cos²(π·d·y/(λ·D))` e **sonda vertical arrastável no anteparo** medindo `y`, ordem `m` e `Δy = λ·D/d`.

---


## Loop 9 — Auditoria Geral dos 11 Simuladores do 2º Ano & Cap. 6 (Propagação do Calor) ✅

### 1. Fechamento da Lacuna Curricular — Cap. 6 (Propagação do Calor)
- [x] **`calorimetry.js` — Novo 3º Modo: Propagação do Calor (Condução / Fourier, Convecção e Irradiação — Cap. 6):**
  - Atualizar `cap` para `'Caps. 4 a 7 — Calorimetria, Propagação do Calor e Mudanças de Fase'` (e `SIM_META` em `main.js`) e o seletor para 3 modos (`1. Curva T×Q`, `2. Calorímetro`, `3. Propagação`).
  - **Condução (Lei de Fourier `Φ = k·A·Δθ / L`):** ponte metálica entre Fonte Quente (`100 °C`) e Fria (`0 °C`) com **comprimento `L` arrastável no canvas**, seletor de material (`Cobre k=400`, `Alumínio k=237`, `Ferro k=80`, `Vidro k=1,0`, `Madeira k=0,15 W/m·K`), gradiente térmico colorido ao vivo e fluxo `Φ` em Watts + mini-painel visual comparando **Condução** (sólido), **Convecção** (correntes ascendentes/descendentes em fluido) e **Irradiação** (ondas IV no vácuo).

### 2. Bugs Físicos e Visuais Detectados na Auditoria (Loops 1–8)
- [x] **`mhs.js` — Sentido da projeção MCU & Regime do Pêndulo:**
  - Corrigido o sinal em `my = mcuCy + (state.vS / omega0) * 100` para que a partícula do MCU gire no **sentido anti-horário trigonométrico padrão** (`x = A·cos ωt`, `y = A·sen ωt`).
  - Classificado o regime amortecido do Pêndulo (`MHS Ideal` / `Subamortecido` / `Crítico/Super.`) usando `zetaP = bEff / (2 * state.mass * omega0)` igual ao Massa-Mola.
- [x] **`waves.js` — Restaurar cartão flutuante da sonda `P`, slider `μ` (Taylor) e `D` arrastável em Young:**
  - Restaurado o cartão flutuante junto à sonda `P` no Tanque 2D (`Δd = ... λ` + `★ CONSTRUTIVA / ✕ DESTRUTIVA`) e o slider de densidade linear `μ` (`0,005–0,04 kg/m`) na Equação de Taylor.
  - Adicionado arraste horizontal da barreira das fendas (`slitX`) no modo Young para variar a distância `D` (`0,8–2,8 m`) ao vivo e testar `Δy = λ·D / d` nas 3 variáveis.
- [x] **`acoustics.js` — Direção visual da Ambulância `🚑`:**
  - Espelhado horizontalmente (`ctx.scale(-1, 1)`) o emoji `🚑` para que a ambulância ande para frente (`+X`) em vez de andar de ré.
- [x] **`optics.js` — Caso-limite do botão `p = f` em divergentes & sync do `hSlider`:**
  - No botão `∞ Objeto no Foco (p = f)`, alterna automaticamente de divergente (`lens-div` / `mirror-conv`) para convergente (`lens-conv` / `mirror-conc`, atualizando `typeSel.value`).
  - Sincronizado `hSlider.setDisplayValue(state.hObj)` quando o valor cruza `±20 cm`.
- [x] **Robustez Touch/Pointer nos simuladores alterados (`calorimetry.js`, `mhs.js`, `waves.js`, `acoustics.js`, `optics.js`):**
  - Registrado `window.addEventListener('pointercancel', onUp)` e removido em `destroy()` em todos os 5 arquivos.

---


## Loop 10 (Final) — Padronização Touch (11/11), Acabamento Cirúrgico & Sign-off do 2º Ano ✅

### 1. Padronização de Robustez Touch/Pointer nos Demais 6 Simuladores
- [x] Adicionado `window.addEventListener('pointercancel', onUp)` e a respectiva remoção `window.removeEventListener('pointercancel', onUp)` em `destroy()` nos 6 arquivos restantes do 2º Ano (`thermalExpansion.js`, `gases.js`, `heatEngine.js`, `planeMirrors.js`, `refraction.js`, `humanEye.js`), fechando 11/11 simuladores do 2º Ano protegidos contra arrastes presos em telas touch.

### 2. Acabamento Cirúrgico Final
- [x] **`thermalExpansion.js`:** no corte do lago (Água Anômala), camadas internas agora adaptam-se dinamicamente quando `waterT > 4,0 °C` (estratificação térmica normal com água mais quente no topo e `4,0 °C` no fundo) vs. anomalia de inverno (`waterT <= 4,0 °C`).
- [x] **`calorimetry.js`:** selo `FLUXO DE CALOR Φ` elevado para `y = 30, h = 46`, garantindo `10 px` de folga limpa acima da caixa `FONTE FRIA` (`y = 86`).
- [x] **`index.html`:** contadores estáticos de fallback atualizados para `Todos (26)` e `2º Ano • Termo, Óptica & Ondas (11)` + meta description para 26 simuladores.

### 3. Validação Total & Publicação
- [x] Validação de sintaxe (`node --check`) executada com sucesso em todos os **29 arquivos `.js`** de `Simuladores/js/` (`ALL_29_JS_FILES_OK`).
- [x] Tabela final de cobertura curricular (Caps. 1–19 do 2º Ano) registrada abaixo e alterações enviadas ao repositório `fabricio1974/Simuladores`.

---

## Resumo Final — Cobertura Curricular 2º Ano (Vol. 2, Caps. 1–19)

| # | Simulador | Arquivo | Capítulos | Destaques Interativos |
|---|---|---|---|---|
| 1 | 🌡️ Termometria & Dilatação | `js/sims/thermalExpansion.js` | Caps. 2–3 | Termômetros arrastáveis (°C/°F/K), Barra + Placa com Furo, Lâmina Bimetálica (🔥/❄️), Água Anômala & Lago |
| 2 | 🧊 Calorimetria & Propagação | `js/sims/calorimetry.js` | Caps. 4–7 | Curva `T×Q` arrastável (-20..130 °C), Calorímetro (`∑Q=0` com bloco arrastável), Propagação (Fourier com `L` arrastável + Convecção + Irradiação) |
| 3 | 🔥 Gases & 1ª Lei | `js/sims/gases.js` | Caps. 8–9 | Êmbolo arrastável, 4 transformações (incl. Adiabática `T·V^(2/3)=cte`), Isotermas de referência no diagrama `P×V` |
| 4 | ⚙️ Máquina Térmica & Carnot | `js/sims/heatEngine.js` | Cap. 9 | Fluxo Sankey animado, Ciclo de Carnot 4 etapas clicável no `P×V`, Modo Refrigerador (`COP`), `T_Q`/`T_F` arrastáveis |
| 5 | 🪞 Espelhos Planos & Câmara Escura | `js/sims/planeMirrors.js` | Caps. 10–11 | Caleidoscópio `N=360°/α-1` com espelho arrastável e enantiomorfismo (`F`), Câmara Escura, Campo Visual (`👁️`/`⭐`) |
| 6 | 🔍 Lentes & Espelhos Esféricos | `js/sims/optics.js` | Caps. 12 e 14 | Objeto e foco arrastáveis, 3 raios notáveis, Equação de Gauss ao vivo no canvas, Vergência (`di`), `p=f` e Retrovisor |
| 7 | 🌈 Refração, Prisma, Fibra & Dioptro | `js/sims/refraction.js` | Cap. 13 | Snell + Reflexão Total, Dispersão no Prisma, Fibra Óptica, Dioptro Plano (`🐟` peixe e observador arrastáveis) e `v = c/n` |
| 8 | 👁️ Óptica da Visão Humana | `js/sims/humanEye.js` | Cap. 15 | Olho anatômico com acomodação do cristalino, Miopia/Hipermetropia/Presbiopia, óculos (`-6..+6 di`), receita ideal e Tabela de Snellen desfocada |
| 9 | ⏱️ MHS Ideal, Amortecido & MCU | `js/sims/mhs.js` | Cap. 16 | Massa-Mola + projeção MCU anti-horária, Pêndulo Simples, RK4 com amortecimento (`b`), decaimento de `Emec` e teste Terra ↔ Lua |
| 10 | 〰️ Ondas, Tanque 2D & Fenda Dupla | `js/sims/waves.js` | Caps. 17–18 | Cordas vibrantes (Taylor `T`/`μ`), Tanque 2D com sonda `P` e cartão de interferência, Fenda Dupla de Young (`λ`, `d`, `D` e sonda arrastáveis) |
| 11 | 🔊 Acústica (Doppler, Tubos & Batimentos) | `js/sims/acoustics.js` | Cap. 19 | Doppler + Cone de Mach supersônico (`0..1,6 M`), Tubos Abertos/Fechados (`L` arrastável), Batimentos com Web Audio API |

