// Fundo #0D0D0D + textura grunge sutil + carimbos automotivos quase invisíveis.
// Tudo estático (não pisca) e gerado em SVG.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {COLORS, VIDEO} from '../../brand/theme';
import {FONTS} from '../../brand/fonts';

const W = VIDEO.width;
const H = VIDEO.height;

const Grunge: React.FC<{id: string; opacity: number; freq: number; seed: number}> = ({id, opacity, freq, seed}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    <filter id={id} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={4} seed={seed} />
      <feColorMatrix type="saturate" values="0" />
      <feComponentTransfer>
        <feFuncA type="table" tableValues="0 0 0.6 1" />
      </feComponentTransfer>
    </filter>
    <rect width={W} height={H} filter={`url(#${id})`} opacity={opacity} />
  </svg>
);

/** Carimbo redondo genérico */
const RoundStamp: React.FC<{x: number; y: number; r: number; rot: number; top: string; bottom: string; center: string}> = ({
  x,
  y,
  r,
  rot,
  top,
  bottom,
  center,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`} fill="none" stroke="#fff" strokeWidth={4}>
    <circle r={r} />
    <circle r={r - 16} strokeWidth={2} />
    <circle r={r * 0.48} strokeWidth={2} />
    <defs>
      <path id={`arcT${x}${y}`} d={`M ${-r + 34} 0 A ${r - 34} ${r - 34} 0 0 1 ${r - 34} 0`} />
      <path id={`arcB${x}${y}`} d={`M ${-r + 34} 0 A ${r - 34} ${r - 34} 0 0 0 ${r - 34} 0`} />
    </defs>
    <text fill="#fff" stroke="none" fontFamily={FONTS.stamp} fontSize={r * 0.17} letterSpacing={4}>
      <textPath href={`#arcT${x}${y}`} startOffset="50%" textAnchor="middle">
        {top}
      </textPath>
    </text>
    <text fill="#fff" stroke="none" fontFamily={FONTS.stamp} fontSize={r * 0.15} letterSpacing={4} dy={r * 0.12}>
      <textPath href={`#arcB${x}${y}`} startOffset="50%" textAnchor="middle">
        {bottom}
      </textPath>
    </text>
    <text fill="#fff" stroke="none" fontFamily={FONTS.stamp} fontSize={r * 0.3} textAnchor="middle" dominantBaseline="middle">
      {center}
    </text>
  </g>
);

const Checker: React.FC<{x: number; y: number; size: number; rot: number}> = ({x, y, size, rot}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`} fill="#fff">
    {Array.from({length: 4 * 7}, (_, i) => {
      const cx = i % 7;
      const cy = Math.floor(i / 7);
      return (cx + cy) % 2 ? <rect key={i} x={cx * size} y={cy * size} width={size} height={size} /> : null;
    })}
  </g>
);

/** `stampText`: frase do carimbo apagado no fundo (troque conforme o tema do vídeo). */
export const Background: React.FC<{stamps?: boolean; stampText?: string}> = ({stamps = true, stampText = 'IMPERIAL 040 CREW'}) => (
  <AbsoluteFill style={{backgroundColor: COLORS.bg}}>
    <Grunge id="g1" opacity={0.035} freq={0.9} seed={3} />
    <Grunge id="g2" opacity={0.025} freq={0.012} seed={11} />
    {stamps ? (
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: 0.022}}>
        <RoundStamp x={170} y={1500} r={150} rot={-14} top="IMPERIAL 040" bottom="TRACK DAY" center="040" />
        <RoundStamp x={930} y={1640} r={110} rot={12} top="TÉCNICA" bottom="DE PISTA" center="★" />
        <Checker x={420} y={120} size={22} rot={-4} />
        <text x={300} y={1720} transform="rotate(-3 300 1720)" fill="#fff" fontFamily={FONTS.stamp} fontSize={64} letterSpacing={6}>
          {stampText}
        </text>
        <text x={640} y={300} transform="rotate(6 640 300)" fill="#fff" fontFamily={FONTS.title} fontWeight={800} fontStyle="italic" fontSize={120}>
          ≫
        </text>
      </svg>
    ) : null}
    {stamps ? (
      <Img
        src={staticFile('brand/logo.png')}
        style={{position: 'absolute', width: 520, left: 500, top: 1150, opacity: 0.018, transform: 'rotate(-8deg)'}}
      />
    ) : null}
  </AbsoluteFill>
);

/** Grão fino POR CIMA do 3D (deixa tudo com a mesma textura). */
export const GrainOverlay: React.FC<{opacity?: number}> = ({opacity = 0.03}) => (
  <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
    <Grunge id="grain" opacity={opacity} freq={1.1} seed={21} />
  </AbsoluteFill>
);
