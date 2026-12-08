# Relatório de Melhorias em 10 Loopings — Todos os Simuladores (1º, 2º e 3º Ano)

> **Protocolo rigoroso:** Em cada looping (1 a 10), o subagente revisor audita os arquivos-alvo, registramos a lista de melhorias pendentes (`[ ]`) neste documento, lemos o documento de volta antes de editar, implementamos, validamos com importação ESM real no Node.js e marcamos `[x]` antes de avançar para o próximo looping.

---

## Loop 1 — Infraestrutura Visual (`ui.js`, `engine3d.js`) & `projectile.js` ✅

### 1. `js/ui.js`
- [x] Exportado helper `drawHandle(ctx, x, y, active = false, color = '#fbbf24', r = 8)` para alças arrastáveis touch-friendly.

### 2. `js/engine3d.js`
- [x] Exportado `depthAlpha(z, zRange = 200, minA = 0.22, maxA = 1.0)` e `drawPolygon3D(ctx, pts, fill, stroke, lineWidth)`.

### 3. `js/sims/projectile.js`
- [x] **Desambiguar cores & tipografia mínima:** borda do solo alterada para `#64748b` e fontes da régua e rastros fantasmas ajustadas para `11px`.
- [x] **Alça da mira com `drawHandle`:** substituído círculo manual por `drawHandle` e hitbox ampliada para `26px`.
- [x] **Modo Desafio (ocultar prévia):** adicionado `state.showPreview` e checkbox `"Mostrar prévia tracejada"`.
- [x] **Marcas de tempo (`Δt = 0,5 s`):** adicionado `state.showTimeMarks` com pontos estroboscópicos a cada `0,5 s`.
- [x] **Câmera lenta (`0,25× / 0,5× / 1×`):** adicionado `state.timeScale` com seletor de 3 velocidades.

---


## Loop 2 — 1º Ano Mecânica (`inclinedPlane.js` & `energy.js`) ✅

### 1. `js/sims/inclinedPlane.js`
- [x] **Alça do ângulo `θ` com `drawHandle` & selo sem colisão:** `drawHandle` no vértice superior com rótulo à esquerda e selo compacto livre da rampa.
- [x] **Vetor Resultante `F_R` & escala visual dos vetores:** checkbox `"Mostrar Resultante (F_R)"` (`#22d3ee`) e slider `"Escala dos Vetores"` (`0,5×–1,8×`).
- [x] **Rótulos sem sobreposição em `drawLabeledVec`:** offsets/alinhamentos dedicados por vetor com fundo translúcido.

### 2. `js/sims/energy.js`
- [x] **Suportes da montanha-russa & acabamento do trilho:** pilares verticais sob a pista e trilho com destaque metálico interno.
- [x] **Rastro de velocidade colorido (ciano→vermelho) & câmera lenta (`0,25× / 0,5× / 1×`):** histórico de 38 pontos + seletor `timeScale`.
- [x] **Valores numéricos em Joules nas barras:** `${Math.round(b.val)}J` exibido no topo de cada barra (`Ep`, `Ec`, `Emec`, `Ediss`).

---


## Loop 3 — 1º Ano Gravitação 3D e Hidrostática (`gravity3d.js` & `hydrostatics.js`) ✅

### 1. `js/sims/gravity3d.js`
- [x] **Alça do vetor `v` com `drawHandle` & hitbox touch (`26px`):** substituído por `drawHandle` com captura ampliada.
- [x] **Slider de velocidade (`0,5×–3×`) & toggle da grade polar 3D:** `simSpeed` aplicado no integrador Verlet e em `sectorTimer` + checkbox da grade.
- [x] **Marcadores de Periélio e Afélio na órbita:** projeção 3D analítica de **`Periélio`** (`#fbbf24`) e **`Afélio`** (`#a78bfa`) em órbitas elípticas.

### 2. `js/sims/hydrostatics.js`
- [x] **Escala graduada em metros na parede do tanque:** régua vertical (`0m..4m`, `50 px = 1 m`) controlada por checkbox.
- [x] **Hachura visual do volume submerso `V_sub` no bloco:** `ctx.clip()` com hachura diagonal ciano translúcida.
- [x] **Alça do êmbolo com `drawHandle` e texto `11px` no Modo Pascal e manômetro:** `drawHandle` no Êmbolo 1 e rótulo limpo à esquerda.

---


## Loop 4 — 2º Ano Termologia (`thermalExpansion.js` & `calorimetry.js`) ✅

### 1. `js/sims/thermalExpansion.js`
- [x] **Slider de ampliação visual (`50×–400×`) no Modo Linear/Furo:** adicionado `visualZoom` com clamp `±0.42` e `pcy = 352` sem colisão.
- [x] **Modo Escalas sem colisão nos ticks + `drawHandle`:** fontes `11px`, linha guia tracejada atrás dos tubos com `drawHandle` e ticks deslocados.
- [x] **Eixo Y numérico em `ρ(T)` & `drawHandle` no Modo Água Anômala:** `axX = 104`, rótulos `999,7..1000,0` (`11px`) + `'ρ (kg/m³)'` e `drawHandle`.

### 2. `js/sims/calorimetry.js`
- [x] **Toggle de energia em Joules/kJ (`1 cal = 4,186 J`):** adicionado `useJoules` + checkbox convertendo telemetria, eixo X e `Lv`.
- [x] **Slider de temperatura inicial da água (`T_água`, `5..60 °C`) no Calorímetro:** exposto `state.tWater0` via `addSlider`.
- [x] **`drawHandle` na Curva `T×Q` sem sobrepor `"Fusão (Latente)"` & fontes `>= 11px`:** aplicado `drawHandle`, ajustados rótulos dos patamares e fontes `11px`.

---


## Loop 5 — 2º Ano Termodinâmica (`gases.js` & `heatEngine.js`) ✅

### 1. `js/sims/gases.js`
- [x] **Checkboxes de isotermas de referência e vetores de velocidade:** adicionados `showIsotherms` e `showVelVectors` com setas proporcionais a `√(T/300)`.
- [x] **Alças `drawHandle` no êmbolo e no ponto `P×V`:** `drawHandle` na lateral do êmbolo e no ponto do diagrama `P×V`.
- [x] **Legenda sem colisão + fontes `>= 11px`:** cartão translúcido compacto no canto superior direito sem cruzar `'P (atm)'` nem isotermas.

### 2. `js/sims/heatEngine.js`
- [x] **Toggle de escala logarítmica no eixo `V` do diagrama `P×V`:** adicionado `logVolume`, amostragem geométrica e centróide de `'τ = área'` nos 4 vértices.
- [x] **Partículas térmicas animadas nas setas Sankey (`Q_Q`, `τ`, `Q_F`) + fontes `>= 11px`:** pacotes luminosos fluindo no sentido de Motor vs. Refrigerador.

---


## Loop 6 — 2º Ano Óptica Geométrica (`planeMirrors.js`, `optics.js` & `refraction.js`) ✅

### 1. `js/sims/planeMirrors.js`
- [x] **`drawHandle` no Espelho 2 (Modo 1) + correção de corte de `O'` (Modo 3):** `drawHandle` na ponta do Espelho 2 e clamp de `O'` em `h - 26` com rótulo acima.
- [x] **Cotas visuais `p` e `p'` + alça no anteparo da Câmara Escura (Modo 2):** linhas de cota `p`/`p'` abaixo da câmara + `drawHandle` no anteparo.

### 2. `js/sims/optics.js`
- [x] **Toggle `"Mostrar cartão Equação de Gauss"`:** adicionado `showGaussCard` + checkbox e fonte `11px`.
- [x] **Setas triangulares clássicas no Objeto/Imagem + `drawHandle`:** `drawArrow` + `drawHandle` no Objeto, seta triangular na Imagem e `drawHandle` nos focos.

### 3. `js/sims/refraction.js`
- [x] **Transferidor graduado (`30°`, `60°`) no Modo Snell + toggle `"Mostrar retas Normais"`:** marcas a cada `15°`, rótulos `30°`/`60°` (`11px`) e normal opcional em Snell e Prisma.
- [x] **Alça visual `drawHandle` de rotação no Prisma + fonte `>= 11px`:** `drawHandle` no vértice superior (`'↻ girar'`), captura `145px` e `'Peixe aparente'` em `11px`.

---


## Loop 7 — 2º Ano Visão, MHS, Ondas e Acústica (`humanEye.js`, `mhs.js`, `waves.js`, `acoustics.js`) ✅

### 1. `js/sims/humanEye.js`
- [x] **Rótulos anatômicos completos + `drawHandle` no objeto + fontes `>= 11px`:** rótulos com guias para Córnea, Cristalino, Retina e Nervo Óptico + `drawHandle`.

### 2. `js/sims/mhs.js`
- [x] **Câmera lenta (`0,25× / 0,5× / 1×`), marcações `+A / 0 / −A` e envoltória `e^(−bt/2m)`:** `timeScale`, `simT`, guias `+A / 0 / −A` e envoltória exponencial âmbar tracejada.

### 3. `js/sims/waves.js`
- [x] **Checkbox `"Linhas nodais (Tanque 2D)"`:** realce avermelhado nas hipérboles destrutivas em tempo real.
- [x] **`drawHandle` na barreira `D` e na sonda de Young + fontes `>= 11px`:** substituídos por `drawHandle`.

### 4. `js/sims/acoustics.js`
- [x] **Onda de Pressão (defasada 90°) + `drawHandle` na boca do tubo `L`:** envoltória laranja tracejada de pressão + `drawHandle` + clamp do observador.
- [x] **Slider de volume do Web Audio (`1%–15%`):** `audioVol` aplicado em `startAudio()` e `update()`.

---


## Loop 8 — 3º Ano Eletrostática, Campo Elétrico e Circuitos (`electrostatics3d.js`, `electricField.js` & `circuits.js`) ✅

### 1. `js/sims/electrostatics3d.js`
- [x] **`depthAlpha` no wireframe 3D da Gaiola de Faraday com oclusão frente/fundo:** segmentos traseiros antes do sensor e frontais depois com `depthAlpha`.
- [x] **Toggle `"Auto-rotação 3D"` + fontes `>= 11px`:** adicionado `autoSpin` + checkbox controlando `cam.update(dt, state.autoSpin)`.

### 2. `js/sims/electricField.js`
- [x] **`drawHandle` na sonda `q₀` (hitbox `26px`) + cartão `>= 11px`:** substituído por `drawHandle` com hitbox ampliada.
- [x] **Slider `"Densidade das linhas de força"` (`6` a `20`):** conectado a `drawFieldLines()`.

### 3. `js/sims/circuits.js`
- [x] **Checkboxes `"Colorir fios por potencial (+U → 0V)"` e `"Sentido convencional (+ → −)"`:** coloração por potencial e inversão do fluxo com legenda `11px`.
- [x] **Filamento espiral interno e rosca metálica nas lâmpadas + fontes `>= 11px`:** filamento aceso/apagado dentro do bulbo e textos em `11px`.

---


## Loop 9 — 3º Ano Eletromagnetismo 3D (`magneticForce.js`, `induction.js` & `emWave3d.js`) ✅

### 1. `js/sims/magneticForce.js`
- [x] **`depthAlpha` nos segmentos da hélice 3D:** trilha desenhada segmento a segmento modulando `globalAlpha` e `lineWidth` pela profundidade `z`.
- [x] **Seletor de câmera lenta (`0,25× / 0,5× / 1×`) + rótulos `v`, `Fm`, `Fe` no Modo 2D:** `timeScale` aplicado aos integradores 2D/3D e rótulos `11px` além das pontas dos vetores 2D.

### 2. `js/sims/induction.js`
- [x] **Escala graduada (`−5..0..+5 V`) no galvanômetro + fonte `>= 11px`:** ticks principais (`30°`) e sub-ticks (`15°`), rótulos `−5`, `0`, `+5` e `'GALV. (V)'` com ponteiro calibrado em `±5 V`.
- [x] **Slider de resistência da lâmpada (`R`, `2..20 Ω`) afetando `i = ε/R` e brilho:** telemetria com corrente `i = ε/R` e brilho baseado em `P = ε²/R`.

### 3. `js/sims/emWave3d.js`
- [x] **Oclusão 360° da placa polarizadora por profundidade `z` + clamp de `'c (propagação)'`:** ordenação z-sort (painter's algorithm) dos 3 blocos (`x < 0`, placa, `x > 0`) e clamp do rótulo dentro do canvas.
- [x] **Checkbox `"Mostrar apenas envoltórias (sem setas)"`:** loop de setas periódicas condicionado a `!state.envelopesOnly`.

---


## Loop 10 (Final) — 3º Ano Física Moderna (`photoelectric.js`, `relativity3d.js` & `radioactivity3d.js`) ✅

### 1. `js/sims/photoelectric.js`
- [x] **Toggles `"Retas paralelas de outros metais"` e unidade `eV` vs. `J (×10⁻¹⁹)`:** `showOtherMetals` condicionando as retas dos outros 4 metais e legenda de inclinação `h`, e `useJoules` (`1 eV = 1,602×10⁻¹⁹ J`) na telemetria, gráfico e barras de energia.
- [x] **Aviso de corte fora do feixe de fótons, hitbox ampliada no cátodo + `drawHandle` e fontes `>= 11px`:** selo escuro com borda vermelha na base do tubo, cátodo `±36px`, `drawHandle` na barra do espectro e no gráfico, fontes `>= 11px`.

### 2. `js/sims/relativity3d.js`
- [x] **Faces translúcidas (`drawPolygon3D`) + `depthAlpha` na nave 3D e `drawHandle` em `γ`:** `shipFaces` ordenadas por `z` médio (painter's order) com `drawPolygon3D`, arestas com `depthAlpha` e `drawHandle` no ponto arrastável de `γ`.
- [x] **Toggle `"Triângulo de Pitágoras anotado"` no relógio de luz + fontes `>= 11px`:** sombreamento suave do triângulo retângulo, marca de `90°` e rótulos `c·Δt`, `c·Δt₀` e `v·Δt` em `11px` quando `beta > 0,08`.

### 3. `js/sims/radioactivity3d.js`
- [x] **Cubo wireframe 3D + `depthAlpha`, toggle `"Linhas de meia-vida"` e legenda sem colisão:** 12 arestas sutis `±88` frente/fundo em torno dos 125 núcleos, checkbox `"Linhas de meia-vida (50%, 25%, 12,5%)"` (horizontais e verticais `1T½..3T½`), legenda no canto superior direito com cartão escuro.
- [x] **Botão `"↺ Resetar Placas"` no modo Blindagem + fontes `>= 11px`:** `resetPlates()` restaurando Papel (`265`), Alumínio (`370`) e Chumbo (`485`) em `y = 240` e fontes `>= 11px`.

---

## Resumo Final do Ciclo (10/10 Loops Concluídos) ✅
- **Cobertura:** Base compartilhada (`ui.js`, `engine3d.js`) + todos os simuladores do 1º, 2º e 3º Ano.
- **Validação Técnica:** Todos os 30 módulos ES importados com sucesso via Node ESM (`ALL_ESM_OK: 30 modules`) + `node --check js/main.js` sem erros.

