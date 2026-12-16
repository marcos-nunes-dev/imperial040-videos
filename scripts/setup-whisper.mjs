// Instala o Whisper.cpp (binário Windows oficial) e baixa o modelo. Rode uma vez: npm run setup-whisper
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {downloadWhisperModel} from '@remotion/install-whisper-cpp';
import {WHISPER_DIR, WHISPER_VERSION, WHISPER_MODEL, WHISPER_ZIP_URL} from './whisper-config.mjs';

const exe = path.join(WHISPER_DIR, 'build', 'bin', 'whisper-cli.exe');
if (!fs.existsSync(exe)) {
  const binDir = path.dirname(exe);
  fs.mkdirSync(binDir, {recursive: true});
  const zip = path.join(WHISPER_DIR, 'whisper-bin-x64.zip');
  console.log('Baixando Whisper.cpp...');
  const res = await fetch(WHISPER_ZIP_URL);
  if (!res.ok) throw new Error(`Falha ao baixar Whisper: ${res.status}`);
  fs.writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
  const tmp = path.join(WHISPER_DIR, '_unzip');
  execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Force -Path '${zip}' -DestinationPath '${tmp}'`]);
  // Copia todos os .exe/.dll achados no zip para build/bin
  const walk = (d) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(tmp)) fs.copyFileSync(f, path.join(binDir, path.basename(f)));
  fs.rmSync(tmp, {recursive: true, force: true});
  fs.rmSync(zip, {force: true});
}
if (!fs.existsSync(exe)) throw new Error('whisper-cli.exe não encontrado após extrair: ' + exe);
await downloadWhisperModel({model: WHISPER_MODEL, folder: WHISPER_DIR});
console.log('Whisper pronto:', exe);
