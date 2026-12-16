// Legendas e sincronia com a narração.
import type {Caption} from '@remotion/captions';
import {VIDEO} from '../brand/theme';

export type {Caption};

export const sec = (s: number) => Math.round(s * VIDEO.fps);
export const msToFrame = (ms: number) => Math.round((ms / 1000) * VIDEO.fps);

/**
 * Narração ainda não gravada? Gera tempos ESTIMADOS a partir do texto
 * (≈ 2,7 palavras/s, pausas em pontuação). Substitua pelo Whisper depois.
 */
export const estimateCaptions = (text: string, startMs = 300, wordsPerSec = 2.7): Caption[] => {
  const words = text.trim().split(/\s+/);
  const base = 1000 / wordsPerSec;
  let t = startMs;
  return words.map((w, i) => {
    const len = base * (0.55 + Math.min(w.length, 12) * 0.075);
    const c: Caption = {
      text: (i === 0 ? '' : ' ') + w,
      startMs: Math.round(t),
      endMs: Math.round(t + len),
      timestampMs: null,
      confidence: null,
    };
    t += len + (/[.!?]$/.test(w) ? 380 : /[,:;]$/.test(w) ? 170 : 0);
    return c;
  });
};

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');

/**
 * Quadro em que uma palavra é falada. Use para sincronizar cortes, selos e etiquetas.
 * Ex.: wordFrame(captions, 'frenagem') ou wordFrame(captions, 'curva', 2) (2ª ocorrência)
 * Aceita uma frase curta também: wordFrame(captions, 'linha reta')
 */
export const wordFrame = (captions: Caption[], word: string, occurrence = 1, edge: 'start' | 'end' = 'start') => {
  const parts = word.split(/\s+/).map(normalize);
  let seen = 0;
  for (let i = 0; i <= captions.length - parts.length; i++) {
    if (parts.every((p, k) => normalize(captions[i + k].text) === p)) {
      seen++;
      if (seen === occurrence) {
        const c = edge === 'start' ? captions[i] : captions[i + parts.length - 1];
        return msToFrame(edge === 'start' ? c.startMs : c.endMs);
      }
    }
  }
  throw new Error(`Palavra "${word}" (ocorrência ${occurrence}) não encontrada na legenda.`);
};

export type CaptionPage = {startMs: number; endMs: number; lines: Caption[][]};

/**
 * Agrupa as palavras em "páginas" de até 2 linhas. Quebra em pontuação forte
 * ou quando a linha passa de `maxChars` caracteres.
 */
export const paginateCaptions = (captions: Caption[], maxChars = 24, maxLines = 2): CaptionPage[] => {
  const pages: CaptionPage[] = [];
  let lines: Caption[][] = [[]];
  const lineLen = (l: Caption[]) => l.map((c) => c.text.trim()).join(' ').length;
  const flush = () => {
    const flat = lines.flat();
    if (flat.length) pages.push({startMs: flat[0].startMs, endMs: flat[flat.length - 1].endMs, lines: lines.filter((l) => l.length)});
    lines = [[]];
  };
  captions.forEach((c, i) => {
    const cur = lines[lines.length - 1];
    const w = c.text.trim();
    if (cur.length && lineLen(cur) + 1 + w.length > maxChars) {
      if (lines.length >= maxLines) flush();
      else lines.push([]);
    }
    lines[lines.length - 1].push(c);
    const next = captions[i + 1];
    const gap = next ? next.startMs - c.endMs : 0;
    if (/[.!?]$/.test(w) || gap > 650) flush();
  });
  flush();
  // cada página fica na tela até a próxima começar (sem piscar)
  for (let i = 0; i < pages.length - 1; i++) {
    const gap = pages[i + 1].startMs - pages[i].endMs;
    pages[i].endMs = gap < 900 ? pages[i + 1].startMs : pages[i].endMs + 400;
  }
  if (pages.length) pages[pages.length - 1].endMs += 600;
  return pages;
};
