# Prompt para criar um vídeo da série "Regras Imperial 040"

Use este prompt para que **qualquer pessoa** gere um vídeo no mesmo padrão do vídeo 01 aprovado
(`exemplos/regras-01-estrada.mp4`). Ele funciona só **dentro desta pasta do projeto**, porque o visual
(carro em linhas, rodovia, etiquetas, câmeras, fontes, cores) está no código daqui, não no texto do prompt.

## Antes de usar (uma vez por computador)
1. Baixe o projeto do GitHub (`git clone https://github.com/marcos-nunes-dev/imperial040-videos.git`) ou copie a pasta `Imperial040-Videos` inteira.
2. Instale o **Node.js 22**, o **ffmpeg** (no PATH), o **Google Chrome** com a extensão **Claude in Chrome** e o **Claude Code** (app desktop, aba Code).
3. Abra a pasta no Claude Code e rode uma vez:
   ```powershell
   npm install
   ```
   ```powershell
   npm run setup-whisper
   ```
4. Entre no **ElevenLabs** (elevenlabs.io) no Chrome com a conta do clube (precisa ter créditos: ~1 crédito por caractere, ~900 por vídeo).
5. Para conferir se está tudo certo, gere de novo o vídeo 01. Tem que sair igual ao original, com 56,9 s:
   ```powershell
   npm run render -- Regras01Estrada out/teste-01.mp4
   ```

## Como usar
Copie o bloco abaixo, troque **só** o que está entre `<<< >>>` e cole no Claude Code aberto nesta pasta.

---

```text
Quero o próximo vídeo da série "Regras Imperial 040".

DADOS DO VÍDEO
- Número: <<<02>>>
- Tema (curto, para o título): <<<ex.: POSTO DE GASOLINA>>>
- Lugar onde acontece: <<<ex.: posto / estrada / estacionamento / evento>>>
- A regra, do jeito que o clube faz (passo a passo, com as minhas palavras):
<<<
escreva aqui como o clube faz, na ordem, igual você explicaria para um membro novo.
ex.: "Ao parar no posto, todo mundo para na mesma fileira... o primeiro a abastecer..."
>>>
- O ERRADO que o vídeo deve mostrar (o "emocionado"): <<<ex.: sair acelerando do posto e cortar a fila>>>

COMO FAZER — siga EXATAMENTE, sem inventar estilo novo
1. Leia CLAUDE.md e SERIE-REGRAS.md inteiros. O vídeo 01 (src/videos/regras-01-estrada/) é o modelo aprovado:
   copie essa pasta para src/videos/regras-<NN>-<tema>/ e mude só o conteúdo. Mesmos componentes, medidas,
   câmeras, cores, fontes, tamanhos, posições dos textos e ritmo de cortes.
2. Escreva o roteiro na estrutura fixa da série (gancho → "Regras Imperial zero quatro zero, vídeo <N>: <tema>"
   → "Primeiro… Segundo… Terceiro… (Quarto…)" → "Tá emocionado? Segura. …" mostrando a regra quebrada
   → "Manda pra aquele amigo emocionado …"). Português falado e informal ("pra", "tá"), frases curtas,
   no máximo ~150 palavras / 870 caracteres para caber em 60 s.
   Use SÓ o procedimento que eu descrevi; se faltar informação ou algo parecer perigoso, me PERGUNTE em vez de
   inventar. Não coloque ressalvas legais na fala (artigo de lei, "é infração"): se houver um ponto sensível,
   me avise no chat e transforme em orientação prática curta.
   Me mostre o roteiro + a lista de cenas (o que aparece na tela em cada frase, qual câmera, qual carimbo/etiqueta)
   e ESPERE meu OK.
3. Monte as cenas e faça as 3 imagens paradas (de cima, atrás, lateral), confira você mesmo os defeitos
   (texto cobrindo carro, carro atrás da legenda, fora da área segura), corrija, me mostre e ESPERE meu OK.
   Rode o checador de colisão até dar "OK: nenhum carro encosta em outro".
4. Gere a narração no ElevenLabs pelo meu Chrome (já logado), com os ajustes do SERIE-REGRAS.md:
   voz "Elvis – Resonating, Deep and Engaging", modelo Eleven v4, idioma Portuguese, Stability 50%,
   Similarity 75%, números por extenso. Baixe as 2 versões; use a mais curta que tenha até 58 s como narracao.mp3.
   Antes de gerar de novo (gasta créditos), me pergunte.
5. Transcreva com o Whisper (npm run transcrever), com correcoes.json {"para": "pra"}, amarre TODOS os tempos
   às palavras (cuidado com a ocorrência de palavras repetidas), confira um quadro de cada cena (inclusive com
   --safe), corrija e abra a prévia no Remotion Studio. ESPERE meu OK.
6. Renderize em out/regras-<NN>-<tema>.mp4, confira com ffprobe (até 60 s, 1080x1920, yuv420p, áudio aac)
   e me mande o arquivo.
Faça um commit no git depois de cada etapa. Explique tudo pra mim em linguagem simples: eu não programo.
```

---

## O que garante o resultado igual
| Parte | Onde fica fixado |
|---|---|
| Carro, rodovia, linhas, fundo, fontes, cores | código em `src/` (não depende do prompt) |
| Medidas, câmeras, posições, roteiro-padrão, voz | `SERIE-REGRAS.md` |
| Regras gerais de estilo e de trabalho | `CLAUDE.md` |
| Exemplo completo aprovado | `src/videos/regras-01-estrada/` + `exemplos/regras-01-estrada.mp4` |

O que **muda de um vídeo para outro**, e por isso nunca sai 100% idêntico:
- **A voz do ElevenLabs** nunca sai igual duas vezes. Cada geração muda um pouco o ritmo, então os tempos dos cortes mudam junto.
- **O cenário e as manobras** dependem da regra de cada vídeo.

Para reproduzir **exatamente** o vídeo 01, não gere nada novo: o áudio e os tempos já estão salvos no projeto.
Basta rodar `npm run render -- Regras01Estrada out/video.mp4`.
