// Renderiza o vídeo final em MP4 (H.264, 1080x1920, 30 fps).
// Uso: npm run render -- <Composicao> [saida.mp4]     (padrão: out/video.mp4)
import {execFileSync} from 'node:child_process';
const [id, out = 'out/video.mp4'] = process.argv.slice(2);
if (!id) {
  console.error('Uso: npm run render -- <Composicao> [saida.mp4]');
  process.exit(1);
}
execFileSync('npx', ['remotion', 'render', 'src/index.ts', id, out, '--codec=h264', '--gl=angle', '--pixel-format=yuv420p', '--color-space=bt709'], {stdio: 'inherit', shell: true});
