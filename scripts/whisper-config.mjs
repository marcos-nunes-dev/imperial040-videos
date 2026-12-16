import path from 'node:path';
export const WHISPER_DIR = path.join(process.cwd(), 'whisper.cpp');
// Para o Remotion, qualquer versão >= 1.7.4 procura build/bin/whisper-cli.exe
export const WHISPER_VERSION = '1.7.4';
export const WHISPER_MODEL = 'large-v3-turbo';
export const WHISPER_ZIP_URL =
  'https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip';
