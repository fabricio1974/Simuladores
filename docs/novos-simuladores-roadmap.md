# Roadmap e Estruturação de Novos Simuladores — FísicaLab 3D

Este documento mapeia as lacunas curriculares atuais do **FísicaLab 3D** (26 simuladores ativos) e estrutura **14 novos simuladores** para equilibrar os três anos do Ensino Médio (levando o catálogo para **40 simuladores**), mantendo a arquitetura modular atual (`js/sims/*.js`, `engine3d.js`, `ui.js`, `layers.js`, painéis recolhíveis e interface minimalista).

---

## 1. Diagnóstico do Catálogo Atual (26 simuladores)

| Ano | Qtd. Atual | Cobertura Atual | Principais Lacunas Curriculares |
| :--- | :---: | :--- | :--- |
| **1º Ano • Mecânica** | **5** | Lançamento Oblíquo, Plano Inclinado, Energia, Gravitação 3D, Hidrostática | Cinemática (MRU/MRUV e gráficos), Vetores/Composição, MCU & Força Centrípeta, Colisões & Impulso, Estática (Torque/Alavancas/Polias), Hidrodinâmica (Bernoulli) |
| **2º Ano • Termo, Óptica & Ondas** | **11** | Termometria/Dilatação, Calorimetria, Gases, Máquinas Térmicas, Espelhos Planos, Lentes/Espelhos, Refração, Olho Humano, MHS, Ondas/Young, Acústica | Instrumentos Ópticos Compostos (Microscópio/Luneta), Radiação de Corpo Negro & Efeito Estufa, Entropia Estatística (Microestados) |
| **3º Ano • Eletro & Moderna** | **10** | Escala da Matéria 3D, Eletrização/Faraday 3D, Campo Elétrico, Circuitos, Força Magnética 3D, Indução/Gerador CA, Onda EM 3D, Relatividade 3D, Fotoelétrico, Radioatividade 3D | Capacitores & Circuito RC, Fontes de Campo Magnético 3D (Oersted/Solenoide), Motor Elétrico CC 3D & Transformador, Átomo de Bohr & Espectros Atômicos, Fissão/Fusão Nuclear 3D |

---

## 2. Novos Simuladores — 1º Ano (Mecânica) [+6 simuladores → total 11]

### 1.1 `kinematics` — Cinemática: Pista de Carros, Encontro e Gráficos ($s\times t$, $v\times t$, $a\times t$)
- **Arquivo**: `js/sims/kinematics.js` | **Ícone**: `🏎️` | **Modo**: 2D
- **Capítulo**: `Caps. 2 a 6 — MRU, MRUV, Encontro e Queda Livre`
- **Lacuna**: Base do 1º ano; hoje o estudante pula direto para Lançamento Oblíquo (Cap. 9).
- **Interação no Canvas**:
  - Arrastar os carros A e B diretamente na pista para definir posições iniciais ($s_{0A}, s_{0B}$).
  - Arrastar o marcador de tempo sobre os gráficos sincronizados ($s\times t$, $v\times t$, $a\times t$) para fazer *scrubbing* temporal (voltar/avançar o movimento quadro a quadro).
  - Modo **Queda Livre vs. Resistência do Ar** (comparar pena e esfera no vácuo e no ar).
- **Modos**: `MRU / MRUV (2 Carros)` | `Ultrapassagem / Encontro` | `Queda Livre (Vácuo vs. Ar)`
- **Controles**: $v_{0A}$, $a_A$, $v_{0B}$, $a_B$, toggle de vetores $\vec{v}$ e $\vec{a}$, toggle de área sob $v\times t$ ($\Delta s$).
- **Telemetria**: $t$, $s_A$, $s_B$, $v_A$, $v_B$, instante/posição de encontro.
- **Camadas Semânticas**: Vetor velocidade (ciano), vetor aceleração (âmbar), área $\Delta s$ no gráfico (esmeralda), grade/régua (cinza).

### 1.2 `vectors` — Vetores 2D/3D e Composição de Movimentos (Barco no Rio)
- **Arquivo**: `js/sims/vectors.js` | **Ícone**: `🧭` | **Modo**: 2D / 3D (`engine3d.js`)
- **Capítulo**: `Caps. 7 e 8 — Vetores e Cinemática Vetorial`
- **Interação no Canvas**:
  - Arrastar pontas dos vetores $\vec{A}$, $\vec{B}$ (e $\vec{C}$ opcional) diretamente no plano cartesiano com *snap* opcional à grade.
  - Alternar visualmente entre **Regra do Paralelogramo**, **Polígono (ponta-cauda)** e **Decomposição ($x, y$)**.
  - Modo **Barco atravessando o Rio**: arrastar o ângulo da proa do barco enquanto a correnteza arrasta o barco em tempo real, mostrando a trajetória resultante.
- **Modos**: `Soma & Subtração 2D` | `Barco no Rio` | `Vetores 3D (x, y, z)`
- **Controles**: Velocidade da correnteza, velocidade do barco, toggle de projeções $A_x, A_y$, toggle de ângulos.
- **Telemetria**: $|\vec{R}|$, $\theta_R$, $R_x$, $R_y$, produto escalar $\vec{A}\cdot\vec{B}$ (ou tempo de travessia e deriva no modo rio).

### 1.3 `circular-motion` — MCU, Polias/Engrenagens e Força Centrípeta
- **Arquivo**: `js/sims/circularMotion.js` | **Ícone**: `🎡` | **Modo**: 2D
- **Capítulo**: `Caps. 10 e 13 — MCU, Transmissão e Dinâmica Curvilínea`
- **Interação no Canvas**:
  - **Modo Globo da Morte / Looping**: arrastar a altura inicial ou ajustar $v$ para ver a Normal ($N$) zerar no topo (condição $v \ge \sqrt{gR}$) e o carrinho cair se faltar velocidade.
  - **Modo Transmissão (Polias/Engrenagens)**: arrastar os raios $R_1$ e $R_2$ diretamente nas polias acopladas por correia ou eixo comum, comparando $\omega_1, \omega_2, v_1, v_2, f_1, f_2$.
  - **Modo Pêndulo Cônico / Curva**: visualizar $\vec{F}_{cp}$, $\vec{v}$ tangencial e $\vec{a}_{cp}$ apontando sempre para o centro (e o que ocorre se o fio arrebentar — sai pela tangente!).
- **Controles**: Raio $R$, velocidade angular $\omega$ (ou $v$), botão `Cortar Fio!`, acoplamento `Correia` vs `Eixo Comum`.
- **Telemetria**: $v$, $\omega$, $T$, $f$, $a_{cp}$, $F_{cp}$ (e $N$ no topo).

### 1.4 `collisions` — Impulso, Quantidade de Movimento e Colisões 2D
- **Arquivo**: `js/sims/collisions.js` | **Ícone**: `🎱` | **Modo**: 2D
- **Capítulo**: `Cap. 16 — Impulso, Quantidade de Movimento e Colisões`
- **Interação no Canvas**:
  - Mesa de sinuca/ar sem atrito onde o usuário **arrasta a posição** e **puxa o vetor velocidade** de 2 a 4 esferas (estilingue vetorial) e clica em Disparar.
  - Mostrar o **Centro de Massa (CM)** se movendo em linha reta constante antes, durante e depois da colisão!
  - Mini-gráfico em tempo real de Força de Impacto $F\times t$ (área = Impulso $I = \Delta Q$) e barras de Energia Cinética $E_c$ vs Momento $\vec{Q}$.
- **Modos**: `1D Frontal` | `2D Mesa de Bilhar` | `Pêndulo Balístico`
- **Controles**: Coeficiente de restituição $e$ (`0` inelástica → `1` elástica), massas $m_1, m_2$, toggle de CM e vetores $\vec{Q}_1, \vec{Q}_2, \vec{Q}_{\text{total}}$.
- **Telemetria**: $Q_{\text{antes}}$, $Q_{\text{depois}}$, $E_{c,\text{antes}}$, $E_{c,\text{depois}}$, perda térmica ($\Delta E$), $e$.

### 1.5 `statics` — Estática: Gangorra (Torque), Centro de Massa e Talha/Polias
- **Arquivo**: `js/sims/statics.js` | **Ícone**: `⚖️` | **Modo**: 2D
- **Capítulo**: `Caps. 18 e 19 — Equilíbrio de Corpos Extensos e Máquinas Simples`
- **Interação no Canvas**:
  - **Modo Gangorra & Alavancas**: arrastar blocos de massas variadas (1 kg, 2 kg, 5 kg, 10 kg) e soltar em qualquer entalhe da barra; arrastar o próprio fulcro para testar alavancas interfixa, inter-resistente e interpotente.
  - **Modo Escada na Parede**: arrastar o ângulo da escada e ver as forças ($P$, $N_1$, $N_2$, $f_{at}$) até o limite de escorregamento.
  - **Modo Polias (Talha Exponencial / Cadernal)**: puxar a ponta da corda com o mouse para erguer a carga e sentir a vantagem mecânica ($F = P / 2^n$ ou $P / n$) vs o dobro de corda puxada.
- **Controles**: Número de polias móveis, coeficiente de atrito $\mu$, toggle de vetores de torque horário/anti-horário.
- **Telemetria**: $\tau_{\text{horário}}$, $\tau_{\text{anti-horário}}$, $\tau_{\text{res}}$, Vantagem Mecânica, Força aplicada.

### 1.6 `hydrodynamics` — Hidrodinâmica: Continuidade, Venturi e Efeito Bernoulli
- **Arquivo**: `js/sims/hydrodynamics.js` | **Ícone**: `💨` | **Modo**: 2D
- **Capítulo**: `Cap. 20 (Extensão) — Escoamento de Fluidos e Equação de Bernoulli`
- **Interação no Canvas**:
  - **Tubo de Venturi interativo**: arrastar as paredes superior/inferior do tubo para estreitar ou alargar seções; ver partículas de fluido acelerarem no estreitamento e os manômetros (colunas de água) baixarem onde a velocidade sobe.
  - Arrastar um **medidor portátil (manômetro + velocímetro)** para qualquer ponto dentro do tubo.
  - **Modo Asa de Avião (Sustentação)**: variar o ângulo de ataque e ver linhas de corrente, gradiente de pressão (cor) e vetor sustentação $\vec{L}$.
- **Controles**: Vazão $Q$, densidade do fluido $\rho$ (água, ar, mel/óleo), modo `Tubo de Venturi` | `Torricelli (Furo no Tanque)` | `Asa (Sustentação)`.
- **Telemetria**: Área $A$, Velocidade $v$, Pressão $P$, Vazão $Q$, Força de Sustentação / Alcance do jato.

---

## 3. Novos Simuladores — 2º Ano (Termo, Óptica & Ondas) [+3 simuladores → total 14]

### 2.1 `optical-instruments` — Instrumentos Ópticos: Microscópio Composto e Telescópio
- **Arquivo**: `js/sims/opticalInstruments.js` | **Ícone**: `🔬` | **Modo**: 2D
- **Capítulo**: `Cap. 15 — Instrumentos Ópticos de Aumento`
- **Interação no Canvas**:
  - Arrastar a distância focal da objetiva ($f_1$), da ocular ($f_2$) e a posição do objeto; acompanhar em tempo real os raios atravessando as **duas lentes** (imagem intermediária real + imagem final virtual ampliada).
  - Janela circular no canto mostrando a **"Visão pela Ocular"** (zoom e nitidez mudando ao vivo conforme o foco!).
- **Modos**: `Lupa` | `Microscópio Composto` | `Luneta Astronômica (Kepler)` | `Telescópio Refletor (Newton)`
- **Controles**: $f_{\text{obj}}$, $f_{\text{oc}}$, comprimento do tubo $L$, posição do objeto.
- **Telemetria**: Aumento linear $A_1$, aumento angular $A_2$, aumento total $G = A_1 \cdot A_2$, posição da imagem final.

### 2.2 `blackbody-greenhouse` — Radiação Térmica, Corpo Negro (Wien) e Efeito Estufa
- **Arquivo**: `js/sims/blackbodyGreenhouse.js` | **Ícone**: `☀️` | **Modo**: 2D
- **Capítulo**: `Caps. 6 e 7 (Termologia) + Ponte p/ Quântica`
- **Interação no Canvas**:
  - **Modo Corpo Negro & Estrelas**: arrastar a temperatura $T$ (300 K a 12.000 K) e ver um filamento/estrela mudar de cor (infravermelho → vermelho → amarelo Solar → branco → azul Rigel) enquanto a curva de Planck se ajusta e mostra a **Catástrofe do Ultravioleta** (clássica vs. quântica).
  - **Modo Efeito Estufa**: fótons solares (curtos, visíveis) atravessam a atmosfera, aquecem o solo e são reemitidos como infravermelho (longos); o usuário varia a concentração de $\text{CO}_2/\text{CH}_4$ e vê fótons IV sendo absorvidos e reemitidos para baixo, elevando $T_{\text{equilíbrio}}$ da Terra.
- **Controles**: Temperatura $T$, concentração de gases estufa, albedo (gelo vs. floresta vs. asfalto), toggle `Curva Clássica (Rayleigh-Jeans)`.
- **Telemetria**: $T$ (K e °C), $\lambda_{\text{pico}}$ (Lei de Wien), Potência irradiada $P/A = \sigma T^4$ (Stefan-Boltzmann), temperatura média da superfície.

### 2.3 `entropy-microstates` — Entropia Estatística, Difusão e Seta do Tempo
- **Arquivo**: `js/sims/entropyMicrostates.js` | **Ícone**: `🎲` | **Modo**: 2D
- **Capítulo**: `Cap. 9 — 2ª Lei da Termodinâmica e Entropia (Boltzmann)`
- **Interação no Canvas**:
  - Caixa dividida por uma **parede removível** (clique ou arraste a porta para abrir): partículas quentes (vermelhas) de um lado e frias (azuis) do outro, ou todas concentradas à esquerda.
  - Ao abrir a divisória, o aluno vê a difusão espontânea e um gráfico ao vivo de **Entropia $S = k_B \ln \Omega$** subindo até o equilíbrio térmico/espacial.
  - Botão **"Demônio de Maxwell"** interativo: o próprio usuário clica para abrir/fechar a portinha e tentar separar partículas rápidas das lentas, percebendo na prática por que a ordem exige trabalho/informação!
- **Modos**: `Expansão Livre` | `Equilíbrio Térmico` | `Demônio de Maxwell (Interativo)`
- **Controles**: Nº de partículas $N$, temperatura inicial $T_1 / T_2$, botão `Reverter Velocidades (t → -t)`.
- **Telemetria**: $T_{\text{esq}}$, $T_{\text{dir}}$, Entropia relativa $S/S_{\max}$, Fração à esquerda, Multiplicidade $\ln \Omega$.

---

## 4. Novos Simuladores — 3º Ano (Eletromagnetismo & Moderna) [+5 simuladores → total 15]

### 3.1 `capacitors-rc` — Capacitores, Dielétricos e Circuito RC (Carga e Descarga)
- **Arquivo**: `js/sims/capacitorsRc.js` | **Ícone**: `🔋` | **Modo**: 2D
- **Capítulo**: `Caps. 4, 5 e 8 — Capacitância, Dielétricos e Circuitos RC`
- **Interação no Canvas**:
  - **Modo Placas Paralelas**: arrastar a placa superior para mudar a distância $d$, arrastar a largura para mudar a área $A$ e **arrastar um bloco dielétrico** (vidro, papel, teflon, água) para dentro/fora das placas vendo os dipolos internos se alinharem e $C$, $E$, $V$ e $U$ mudarem (com bateria ligada vs. desligada!).
  - **Modo Circuito RC**: chave interativa de 3 posições (`Carregar` / `Aberta` / `Descarregar`), lâmpada/LED que brilha e apaga exponencialmente, e osciloscópio ao vivo com curvas $V_C(t)$ e $i(t)$ destacando a constante de tempo $\tau = RC$.
- **Controles**: $R$, $C$, $\varepsilon$, constante dielétrica $\kappa$, modo `Placas & Dielétrico` | `Circuito RC`.
- **Telemetria**: $C$, $q$, $V_C$, $i(t)$, Energia $U = \frac{1}{2}CV^2$, $\tau = RC$.

### 3.2 `magnetic-sources-3d` — Fontes de Campo Magnético 3D (Oersted, Espira e Solenoide)
- **Arquivo**: `js/sims/magneticSources3d.js` | **Ícone**: `🧲` | **Modo**: 3D (`engine3d.js`)
- **Capítulo**: `Cap. 13 — Campo Magnético Gerado por Correntes (Biot-Savart / Ampère)`
- **Lacuna**: Fecha o elo entre Eletrodinâmica (Cap. 7) e Força Magnética (Cap. 14).
- **Interação no Canvas**:
  - Cena 3D rotacionável com `createCamera3D` mostrando as linhas de campo $\vec{B}$ em 3D ao redor de um **Fio Reto**, **Espira Circular**, **Solenoide** ou **2 Fios Paralelos** (atração/repulsão magnética).
  - **Bússola 3D arrastável** (ou sonda de campo) para testar a **Regra da Mão Direita** em qualquer ponto.
  - Possibilidade de inserir um **Núcleo de Ferro** no solenoide para multiplicar $|\vec{B}|$ (eletroímã).
- **Modos**: `Fio Reto (Oersted)` | `Espira Circular` | `Solenoide 3D` | `Dois Fios Paralelos`
- **Controles**: Corrente $i$ (com inversão de sentido), nº de espiras $N$, raio $R$, toggle `Núcleo de Ferro`, toggle `Vetores da Bússola`.
- **Telemetria**: $|\vec{B}|$ no ponto da sonda, $B_{\text{centro}}$, sentido da corrente, força por metro $F/L$ (no modo 2 fios).

### 3.3 `motor-transformer-3d` — Motor Elétrico CC 3D e Transformador de Tensão
- **Arquivo**: `js/sims/motorTransformer3d.js` | **Ícone**: `⚙️` | **Modo**: 3D (`engine3d.js`)
- **Capítulo**: `Caps. 14 e 16 — Aplicações do Eletromagnetismo (Torque Magnético e Transformadores)`
- **Interação no Canvas**:
  - **Modo Motor CC 3D**: espira girando entre polos N e S em 3D, com **comutador de anel partido** e escovas visíveis; vetores $\vec{I}$, $\vec{B}$ e $\vec{F}_{\text{mag}}$ (torque) desenhados em tempo real; botão para remover o comutador e mostrar o motor travando!
  - **Modo Transformador**: núcleo laminado com bobina primária ($N_1$) e secundária ($N_2$) ligadas a uma fonte CA (ou CC para provar que transformador não funciona em CC!), fluxo magnético pulsando no núcleo e lâmpada na saída.
- **Controles**: Tensão $V_1$, $N_1$, $N_2$, frequência $f$, botão `CA vs CC`, botão `Inverter Polaridade`.
- **Telemetria**: Torque $\tau$, RPM, $V_1$, $V_2$, $I_1$, $I_2$, razão de transformação $N_2/N_1$, potência $P$.

### 3.4 `bohr-spectra-3d` — Átomo de Bohr 3D, Saltos Quânticos e Espectros Atômicos
- **Arquivo**: `js/sims/bohrSpectra3d.js` | **Ícone**: `🌈` | **Modo**: 3D (`engine3d.js`)
- **Capítulo**: `Cap. 19 — Modelo de Bohr, Quantização e Espectros de Emissão/Absorção`
- **Interação no Canvas**:
  - Átomo de Hidrogênio (ou Hélio+/Lítio²⁺) em 3D com camadas $n = 1 \dots 6$; o aluno **clica diretamente em uma órbita** ou **dispara um fóton com comprimento de onda ajustável**:
    - Se $E_{\text{fóton}} = \Delta E$, o elétron absorve e salta de camada; ao decair, emite um fóton colorido cuja linha aparece instantaneamente no **Espectrômetro** na base (séries de Lyman, Balmer e Paschen).
    - Se $E_{\text{fóton}}$ não casa com nenhum salto, o fóton atravessa o átomo sem interagir (conceito central da quantização!).
  - Integração natural com a Tabela Periódica já existente no site.
- **Modos**: `Emissão (Saltos)` | `Absorção (Disparo de Fóton)` | `Comparar Elementos (H, He, Na, Ne)`
- **Controles**: Nível inicial/final, $\lambda$ do laser, modo `Espectro de Emissão` vs `Absorção`, toggle `Onda de De Broglie` (ondas estacionárias na órbita!).
- **Telemetria**: Nível $n$, $E_n$ (eV), $\Delta E$ (eV), $\lambda$ (nm), Série espectral (UV/Visível/IV).

### 3.5 `nuclear-fission-fusion-3d` — Fissão Nuclear (Reação em Cadeia) e Fusão Estelar 3D
- **Arquivo**: `js/sims/nuclearReactions3d.js` | **Ícone**: `💥` | **Modo**: 3D (`engine3d.js`)
- **Capítulo**: `Cap. 20 — Energia Nuclear, Defeito de Massa ($E = mc^2$) e Reatores`
- **Interação no Canvas**:
  - **Modo Fissão (${}^{235}\text{U}$)**: clicar para disparar um nêutron lento em uma grade 3D de núcleos de Urânio-235; **arrastar hastes de controle (Cádmio/Boro)** para cima e para baixo no reator para controlar o fator de multiplicação $k$ (subcrítico, crítico, supercrítico).
  - **Modo Fusão (${}^2\text{H} + {}^3\text{H} \to {}^4\text{He} + n$)**: ajustar temperatura (energia cinética) para vencer a barreira eletrostática de Coulomb e fundir os núcleos liberando 17,6 MeV.
- **Controles**: Enriquecimento (% ${}^{235}\text{U}$), profundidade das hastes de controle, moderador (água pesada), temperatura do plasma (modo fusão).
- **Telemetria**: Nº de fissões/s, Fator $k$, Energia liberada (MeV), Defeito de massa $\Delta m$, Temperatura do núcleo.

---

## 5. Plano de Implementação em 3 Ondas (Priorização)

Para entregar valor rápido sem sobrecarregar o projeto, a implementação recomendada segue 3 ondas:

| Onda | Foco | Simuladores | Impacto |
| :--- | :--- | :--- | :--- |
| **Onda 1 (Essenciais do Currículo)** | Corrigir o déficit do 1º Ano + lacunas críticas do 3º Ano | `kinematics`, `collisions`, `statics`, `capacitors-rc`, `magnetic-sources-3d` | Eleva o 1º Ano de 5 → 8 e fecha o eletromagnetismo clássico completo |
| **Onda 2 (Alto Impacto Visual 3D & Quântica)** | Diferenciais tecnológicos e modernos | `bohr-spectra-3d`, `motor-transformer-3d`, `nuclear-fission-fusion-3d`, `vectors`, `circular-motion` | Expande fortemente a biblioteca 3D e a Física Moderna |
| **Onda 3 (Aprofundamento & Interdisciplinaridade)** | Fenômenos fascinantes e fechamento do 2º/1º Ano | `hydrodynamics`, `optical-instruments`, `blackbody-greenhouse`, `entropy-microstates` | Completa os 40 simuladores com temas de ENEM/vestibulares e física estatística |

---

## 6. Padrão Técnico para Todos os Novos Simuladores

Todo novo arquivo em `Simuladores/js/sims/<nome>.js` deverá seguir estritamente o contrato já consolidado no projeto:

1. **Assinatura padrão**:
   ```js
   export const novoSim = {
     id: 'slug-unico',
     year: 1 | 2 | 3,
     yearLabel: 'Xº Ano • Área',
     cap: 'Cap. N — Título Curto',
     title: 'Título Claro e Direto',
     desc: 'Descrição de 1 linha (exibida no popover de info e busca).',
     init({ canvas, ctx, controlsEl, actionsEl, telemetryEl }) {
       // ...
       return {
         update(dt) { /* física com clamp de dt */ },
         draw() { /* renderização via ctx proxy */ },
         destroy() { /* remover TODOS listeners de canvas/window */ },
       };
     },
   };
   ```
2. **Registro em `js/main.js`**: importar, adicionar em `SIMS` na ordem curricular (1º → 2º → 3º) e cadastrar ícone + `is3D` em `SIM_META`.
3. **Minimalismo & Controles**:
   - Máximo de **3 a 5 controles visíveis** por modo (usando `addButtonGroup`, `addSlider`, `addToggle` de `js/ui.js`).
   - Fórmulas sempre dentro de `.formula-box` (recolhidas automaticamente pelo `foldFormulaBoxes()`).
   - Ações principais (`Pausar`, `Reiniciar`, `Disparar`) no `actionsEl` usando ícones curtos.
4. **Compatibilidade com Camadas (`layers.js`)**:
   - Usar cores semânticas consistentes para cada categoria visual (ex.: vetores de força, vetores de velocidade, trajetórias, linhas de campo, grades) para que a aba **Camadas (Avançado)** detecte e permita controlar a opacidade de cada elemento com clareza.
5. **Suporte a Tema Claro/Projetor**:
   - Ler cores de fundo/texto via CSS variables ou respeitar `document.documentElement.dataset.theme` quando necessário, garantindo legibilidade em sala de aula (modo Projetor).
