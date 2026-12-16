# Série "Regras Imperial 040" — padrão oficial

O **vídeo 01** (`src/videos/regras-01-estrada/`) foi aprovado como **perfeito** pelo dono.
Todo vídeo novo da série **copia essa pasta** e segue este documento **exatamente**:
mesmas medidas, mesmas câmeras, mesmos componentes e o mesmo jeito de narrar.
Só muda o conteúdo da regra.

Arquivo final do 01: `exemplos/regras-01-estrada.mp4` (56,9 s) — referência visual oficial.

---

## 1. Formato
- **Instagram Stories / Reels / TikTok**: 1080x1920, 30 fps, H.264 `yuv420p` bt709, com áudio AAC.
- **Duração ≤ 60 s** (limite do Stories). Mire em **55–58 s**. A composição dura `fim da última palavra + 1,4 s`.
- Pasta do vídeo: `src/videos/regras-NN-<tema>/` (ex.: `regras-02-posto`), id da composição `RegrasNN<Tema>` (ex.: `Regras02Posto`).
- Áudio em `public/videos/regras-NN-<tema>/narracao.mp3`. Registrar em `src/Root.tsx` igual ao 01.
- Render: `npm run render -- RegrasNN<Tema> out/regras-NN-<tema>.mp4`.

## 2. Estrutura do roteiro (sempre esta ordem)
1. **Gancho** (1 frase, ~5 s): o risco/benefício. Ex.: "Gravar o comboio fica top, mas um vacilo e o rolê acaba em acidente."
2. **Abertura da série**: "Regras Imperial zero quatro zero, vídeo N: <tema>."
3. **Passos numerados**: "Primeiro: … Segundo: … Terceiro: … Quarto: …" (3 ou 4 passos; frases curtas, ordem direta).
4. **O ERRADO** dentro do passo onde ele acontece, sempre com a chamada do personagem **"emocionado"**: "Tá emocionado? Segura. …" + a consequência ("um descontrole vira acidente").
5. **Fecho**: "Manda pra aquele amigo emocionado do comboio." (ou variação com o tema, mantendo "Manda pra aquele amigo …").

Regras de texto:
- Português falado, informal: "pra", "tá", "rolê", "vacilo", "top".
- **Só o que o clube realmente faz.** Quando o dono disser como o clube faz algo, use exatamente isso no vídeo
  (ex.: o aviso é o **pisca-alerta**, não rádio).
- **Não colocar ressalvas legais na fala** (artigo de lei, "é infração" etc.). Se algo tiver ponto legal sensível,
  transformar em **orientação curta e prática** dentro da regra (ex.: "Pisca o alerta e desliga" — alerta só como aviso rápido).
  Se houver dúvida técnica, **perguntar ao dono** antes de escrever.
- Números lidos por extenso no texto enviado à voz: "zero quatro zero", "vídeo um".
- Mostrar o roteiro + lista de cenas e **esperar OK** antes de montar.

## 3. Narração (ElevenLabs, no Chrome do dono — conta já logada)
- Página: Text to Speech. **Voz: "Elvis – Resonating, Deep and Engaging"** (brasileira, grave, firme). Não usar a "Adam" (sotaque inglês).
- **Modelo: Eleven v4**. Stability 50%, Similarity 75% (padrão). **Language: Portuguese.**
- Colar o texto (com números por extenso) → **Generate speech**. Cada geração dá **2 versões** e cobra só uma (~1 crédito por caractere).
- Baixar as duas; usar a que tiver **≤ 58 s** (de preferência a mais curta) como `narracao.mp3`; a outra vira `narracao-alternativa.mp3`.
- Medir: `ffprobe -v error -show_entries format=duration -of csv=p=0 <arquivo>`.
- Avisar o dono do gasto antes de gerar de novo.

## 4. Sincronia (Whisper)
- `npm run transcrever -- regras-NN-<tema>` → `captions.json`.
- `correcoes.json` padrão: `{"para": "pra"}` (o Whisper escreve "para" mesmo a voz dizendo "pra").
- No `roteiro.ts`: `export const CAPTIONS = captionsJson as Caption[]` e `T(palavra, ocorrência)` / `F(...)`.
- **Atenção à ocorrência** das palavras repetidas ("um", "quem", "olho", "esquerda"…): conte as ocorrências no `captions.json`
  e confira imprimindo os tempos (`T('olho', 2)` etc.) antes de renderizar.
- Tudo (cortes, selos, carimbos, etiquetas, pisca-alerta, manobras dos carros) amarrado a palavras — nunca tempo chutado.

## 5. Cenário e carros
- **Rodovia de pista dupla** `<HighwayScene track={ROAD}/>` (`components/3d/Highway.tsx`): faixas de 3,6 m, faixa da direita `HIGHWAY.RIGHT_LANE`, esquerda `HIGHWAY.LEFT_LANE`, tracejado, acostamento, guard-rail, árvores, placas.
  Estrada do 01: `buildTrack({width: 7.2, points: [[0,-50],[0,400],[40,800],[140,1150],[200,1500],[180,1900],[100,2250],[60,2750]]})`.
- Carros = hatch padrão (Gol G5/G6 em linhas) via `<Car pose variant/>`; movimento por `simulateLaneDrive` (velocidade + faixa por tempo).
- Velocidades do 01: cruzeiro **80 km/h**, passagem **92 km/h**, distância entre carros do comboio **15 m**, troca de faixa **1,6 s**.
  Helper `passer(startS, startRel, targetRel, tOut)` para quem ultrapassa e volta na frente.
- **Grupos separados ao longo da estrada** (não se misturam na tela): comboio principal (A, B, C, D) em `A0=160`;
  grupo do erro 1 em `A0+550`; grupo do erro 2 em `A0+950`.
- **Checar colisões sempre** depois de mexer em qualquer manobra:
  `npx esbuild scripts/checar-carros.ts --bundle --platform=node --outfile=out/check.cjs --log-level=error && node out/check.cjs`
  → tem que dar **"OK: nenhum carro encosta em outro"** (quase-acidente pode, encostar não). Ajuste `scripts/checar-carros.ts` para importar o roteiro novo.

## 6. Linguagem visual da série
| Elemento | Como é | Onde |
|---|---|---|
| Ordem da fila | `<CarTag label="1">` caixinha branca numerada sobre o carro | comboio no passo 1 e na troca da fila |
| Quem grava | `<CarTag rec>` "● REC" piscando | carro que grava |
| Área filmada | `<ViewCone>` branco translúcido saindo da **janela do motorista**, mirando **para trás à esquerda** (125°, abertura 50°, 22 m) — pega a frente de quem vem e a passagem | passo "quem grava" |
| Pisca-alerta | `<HazardLights>` âmbar `COLORS.hazard` nos 4 cantos, **pisca ~2 s e apaga** (aviso rápido) | quando quem grava avisa |
| Certo | faixa **verde** no chão (opacidade 0,4), ✓ etiquetas | faixa da direita (passo 1), faixa da esquerda (passagem) |
| Errado | carro **vermelho translúcido**, rastro vermelho fino (largura 0,2), ✕ etiqueta, número da fila com borda vermelha | personagem "emocionado" |
| Carimbo | `<Stamp>` stencil, tamanho **74**, **no topo** (`y={LAYOUT.titleY + 30}`) para não cobrir os carros; exceção: o "Só em pista dupla" neutro tamanho 60 na posição padrão | frases de impacto |
| Passos | `<StepBadge n label>` do início do passo até 3 quadros antes do próximo | 1 COMBOIO, 2 QUEM GRAVA… |
| Títulos | gancho: `"<FRASE> *TEM REGRA*"` kicker "IMPERIAL 040"; abertura: `"<TEMA> EM *<LUGAR>*"` kicker "REGRAS IMPERIAL 040 · VÍDEO NN" | 0–8 s |
| Fecho | carimbo verde "RESPEITA A FILA" (ou a regra-resumo do vídeo) no topo, em "Manda" | fim |
| Fundo | `<Background/>` com carimbo apagado "IMPERIAL 040 CREW" + `<GrainOverlay/>` + `<BrandFooter/>` | sempre |

**O erro deve mostrar a regra quebrada, não um acidente genérico.** Ex. do 01: a fila numerada 1-2-3 atrás de quem grava;
o **3** sai antes da vez, passa o **2** (que leva susto e volta pra faixa) e cola no **1** — a ordem se desfaz. Carimbo "NÃO FURA A FILA!", etiqueta "Furou a fila".

## 7. Câmeras (receitas do 01 — copiar)
Trocar a cada 3–5 s **na palavra** (`F('palavra')`), sempre com transição suave.
- **Aérea do grupo (teleobjetiva)**: `{type:'chase', followMany:[...], distance:120, height:82, lookAhead:-3, fov:27}`
  — a fila inteira cabe entre o selo do passo e a legenda. `lookAhead` negativo sobe os carros na tela (use -9/-10 se o último carro cair na legenda).
- **Atrás de um carro**: `{type:'chase', follow:'X', distance:15, height:6, lookAhead:3}` (carro no meio da tela, acima da legenda).
- **Atrás, mais perto** (quem grava): `{type:'chase', follow:'A', distance:10, height:2.8}`.
- **Lateral** (abertura): `{type:'side', follow:'B', side:-1, distance:20, height:1.6, fov:34}`.
- **De cima perto** (cone de filmagem / perder o traçado): `{type:'top', follow:'A', offset:[1.5,-1.5], height:30}` — a vista de cima gira junto com a estrada.
- A neblina acompanha a distância da câmera (já automático no `Scene3D`).

## 8. Conferência antes de entregar
1. 3 imagens (de cima, atrás, lateral) → mostrar e **esperar OK**.
2. Depois da narração: um quadro de cada cena (`npm run still -- <Comp> <quadros...>`), montar em mosaico com ffmpeg `hstack` e olhar:
   nada atrás da legenda/selo/carimbo, etiquetas visíveis, carros na pista, texto dentro da área segura (`--safe`, gera `-safe.png`).
3. `npm run typecheck`, checador de colisão OK, commit.
4. Abrir no Remotion Studio, pedir OK, renderizar, conferir com `ffprobe` (duração ≤ 60 s, 1080x1920, yuv420p, áudio aac) e mandar o MP4.
