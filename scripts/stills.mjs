// Renderiza imagens paradas (PNG) de uma composição para conferência.
// Uso: npm run still -- <Composicao> <quadro1> <quadro2> ...   [--safe]  (--safe desenha a área segura)
// Ex.: npm run still -- DemoSetup 45 120 220 300
import path from 'node:path';
import fs from 'node:fs';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';

const args = process.argv.slice(2);
const safe = args.includes('--safe');
const [id, ...frames] = args.filter((a) => a !== '--safe');
if (!id || frames.length === 0) {
  console.error('Uso: npm run still -- <Composicao> <quadro> [quadro...] [--safe]');
  process.exit(1);
}
const outDir = path.join('out', 'stills');
fs.mkdirSync(outDir, {recursive: true});
console.log('Preparando...');
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const inputProps = safe ? {showSafeArea: true} : {};
const composition = await selectComposition({serveUrl, id, inputProps, chromiumOptions: {gl: 'angle'}});
for (const f of frames) {
  const output = path.join(outDir, `${id}-${String(f).padStart(4, '0')}${safe ? '-safe' : ''}.png`);
  await renderStill({composition, serveUrl, frame: Number(f), output, inputProps, chromiumOptions: {gl: 'angle'}});
  console.log('ok', output);
}
