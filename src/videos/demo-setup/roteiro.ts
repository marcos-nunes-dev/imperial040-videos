// ROTEIRO + CENAS — vídeo de demonstração do setup (não é um vídeo para postar).
// Cada vídeo novo tem um arquivo destes: texto da narração, pista, traçados,
// velocidades, câmeras e os tempos de cada elemento na tela.
import {estimateCaptions, sec} from '../../lib/captions';
import {buildLine, buildTrack, offsetCurve} from '../../lib/track';
import type {DriveDef} from '../../lib/drive';
import type {Shot} from '../../lib/camera';

export const META = {
  id: 'DemoSetup',
  durationSec: 12,
};

// Narração ainda não existe → tempos ESTIMADOS (provisório).
export const NARRACAO =
  'Isso é só um teste do setup. O carro verde faz o traçado certo. O vermelho freia tarde e roda.';
export const CAPTIONS = estimateCaptions(NARRACAO, 400);

// Pista: reta longa + curva de 90° para a esquerda.
export const TRACK = buildTrack({
  width: 11,
  points: [
    [0, -90],
    [0, -40],
    [0, -5],
    [3, 14],
    [12, 27],
    [26, 34],
    [46, 36],
    [90, 36],
  ],
});

// Traçado certo: fora → dentro (tangência) → fora
export const LINE_RIGHT = buildLine(TRACK, [
  {u: 0, lateral: -3.4},
  {u: 0.42, lateral: -3.6},
  {u: 0.6, lateral: 3.6},
  {u: 0.8, lateral: -3.6},
  {u: 1, lateral: -3.6},
]);

// Traçado errado: entra por dentro, freia no meio da curva e escapa para fora
const LINE_WRONG_BASE = buildLine(TRACK, [
  {u: 0, lateral: 2.6},
  {u: 0.45, lateral: 2.6},
  {u: 0.55, lateral: 1.0},
  {u: 0.62, lateral: -5.5},
  {u: 0.7, lateral: -9},
  {u: 1, lateral: -9},
]);
export const LINE_WRONG = offsetCurve(LINE_WRONG_BASE, () => 0);

export const DRIVE_RIGHT: DriveDef = {
  line: LINE_RIGHT,
  startS: 0,
  speed: [
    {t: 0, kmh: 95},
    {t: 1.4, kmh: 95},
    {t: 3.2, kmh: 58}, // FREIA em linha reta
    {t: 5.6, kmh: 58},
    {t: 8.5, kmh: 95}, // acelera na saída
  ],
};

export const DRIVE_WRONG: DriveDef = {
  line: LINE_WRONG,
  startS: 0,
  speed: [
    {t: 0, kmh: 95},
    {t: 3.4, kmh: 95}, // não freia antes
    {t: 5.4, kmh: 50}, // freia dentro da curva
    {t: 7.5, kmh: 0},
  ],
  extraYaw: [
    {t: 0, deg: 0},
    {t: 4.4, deg: 0},
    {t: 6.8, deg: 150}, // RODOU
  ],
};

export const SHOTS: Shot[] = [
  {from: 0, type: 'top', follow: 'right', height: 40, blend: 1},
  {from: sec(3), type: 'chase', follow: 'right'},
  {from: sec(6), type: 'side', follow: 'right', side: 1},
  {from: sec(9), type: 'top', center: [14, 22], height: 62, blend: 24},
];

export const CUES = {
  title: {at: sec(0.2), until: sec(2.9)},
  step: {at: sec(3.2), until: sec(5.9)},
  calloutRight: {at: sec(3.6), until: sec(5.9)},
  stamp: {at: sec(6.6), until: sec(8.9)},
  panel: {at: sec(9.2)},
  ring: {at: sec(9.3)},
};
