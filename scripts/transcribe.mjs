// Transcreve a narração de um vídeo com Whisper (local), com o tempo de cada palavra.
// Uso: npm run transcrever -- <pasta-do-video>        ex.: npm run transcrever -- curva-sem-rodar
// Lê:  public/videos/<pasta>/narracao.mp3   (ou .wav/.m4a)
// Grava: src/videos/<pasta>/captions.raw.json   (saída bruta do Whisper)
//        src/videos/<pasta>/captions.json       (com as correções de src/videos/<pasta>/correcoes.json aplicadas)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import pkg from '@remotion/install-whisper-cpp';
import {WHISPER_DIR, WHISPER_VERSION, WHISPER_MODEL} from './whisper-config.mjs';
const {transcribe, toCaptions} = pkg;

const slug = process.argv[2];
const inputOverride = process.argv[3];
if (!slug) {
  console.error('Informe a pasta do vídeo. Ex.: npm run transcrever -- curva-sem-rodar');
  process.exit(1);
}
const pubDir = path.join('public', 'videos', slug);
const input =
  inputOverride ??
  ['narracao.mp3', 'narracao.wav', 'narracao.m4a'].map((f) => path.join(pubDir, f)).find((f) => fs.existsSync(f));
if (!input || !fs.existsSync(input)) {
  console.error('Narração não encontrada em', pubDir);
  process.exit(1);
}
const outDir = path.join('src', 'videos', slug);
fs.mkdirSync(outDir, {recursive: true});

const wav = path.join(os.tmpdir(), `imperial-${slug}-16k.wav`);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', input, '-ar', '16000', '-ac', '1', wav]);

console.log('Transcrevendo', input, '...');
const out = await transcribe({
  inputPath: wav,
  whisperPath: WHISPER_DIR,
  whisperCppVersion: WHISPER_VERSION,
  model: WHISPER_MODEL,
  modelFolder: WHISPER_DIR,
  language: 'pt',
  tokenLevelTimestamps: true,
  splitOnWord: true,
  printOutput: false,
});
const {captions} = toCaptions({whisperCppOutput: out});
const clean = captions.filter((c) => c.text.trim() !== '' && !/^\[.*\]$/.test(c.text.trim()));
fs.writeFileSync(path.join(outDir, 'captions.raw.json'), JSON.stringify(clean, null, 1));

// Correções: { "palavra errada": "palavra certa" } (compara sem espaços e sem diferenciar maiúsculas)
const corrFile = path.join(outDir, 'correcoes.json');
const corr = fs.existsSync(corrFile) ? JSON.parse(fs.readFileSync(corrFile, 'utf8')) : {};
const norm = (s) => s.trim().toLowerCase();
const corrMap = Object.fromEntries(Object.entries(corr).map(([k, v]) => [norm(k), v]));
const fixed = clean.map((c) => {
  const lead = c.text.match(/^\s*/)[0];
  const rep = corrMap[norm(c.text)];
  return rep ? {...c, text: lead + rep} : c;
});
fs.writeFileSync(path.join(outDir, 'captions.json'), JSON.stringify(fixed, null, 1));
console.log(`${fixed.length} palavras. Texto:\n` + fixed.map((c) => c.text).join(''));
