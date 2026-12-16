// ROTEIRO + CENAS — Regras Imperial 040 · Vídeo 01 · Gravação em estrada (Stories)
// Tudo que acontece na tela está amarrado às palavras da narração (T('palavra')).
// Áudio: public/videos/regras-01-estrada/narracao.mp3
import type {Caption} from '@remotion/captions';
import {wordFrame} from '../../lib/captions';
import captionsJson from './captions.json';
import {buildTrack} from '../../lib/track';
import type {LaneDriveDef, SpeedKey, LaneKey} from '../../lib/drive';
import type {Shot} from '../../lib/camera';
import {HIGHWAY} from '../../components/3d/Highway';
import {VIDEO} from '../../brand/theme';

export const META = {id: 'Regras01Estrada', slug: 'regras-01-estrada'};

export const NARRACAO =
  'Gravar o comboio fica top, mas um vacilo e o rolê acaba em acidente. ' +
  'Regras Imperial 040, vídeo 1: gravação em estrada. ' +
  'Primeiro: comboio na faixa da direita, um atrás do outro. Só em pista dupla e dentro do limite. ' +
  'Segundo: o primeiro carro grava, com o carona filmando ou o celular no suporte, mirando a faixa da esquerda. Pronto? Pisca o alerta e desliga. ' +
  'Terceiro: os outros passam pela esquerda, um de cada vez, na ordem da fila. ' +
  'Tá emocionado? Segura. Espera sua vez e não corta quem tá indo pra gravação: todo mundo está de olho no vídeo, e um descontrole vira acidente. ' +
  'E quem dirige o carro que grava: olho na pista, é fácil perder o traçado. ' +
  'Quarto: passou? Volta pra direita na frente, sem frear do nada. Quem gravou vai pro fim da fila e o novo primeiro assume. ' +
  'Manda pra aquele amigo emocionado do comboio.';

// Narração real (ElevenLabs, voz Elvis) → tempos por palavra do Whisper (npm run transcrever -- regras-01-estrada).
// O texto acima (NARRACAO) é o que foi enviado para gerar o áudio.
export const CAPTIONS = captionsJson as Caption[];

/** Segundo em que a palavra é falada. */
export const T = (word: string, occurrence = 1) => wordFrame(CAPTIONS, word, occurrence) / VIDEO.fps;
/** Quadro em que a palavra é falada. */
export const F = (word: string, occurrence = 1) => wordFrame(CAPTIONS, word, occurrence);

export const DURATION_FRAMES = Math.ceil(((CAPTIONS[CAPTIONS.length - 1].endMs + 1400) / 1000) * VIDEO.fps);

// ───────── Estrada: pista dupla longa com curvas suaves ─────────
export const ROAD = buildTrack({
  width: HIGHWAY.laneWidth * 2,
  points: [
    [0, -50],
    [0, 400],
    [40, 800],
    [140, 1150],
    [200, 1500],
    [180, 1900],
    [100, 2250],
    [60, 2750],
  ],
});

const R = HIGHWAY.RIGHT_LANE;
const L = HIGHWAY.LEFT_LANE;
const CRUISE = 80; // km/h
const PASS = 92; // km/h — ultrapassagem lenta, boa para filmar
const ACC = 1.5; // s para ganhar/perder velocidade
const LC = 1.6; // s para trocar de faixa

/**
 * Carro do comboio que passa pela esquerda: sai para a esquerda em `tOut`,
 * ganha velocidade, e volta para a direita quando já abriu `targetRel` metros à frente do carro que grava.
 */
const passer = (startS: number, startRel: number, targetRel: number, tOut: number): LaneDriveDef => {
  const dv = (PASS - CRUISE) / 3.6;
  const tAcc = tOut + 0.3;
  const gainRamp = (ACC * dv) / 2;
  const hold = (targetRel - startRel - 2 * gainRamp) / dv; // tempo na velocidade de ultrapassagem
  const tRet = tAcc + ACC + hold - 0.3;
  const speed: SpeedKey[] = [
    {t: 0, kmh: CRUISE},
    {t: tAcc, kmh: CRUISE},
    {t: tAcc + ACC, kmh: PASS},
    {t: tRet + 0.3, kmh: PASS},
    {t: tRet + 0.3 + ACC, kmh: CRUISE},
  ];
  const lane: LaneKey[] = [
    {t: 0, lateral: R},
    {t: tOut, lateral: R},
    {t: tOut + LC, lateral: L},
    {t: tRet, lateral: L},
    {t: tRet + LC, lateral: R},
  ];
  return {track: ROAD, startS, speed, lane};
};

// ───────── Comboio principal: A grava, B C D passam ─────────
const A0 = 160;
const GAP = 15;
const tPass = T('passam') - 0.6;

export const MAIN = ['A', 'B', 'C', 'D'] as const;
export const WRONG_GROUP = ['W1', 'W2', 'W3', 'RED'];

// ───────── Grupo do ERRADO 1 ("emocionado" furando a fila) — 550 m à frente ─────────
const W0 = A0 + 550;
const tEmo = T('emocionado');
const RED_V = 112;
const RED_HOLD = 4.3;
const RED_RET = 8.6;
// ───────── Grupo do ERRADO 2 (quem grava perde o traçado) — 950 m à frente ─────────
const F0 = A0 + 950;
const tOlho = T('olho', 2);

export const CARS: Record<string, LaneDriveDef> = {
  A: {track: ROAD, startS: A0, speed: [{t: 0, kmh: CRUISE}], lane: [{t: 0, lateral: R}]},
  B: passer(A0 - GAP, -GAP, 3 * GAP, tPass),
  C: passer(A0 - 2 * GAP, -2 * GAP, 2 * GAP, tPass + 1.2),
  D: passer(A0 - 3 * GAP, -3 * GAP, GAP, tPass + 2.4),

  // Errado 1: W1 grava; a fila atrás (W2, W3, RED) deveria passar nessa ordem.
  // RED (o "emocionado") sai antes da vez, fura o W3 — que já ia sair e leva um susto —
  // e cola no W2 para chegar primeiro na gravação: a ordem da fila se desfaz.
  W1: {track: ROAD, startS: W0, speed: [{t: 0, kmh: CRUISE}], lane: [{t: 0, lateral: R}]},
  W2: passer(W0 - GAP, -GAP, 3 * GAP, tEmo - 2.2),
  W3: {
    track: ROAD,
    startS: W0 - 2 * GAP,
    speed: [
      {t: 0, kmh: CRUISE},
      {t: tEmo + 0.9, kmh: CRUISE},
      {t: tEmo + 1.7, kmh: 75}, // susto: freia
      {t: tEmo + 4.5, kmh: 75},
      {t: tEmo + 6.0, kmh: PASS},
      {t: tEmo + 9.2, kmh: PASS},
      {t: tEmo + 10.7, kmh: CRUISE},
    ],
    lane: [
      {t: 0, lateral: R},
      {t: tEmo + 0.5, lateral: R},
      {t: tEmo + 1.1, lateral: -0.7}, // ia sair pra esquerda (era a vez dele)...
      {t: tEmo + 1.9, lateral: R}, // ...e volta assustado
      {t: tEmo + 5.0, lateral: R},
      {t: tEmo + 6.6, lateral: L}, // só depois consegue passar
    ],
  },
  RED: {
    track: ROAD,
    startS: W0 - 3 * GAP,
    speed: [
      {t: 0, kmh: CRUISE},
      {t: tEmo - 0.4, kmh: CRUISE},
      {t: tEmo + 1.0, kmh: RED_V}, // acelera fora da vez
      {t: tEmo + RED_HOLD, kmh: RED_V},
      {t: tEmo + RED_HOLD + 0.9, kmh: 93}, // cola na traseira do W2
      {t: tEmo + RED_RET + 0.6, kmh: 93},
      {t: tEmo + RED_RET + 1.8, kmh: CRUISE},
    ],
    lane: [
      {t: 0, lateral: R},
      {t: tEmo - 0.1, lateral: R},
      {t: tEmo + 0.9, lateral: L}, // sai da fila antes da vez
      {t: tEmo + RED_RET, lateral: L},
      {t: tEmo + RED_RET + 1.2, lateral: R},
    ],
  },

  // Errado 2: F1 grava e olha o celular; vai saindo da faixa na direção de F2
  F1: {
    track: ROAD,
    startS: F0,
    speed: [{t: 0, kmh: CRUISE}],
    lane: [
      {t: 0, lateral: R},
      {t: tOlho - 0.6, lateral: R},
      {t: tOlho + 0.8, lateral: -0.45}, // invade a divisória
      {t: tOlho + 1.6, lateral: -0.45},
      {t: tOlho + 2.6, lateral: R},
    ],
  },
  F2: {
    track: ROAD,
    startS: F0 - 9,
    speed: [
      {t: 0, kmh: CRUISE},
      {t: tOlho - 3, kmh: CRUISE},
      {t: tOlho - 1.5, kmh: 86},
    ],
    lane: [
      {t: 0, lateral: L},
      {t: tOlho + 0.3, lateral: L},
      {t: tOlho + 0.9, lateral: 2.7}, // desvia para o canteiro
      {t: tOlho + 2.2, lateral: 2.7},
      {t: tOlho + 3.0, lateral: L},
    ],
  },
};

/** Variante de cada carro ao longo do tempo (vermelho = errado). */
export const variantAt = (id: string, t: number): 'right' | 'wrong' => {
  if (id === 'RED') return 'wrong';
  if (id === 'F1' && t >= tOlho - 0.6 && t < T('Quarto')) return 'wrong';
  return 'right';
};

// ───────── Câmeras (troca a cada 3–5 s, no ritmo da fala) ─────────
const f = (s: number) => Math.round(s * VIDEO.fps);
export const SHOTS: Shot[] = [
  {from: 0, type: 'chase', followMany: [...MAIN], distance: 120, height: 82, lookAhead: -3, fov: 27, blend: 1},
  {from: F('mas'), type: 'chase', follow: 'D', distance: 15, height: 5.5, lookAhead: 3},
  {from: F('Regras'), type: 'side', follow: 'B', side: -1, distance: 20, height: 1.6, fov: 34},
  {from: F('Primeiro'), type: 'chase', followMany: [...MAIN], distance: 120, height: 82, lookAhead: -3, fov: 27},
  {from: F('Segundo'), type: 'chase', follow: 'A', distance: 10, height: 2.8},
  {from: F('mirando'), type: 'top', follow: 'A', offset: [1.5, -1.5], height: 30},
  {from: F('Terceiro'), type: 'chase', followMany: [...MAIN], distance: 120, height: 82, lookAhead: -3, fov: 27},
  {from: F('um', 3), type: 'chase', follow: 'D', distance: 16, height: 6, lookAhead: 3},
  {from: F('Tá'), type: 'chase', followMany: WRONG_GROUP, distance: 120, height: 82, lookAhead: -10, fov: 27, blend: 1},
  {from: F('Espera'), type: 'chase', follow: 'RED', distance: 14, height: 6, lookAhead: 3},
  {from: F('todo'), type: 'chase', followMany: WRONG_GROUP, distance: 120, height: 82, lookAhead: -9, fov: 29},
  {from: F('dirige') - f(0.4), type: 'chase', follow: 'F1', distance: 11, height: 3.4, blend: 1},
  {from: F('olho', 2), type: 'top', follow: 'F1', offset: [1, 2], height: 24},
  {from: F('Quarto'), type: 'chase', followMany: [...MAIN], distance: 120, height: 82, lookAhead: -3, fov: 27, blend: 1},
  {from: F('Quem', 3), type: 'chase', follow: 'A', distance: 15, height: 6, lookAhead: 3},
  {from: F('Manda'), type: 'chase', follow: 'A', distance: 15, height: 6, lookAhead: 3, drift: -2.5},
];

/** Pisca-alerta ligado? (quem grava liga para avisar que a fila pode passar) */
export const hazardOn = (id: string, t: number): boolean => {
  // Alerta é só um AVISO rápido: pisca uns 2 s e desliga.
  const quick = (t0: number) => t >= t0 && t < t0 + 2.2;
  if (id === 'A') return quick(T('alerta'));
  if (id === 'B') return quick(T('assume'));
  if (id === 'W1') return quick(T('Tá') - 2.4);
  return false;
};
/** Ordem de passagem no grupo do erro (o vermelho era o 3º). */
export const WRONG_ORDER: Record<string, string> = {W2: '1', W3: '2', RED: '3'};
