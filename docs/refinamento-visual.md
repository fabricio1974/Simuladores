# Refinamento Visual & Opções — Relatório por Simulador

> Relatório inicial gerado por análise de cada um dos 26 simuladores (visual, camadas por cor, opções), seguido da aplicação.
> Legenda: ✅ aplicado nesta rodada • 🔜 sugerido para a próxima rodada

## 0. Recursos globais (valem para os 26 simuladores)

| Pedido | Solução | Status |
|---|---|---|
| Abas recolhíveis | Painéis **Controles**, **Telemetria**, **Camadas**, **Fórmulas** (dobrável), grupos de série do **Catálogo** e o catálogo inteiro (`☰` / `«`). Estado salvo no navegador | ✅ |
| Reduzir opacidade até remover elementos | Aba **Camadas**: cada grupo de cor desenhado vira uma camada com slider `0–100 %`, botão 👁 e destaque ao passar o mouse (`js/layers.js`, proxy no `ctx`) | ✅ |
| Tabela periódica | Modal com 118 elementos, busca, filtro por categoria, massa, período/grupo, estado e configuração eletrônica (`js/periodic.js`; botão no topo ou tecla `T`) | ✅ |
| Balões `ⓘ` | Título do simulador, Controles, Telemetria, Camadas, Catálogo e Tabela Periódica | ✅ |
| Design moderno/tecnológico | Novo design system (vidro fosco, grade técnica, acentos por série, HUD de telemetria, tema claro "Projetor Pro") | ✅ |
| Texto mínimo legível no canvas | Proxy força fontes ≥ 11 px (corrige 9 / 9,5 / 10 px de `waves`, `calorimetry`, `radioactivity3d`…) | ✅ |
| Fundo nunca é atenuado | `fillRect` cobrindo > 85 % do canvas ignora as camadas | ✅ |
| `pointercancel` (touch) | Padronizado nos 26 simuladores + `engine3d.js` | ✅ |
| Volume nas esferas 3D | Brilho especular em `drawSphere3D` | ✅ |

## 1. Análise por simulador (resumo)

### 1º Ano
| Simulador | Achados | Sugestões / opções |
|---|---|---|
| `projectile` | Solo e rastro usam o mesmo azul; alça da mira pequena | 🔜 toggle "modo desafio" (ocultar prévia) · câmera lenta · marcas de tempo |
| `inclinedPlane` | Rótulos P/Pₓ/Pᵧ/f_at colidem com massa alta | 🔜 mostrar só forças reais · escala dos vetores |
| `energy` | Pista sem apoios; barras sem valor em J | 🔜 valores em J nas barras · rastro de velocidade |
| `gravity3d` | Alça de `v⃗` pequena; trilha não passa "atrás" do Sol | 🔜 grade polar opcional · velocidade 0,5–3× · periélio/afélio |
| `hydrostatics` | `P`/`E` sobre bloco pequeno; textos 10 px | 🔜 escala graduada · vetores de pressão lateral |

### 2º Ano
| Simulador | Achados | Sugestões / opções |
|---|---|---|
| `thermalExpansion` | Linha cruzando ticks (escalas); aviso perto da chapa a 200 °C | 🔜 fator de ampliação visual · valores nos eixos ρ(T) |
| `calorimetry` | Fontes < 10 px (✅ corrigido); rótulo "Fusão" encostado no ponto | 🔜 kJ além de kcal · T inicial da água |
| `gases` | Legenda perto de "P (atm)"; haste do êmbolo no topo | 🔜 vetores de velocidade · toggle isotermas/τ |
| `heatEngine` | Com T_Q/T_F altos o ciclo `P×V` fica espremido | 🔜 eixo V logarítmico · rótulos das etapas |
| `planeMirrors` | Legenda colide com imagens virtuais; cota de p/p′ ausente | 🔜 cotas p e p′ · circunferência das imagens |
| `optics` | Cartão de Gauss pode cobrir objeto/raios; ponta do objeto é ponto | 🔜 toggle do cartão · seta clássica (✅ ocultar via Camadas) |
| `refraction` | Transferidor sem graus; alça do prisma pouco visível | 🔜 transferidor graduado · normais das faces |
| `humanEye` | Título perto do quadro de Snellen; faltam rótulos anatômicos | 🔜 rótulos completos · grau personalizado do defeito |
| `mhs` | Rótulo `v⃗` perto do MCU; osciloscópio sem marcações | 🔜 ocultar energia · envoltória e^(−bt/2m) · câmera lenta |
| `waves` | Badge `↔ D` 9 px (✅); tanque levemente pixelado | 🔜 linhas nodais · resolução do tanque |
| `acoustics` | Observador pode sair da margem; N/V não distinguem deslocamento/pressão | 🔜 onda de pressão (90°) · volume do áudio |

### 3º Ano
| Simulador | Achados | Sugestões / opções |
|---|---|---|
| `matterScale` | Régua inferior fina p/ toque; rótulos podem sobrepor ao girar | 🔜 auto-rotação on/off · opacidade da nuvem quântica |
| `electrostatics3d` | Wireframe sem atenuação por profundidade | 🔜 depth-cueing · velocidade de rotação |
| `electricField` | Sonda pequena em touch; `-V` e cargas negativas com a mesma cor | 🔜 densidade das linhas · mapa contínuo de V |
| `circuits` | Lâmpadas simples; fios sem cor por potencial | 🔜 fios coloridos por potencial · circuito misto |
| `magneticForce` | `B⃗` e elétron na mesma cor; vetores 2D sem rótulo | 🔜 rótulos dos vetores · câmera lenta |
| `induction` | Galvanômetro sem escala | 🔜 osciloscópio Φ(t)/ε(t) · R da lâmpada |
| `emWave3d` | Oclusão da placa polarizadora ao girar 360° | 🔜 projeções XY/XZ · só envoltórias |
| `photoelectric` | Aviso vermelho sobre os fótons | 🔜 retas dos outros metais · eV ↔ J |
| `relativity3d` | Nave só wireframe | 🔜 faces translúcidas · triângulo de Pitágoras anotado |
| `radioactivity3d` | Legenda sobre a curva; placas arrastáveis sobre o Geiger | 🔜 linhas de meia-vida · reset das placas · N₀ |

## 2. Recomendações de design (aplicadas no redesign)
1. Shell com painéis recolhíveis e transições suaves ✅
2. Superfícies em vidro com bordas de brilho sutil e grade técnica no fundo ✅
3. Tema claro "Projetor Pro" mantendo o canvas em moldura escura ✅
4. Tipografia: Space Grotesk (títulos), Inter (interface), JetBrains Mono (números) ✅
5. Telemetria como HUD com barra de acento ✅
6. Balões `ⓘ` para tirar textos longos da interface ✅
7. Tabela periódica integrada ao topo ✅
8. Alvos de arraste ≥ 24 px (`drawHandle` comum) 🔜
9. Motor 3D: depth-cueing e faces ordenadas em Z 🔜
