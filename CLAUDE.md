# Imperial 040 — vídeos de instrução automotiva

Vídeos verticais (Reels/TikTok) em **português do Brasil**, feitos com **Remotion + Three.js (@remotion/three)**.
O dono do projeto **não programa**: Claude escreve todo o código e explica em linguagem simples o que ele precisa fazer.
Marca: **Imperial 040** (clube de carros). Logo em `public/brand/logo.png` (original em `public/brand/logo-original.pdf`).

## Série "Regras Imperial 040" — LEIA ANTES DE FAZER UM VÍDEO DA SÉRIE
O vídeo 01 (`src/videos/regras-01-estrada/`) é o **modelo aprovado**. Todo vídeo novo da série copia essa pasta e segue
**exatamente** o padrão em **[SERIE-REGRAS.md](SERIE-REGRAS.md)** (roteiro, voz do ElevenLabs, câmeras, componentes, conferência).

## Formato
- 1080x1920, 30 fps, MP4 H.264 `yuv420p` / bt709 (já configurado em `remotion.config.ts` e `scripts/render.mjs`).
- ~60 s por vídeo (Stories: **no máximo 60 s**).
- Textos importantes **sempre dentro de `SAFE`** (`src/brand/theme.ts`): nada no topo (260 px), no rodapé (440 px) nem na coluna direita (170 px) onde ficam os botões do Instagram/TikTok. Confira com `npm run still -- <Composicao> <quadro> --safe`.

## Regras de estilo (não quebrar)
- **Desenho técnico 3D em linhas, sem fotorrealismo.** Nada de luz, sombra, textura ou material realista.
- **Fundo** `#0D0D0D` + grunge sutil + carimbos automotivos quase invisíveis (`<Background/>` + `<GrainOverlay/>`).
- **Carro padrão**: hatch estilo **Gol G5/G6** modelado em código (`src/components/3d/cars/hatchG5.ts`), medidas reais, **sem logotipo**. O desenho do carro = **silhueta** (`silhouette` no `<Outlined/>`, contorno de largura constante) + **linhas de estilo exatas** traçadas na superfície (vinco lateral, cintura, colunas, portas, faróis...). Não depender de vincos por ângulo em superfícies curvas (gera tracinhos soltos). Conferir qualquer carro novo na composição **`Vitrine`** (gira 360°): `npm run still -- Vitrine 0 38 90 150`.
- **Carro e cenário só com arestas brancas finas**: sempre via `<Outlined/>` (EdgesGeometry com ângulo limite + faces na cor do fundo para esconder linhas de trás). Ajuste o ângulo em `EDGE_THRESHOLD` para não poluir. Linhas via `LineSegments2` (suaves, sem serrilhado). Nunca use `THREE.LineBasicMaterial` (linha de 1 px treme).
- **Cores com significado** (nunca usar para decoração):
  - Verde-limão `#B5E01A` = **certo**.
  - Vermelho `#FF5038` = **errado**.
  - Âmbar `COLORS.hazard` = **só** o pisca-alerta piscando (`<HazardLights>`), nunca decoração.
- Carro certo = linhas brancas + traçado em faixa **verde** no chão. Carro errado = **vermelho translúcido** (`variant="wrong"`) + traçado **vermelho**.
- Pista: bordas cinza-claro, zebras, pilhas de pneus, muretas, placas e árvores low-poly — tudo em linhas (`<TrackScene/>`).
- Todas as cores, tamanhos e margens vêm de `src/brand/theme.ts`. Não escreva cores soltas nos componentes.

## Textos na tela (componentes prontos)
| O quê | Componente | Regra |
|---|---|---|
| Título | `<Title>` (`2d/Texts.tsx`) | Barlow Condensed 800 itálico, MAIÚSCULAS, branco, palavra por palavra com desfoque de movimento. `*palavra*` = verde, `~palavra~` = vermelho |
| Passo | `<StepBadge n={1} label="FREIO">` | Selo inclinado, número em bloco verde + nome |
| Frase de impacto | `<Stamp text="RODOU!" meaning="wrong">` | Carimbo stencil (Black Ops One) com moldura, levemente torto |
| Etiqueta | `<Callout anchor=... meaning="right"/"wrong">` | ✓ verde / ✕ vermelho, linha fina até o ponto do carro; o `anchor` vem de `projectToScreen(cam, carLocalToWorld(pose, [x,y,z]))` a cada quadro |
| Explicação física | `<ForceArrow>`, `<GroundRing>` (3D), `<DrivePanel>` (2D) | Setas de força, círculos no chão, painel com volante + acelerador (e freio) |
| Legenda | `<Subtitles captions=...>` | Até 2 linhas, Saira, caixa preta translúcida, palavra fica verde quando é falada |
| Marca | `<BrandFooter/>` | Logo pequena e fixa no rodapé |

## Câmera (`src/lib/camera.ts`)
- Planos: `top` (de cima), `chase` (atrás), `side` (lateral), `low` (baixa perto da zebra), `fixed`.
- Trocar de plano **a cada 3–5 s, no ritmo da fala** (use `wordFrame()` para cortar na palavra). Transição sempre suave (`blend`).
- A câmera **nunca entra no carro** (`keepOutOfCars`) e o `near` corta muretas/pneus colados na lente. Nada pode cobrir a legenda.
- O carro segue o traçado, gira as rodas, esterça e **mergulha ao frear / rola na curva** — tudo calculado de `speed` em `src/lib/drive.ts`. Para "rodar", use `extraYaw`.

## Estrutura do projeto
```
public/brand/            logo
public/videos/<pasta>/   narracao.mp3, carro.glb (arquivos de cada vídeo)
src/brand/               theme.ts (cores, tamanhos, áreas seguras), fonts.ts
src/lib/                 track.ts (pista/traçados), drive.ts (movimento do carro), camera.ts, captions.ts
src/components/3d/       Outlined, Car, Track, Markers, Scene3D, cars/hatchG5.ts (Gol G5/G6)
src/components/2d/       Background, Texts (Title/StepBadge/Stamp), Overlays (Callout/Subtitles/BrandFooter/DrivePanel/SafeAreaGuide)
src/videos/<pasta>/      roteiro.ts (texto, pista, traçados, velocidades, câmeras, tempos) + Video.tsx (montagem) + captions.json
src/videos/demo-setup/   exemplo de referência com TODAS as peças (copie para começar um vídeo novo)
src/videos/vitrine/      carro girando 360° para conferir modelos
src/Root.tsx             registra cada vídeo como <Composition>
scripts/                 stills, render, transcrever (Whisper), setup-whisper, preparar-carro.py (Blender), logo-from-pdf.py
```
- **Roteiro e cenas sempre em `roteiro.ts` separado**; `Video.tsx` só monta as peças.
- Nunca colocar lógica de estilo dentro de um vídeo — se precisar de algo novo, crie/ajuste um componente reutilizável.

## Fluxo de trabalho de cada vídeo
1. Conferir arquivos em `public/videos/<pasta>/` e mostrar **roteiro + lista de cenas**. Esperar OK.
   - Faltou `carro.glb` → usar o hatch padrão estilo Gol G5/G6 (`model={{type:'hatch'}}`, já é o padrão do `<Car>`). Avisar.
   - Faltou `narracao.mp3` → gerar no **ElevenLabs** (Chrome do dono, conta logada; voz e ajustes em `SERIE-REGRAS.md`) depois do roteiro aprovado. Até lá, `estimateCaptions()` (tempos estimados).
   - Faltou logo → `<BrandFooter useLogo={false} />` (marca em texto). Avisar.
2. Fazer **3 imagens paradas** (de cima, atrás, lateral) com `npm run still`, analisar as imagens, corrigir defeitos e mostrar. Esperar OK.
3. Montar o vídeo completo e abrir a prévia no Remotion Studio (`npm run studio`).
4. Conferir **um quadro de cada cena**: texto cortado, sobreposição, linhas tremendo, carro fora da pista, legenda fora de tempo, texto fora da área segura (`--safe`).
5. Depois do OK: `npm run render -- <Composicao> out/video.mp4`.

## Sincronia com a narração
- `npm run transcrever -- <pasta>` → Whisper local (whisper.cpp, modelo large-v3-turbo, pt) gera `src/videos/<pasta>/captions.json` com o tempo de cada palavra.
- Corrigir erros de transcrição em `src/videos/<pasta>/correcoes.json` (`{"errado": "certo"}`) e rodar de novo, ou editar o `captions.json` direto.
- Cortes, selos e etiquetas usam `wordFrame(captions, 'palavra')` — nunca tempos chutados quando há narração.
- Efeitos sonoros: só com licença livre (CC0 / licença explícita). Guardar a fonte/licença em `public/videos/<pasta>/sfx/LICENCAS.txt`.

## Conteúdo técnico
- As informações de pilotagem precisam estar **corretas**. Em dúvida, **perguntar ao dono em vez de inventar**.
- Não usar marcas/modelos de carro de terceiros como identidade do vídeo; o carro é genérico ou o modelo que o dono fornecer.

## Modelos de carro (Blender)
Blender 5.3 instalado em `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`.
`scripts/preparar-carro.py` converte .fbx/.obj/.blend/.gltf para `carro.glb` limpo (sem materiais, simplificado, escala real, apoiado no chão, rodas nomeadas `wheel_*` para girar). Se o carro aparecer de ré, use `rotateY: 180` no `CarModel`.

## Comandos
- `npm run studio` — prévia interativa (Remotion Studio)
- `npm run still -- <Composicao> <quadros...> [--safe]` — imagens paradas em `out/stills/`
- `npm run render -- <Composicao> [saida.mp4]` — vídeo final
- `npm run transcrever -- <pasta>` — legenda com tempos por palavra
- `npm run typecheck` — confere o código
- `npx esbuild scripts/checar-carros.ts --bundle --platform=node --outfile=out/check.cjs --log-level=error && node out/check.cjs` — confere se algum carro encosta em outro
