// Títulos, selos de passo e carimbos.
import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {COLORS, LAYOUT, SAFE, VIDEO} from '../../brand/theme';
import {FONTS} from '../../brand/fonts';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Saída suave comum: some nos últimos `out` quadros antes de `until`. */
const exitOpacity = (frame: number, until: number | undefined, out = 8) =>
  until === undefined ? 1 : interpolate(frame, [until - out, until], [1, 0], clamp);

// ───────────── Título ─────────────
/**
 * Título em Barlow Condensed extra-bold itálico, MAIÚSCULAS, branco.
 * Entra palavra por palavra com desfoque de movimento.
 * Palavras entre *asteriscos* ficam verdes; entre ~til~ ficam vermelhas.
 */
export const Title: React.FC<{
  text: string;
  /** Quadro em que começa a entrar. */
  at: number;
  /** Quadro em que termina de sair (opcional). */
  until?: number;
  /** Linha de cima pequena (ex.: "TÉCNICA DE PISTA · TRACK DAY") */
  kicker?: string;
  size?: number;
  y?: number;
  stagger?: number;
}> = ({text, at, until, kicker, size = 112, y = LAYOUT.titleY, stagger = 4}) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/);
  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        left: SAFE.left,
        right: SAFE.right,
        textAlign: 'center',
        opacity: exitOpacity(frame, until),
      }}
    >
      {kicker ? (
        <div
          style={{
            fontFamily: FONTS.title,
            fontStyle: 'italic',
            fontWeight: 700,
            fontSize: 30,
            letterSpacing: 8,
            color: COLORS.text,
            opacity: interpolate(frame, [at, at + 10], [0, 0.75], clamp),
            marginBottom: 10,
          }}
        >
          {kicker.toUpperCase()}
        </div>
      ) : null}
      <div style={{lineHeight: 0.92}}>
        {words.map((raw, i) => {
          const start = at + i * stagger;
          const p = interpolate(frame, [start, start + 9], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
          const green = /^\*.*\*$/.test(raw);
          const red = /^~.*~$/.test(raw);
          const w = raw.replace(/^[*~]|[*~]$/g, '');
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                margin: '0 0.12em',
                fontFamily: FONTS.title,
                fontStyle: 'italic',
                fontWeight: 800,
                fontSize: size,
                textTransform: 'uppercase',
                color: green ? COLORS.right : red ? COLORS.wrong : COLORS.text,
                opacity: p,
                // desfoque de movimento: borrado + esticado na direção da entrada
                filter: `blur(${(1 - p) * 14}px)`,
                transform: `translateX(${(1 - p) * -90}px) skewX(${(1 - p) * -18}deg) scaleX(${1 + (1 - p) * 0.35})`,
                textShadow: '0 6px 24px rgba(0,0,0,0.7)',
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ───────────── Selo de passo ─────────────
/** Selo inclinado: número em bloco verde + nome ao lado. Ex.: <StepBadge n={1} label="FREIO" /> */
export const StepBadge: React.FC<{n: number; label: string; at: number; until?: number; y?: number}> = ({
  n,
  label,
  at,
  until,
  y = LAYOUT.titleY,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - at, fps, config: {damping: 13, stiffness: 180}});
  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        left: 0,
        width: VIDEO.width - SAFE.right + SAFE.left,
        display: 'flex',
        justifyContent: 'center',
        opacity: Math.min(1, s * 1.5) * exitOpacity(frame, until),
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          transform: `rotate(-4deg) scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 30}px)`,
          border: `4px solid ${COLORS.right}`,
          padding: 6,
          background: 'rgba(13,13,13,0.85)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
        }}
      >
        <div
          style={{
            background: COLORS.right,
            color: COLORS.bg,
            fontFamily: FONTS.title,
            fontStyle: 'italic',
            fontWeight: 900,
            fontSize: 84,
            lineHeight: 1,
            padding: '2px 22px 0',
          }}
        >
          {n}
        </div>
        <div
          style={{
            color: COLORS.right,
            fontFamily: FONTS.title,
            fontStyle: 'italic',
            fontWeight: 800,
            fontSize: 76,
            lineHeight: 1,
            padding: '6px 26px 0 22px',
            letterSpacing: 1,
            textTransform: 'uppercase',
          }}
        >
          {label}
        </div>
      </div>
    </div>
  );
};

// ───────────── Carimbo ─────────────
/** Frase de impacto em carimbo stencil com moldura, levemente torto. Ex.: <Stamp text="RODOU!" meaning="wrong" /> */
export const Stamp: React.FC<{
  text: string;
  at: number;
  until?: number;
  meaning?: 'right' | 'wrong' | 'neutral';
  rotate?: number;
  y?: number;
  size?: number;
}> = ({text, at, until, meaning = 'right', rotate = -3, y = LAYOUT.stampY, size = 92}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - at, fps, config: {damping: 9, stiffness: 260, mass: 0.6}});
  const color = meaning === 'right' ? COLORS.right : meaning === 'wrong' ? COLORS.wrong : COLORS.text;
  const id = `stamp-noise-${at}`;
  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        left: SAFE.left,
        right: SAFE.right,
        display: 'flex',
        justifyContent: 'center',
        opacity: (frame < at ? 0 : Math.min(1, s * 2)) * exitOpacity(frame, until),
      }}
    >
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves={2} seed={at % 97} />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.2 1.55" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </svg>
      <div
        style={{
          transform: `rotate(${rotate}deg) scale(${1.7 - 0.7 * s})`,
          border: `7px solid ${color}`,
          outline: `2px solid ${color}`,
          outlineOffset: 6,
          padding: '10px 30px 4px',
          color,
          fontFamily: FONTS.stamp,
          fontSize: size,
          lineHeight: 1.05,
          letterSpacing: 3,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          filter: `url(#${id})`,
          background: 'rgba(13,13,13,0.55)',
        }}
      >
        {text}
      </div>
    </div>
  );
};
