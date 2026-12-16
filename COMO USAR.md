# Como usar — vídeos Imperial 040

Você não precisa programar. O Claude faz o código; você só coloca os arquivos na pasta certa e aprova as etapas.

## Para cada vídeo novo
1. Crie uma pasta dentro de `public/videos/` com um nome curto, sem espaços. Ex.: `public/videos/curva-sem-rodar/`
2. Coloque nela (o que tiver):
   - `narracao.mp3` — sua narração
   - `carro.glb` — modelo 3D do carro (opcional; se for .fbx/.obj, o Claude converte com o Blender)
3. Peça ao Claude: "vamos fazer o vídeo da pasta curva-sem-rodar sobre [tema]".
4. O Claude mostra o roteiro → você aprova → ele mostra 3 imagens → você aprova → ele monta e abre a prévia → você aprova → ele gera `out/video.mp4`.

## Ver a prévia você mesmo (opcional)
Abra o PowerShell nesta pasta e rode:
```powershell
npm run studio
```
Vai abrir uma página no navegador com o vídeo. Para fechar, aperte `Ctrl+C` no PowerShell.

## Onde fica o vídeo pronto
Na pasta `out/`. O arquivo `out/video.mp4` é o que você posta.

## Já está instalado
- Remotion + Three.js (vídeo e 3D)
- Whisper (transcrição da narração, roda no seu PC, sem internet depois de instalado)
- Fontes: Barlow Condensed, Saira, Black Ops One
- Sua logo em `public/brand/logo.png`
- Blender (para preparar modelos de carro)
