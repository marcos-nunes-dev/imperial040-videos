// Etiquetas ligadas ao carro, legenda, marca no rodapé e painel volante/acelerador.
import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, LAYOUT, SAFE, VIDEO} from '../../brand/theme';
import {FONTS} from '../../brand/fonts';
import {paginateCaptions, type Caption} from '../../lib/captions';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ───────────── Etiqueta ✓ / ✕ ─────────────
/**
 * Etiqueta com ✓ verde ou ✕ vermelho, ligada por uma linha fina a um ponto (x,y) da tela.
 * O ponto normalmente vem de `projectToScreen` (segue o carro a cada quadro).
 * `dx`,`dy` = onde fica a etiqueta em relação ao ponto.
 */
export const Callout: React.FC<{
  anchor: {x: number; y: number; visible?: boolean};
  text: string;
  meaning: 'right' | 'wrong' | 'info';
  at: number;
  until?: number;
  dx?: number;
  dy?: number;
  /** Ícone no lugar de ✓ / ✕ / → (ex.: '((•))' para rádio). */
  icon?: string;
}> = ({anchor, text, meaning, at, until, dx = 120, dy = -140, icon: iconOverride}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < at || anchor.visible === false) return null;
  const s = spring({frame: frame - at, fps, config: {damping: 15, stiffness: 160}});
  const out = until === undefined ? 1 : interpolate(frame, [until - 8, until], [1, 0], clamp);
  const color = meaning === 'right' ? COLORS.right : meaning === 'wrong' ? COLORS.wrong : COLORS.text;
  const icon = iconOverride ?? (meaning === 'right' ? '✓' : meaning === 'wrong' ? '✕' : '→');
  // mantém a etiqueta dentro da área segura
  const lx = Math.min(Math.max(anchor.x + dx, SAFE.left + 10), VIDEO.width - SAFE.right - 360);
  const ly = Math.min(Math.max(anchor.y + dy, SAFE.top + 10), VIDEO.height - SAFE.bottom - 60);
  const ex = anchor.x + (lx - anchor.x) * s;
  const ey = anchor.y + (ly - anchor.y) * s;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: out}}>
      <svg width={VIDEO.width} height={VIDEO.height} style={{position: 'absolute', inset: 0}}>
        <line x1={anchor.x} y1={anchor.y} x2={ex} y2={ey + 24} stroke={color} strokeWidth={2.5} />
        <circle cx={anchor.x} cy={anchor.y} r={7 * s} fill={color} />
        <circle cx={anchor.x} cy={anchor.y} r={15 * s} fill="none" stroke={color} strokeWidth={2} opacity={0.6} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: ex,
          top: ey,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          opacity: s,
          transform: `scale(${0.8 + 0.2 * s})`,
          transformOrigin: 'left center',
        }}
      >
        <div
          style={{
            height: 48,
            background: color,
            color: COLORS.bg,
            fontFamily: FONTS.caption,
            fontWeight: 700,
            fontSize: icon.length > 1 ? 20 : 36,
            lineHeight: '48px',
            textAlign: 'center',
            minWidth: 48,
            padding: icon.length > 1 ? '0 6px' : 0,
          }}
        >
          {icon}
        </div>
        <div
          style={{
            fontFamily: FONTS.title,
            fontStyle: 'italic',
            fontWeight: 800,
            fontSize: 44,
            color: COLORS.text,
            textTransform: 'uppercase',
            textShadow: '0 3px 12px rgba(0,0,0,0.9)',
            background: 'rgba(13,13,13,0.6)',
            padding: '2px 12px 0',
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};

// ───────────── Legenda ─────────────
/**
 * Legenda em até 2 linhas, Saira, caixa preta translúcida.
 * Cada palavra passa de branco para verde quando é falada.
 */
export const Subtitles: React.FC<{captions: Caption[]; y?: number; maxChars?: number}> = ({
  captions,
  y = LAYOUT.captionCenterY,
  maxChars = 24,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const pages = React.useMemo(() => paginateCaptions(captions, maxChars), [captions, maxChars]);
  const page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page) return null;
  const pIn = interpolate(ms, [page.startMs, page.startMs + 120], [0, 1], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE.left,
        right: SAFE.right,
        top: y,
        transform: 'translateY(-50%)',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          background: COLORS.captionBox,
          borderRadius: 14,
          padding: '14px 26px 16px',
          textAlign: 'center',
          opacity: pIn,
          transform: `translateY(${(1 - pIn) * 8}px)`,
        }}
      >
        {page.lines.map((line, li) => (
          <div key={li} style={{whiteSpace: 'nowrap'}}>
            {line.map((w, wi) => {
              const spoken = interpolate(ms, [w.startMs, w.startMs + 90], [0, 1], clamp);
              return (
                <span
                  key={wi}
                  style={{
                    fontFamily: FONTS.caption,
                    fontWeight: 600,
                    fontSize: 52,
                    lineHeight: 1.25,
                    color: spoken > 0.5 ? COLORS.right : COLORS.text,
                    marginRight: wi < line.length - 1 ? '0.28em' : 0,
                  }}
                >
                  {w.text.trim()}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

// ───────────── Marca no rodapé ─────────────
/** Logo pequena e fixa no rodapé. Sem logo? passe `text` e a marca vira texto. */
export const BrandFooter: React.FC<{text?: string; useLogo?: boolean}> = ({text = 'IMPERIAL 040', useLogo = true}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      top: LAYOUT.brandY,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      opacity: 0.92,
    }}
  >
    {useLogo ? (
      <Img src={staticFile('brand/logo.png')} style={{height: 92}} />
    ) : (
      <div style={{fontFamily: FONTS.title, fontStyle: 'italic', fontWeight: 900, fontSize: 46, color: COLORS.text, letterSpacing: 2}}>
        {text}
      </div>
    )}
  </div>
);

// ───────────── Painel volante + acelerador ─────────────
/**
 * Painel com volante (gira conforme `steerDeg`) e barra de acelerador (0..100).
 * Opcional: barra de freio.
 */
export const DrivePanel: React.FC<{
  at: number;
  until?: number;
  steerDeg: number;
  steerLabel?: string;
  throttle: number;
  brake?: number;
  y?: number;
}> = ({at, until, steerDeg, steerLabel = 'VOLANTE', throttle, brake, y = LAYOUT.titleY + 140}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < at) return null;
  const s = spring({frame: frame - at, fps, config: {damping: 16}});
  const out = until === undefined ? 1 : interpolate(frame, [until - 8, until], [1, 0], clamp);
  const W = 640;
  const H = brake === undefined ? 200 : 250;
  const corner = (x: number, yy: number, sx: number, sy: number) => (
    <path d={`M ${x} ${yy + sy * 34} V ${yy} H ${x + sx * 34}`} stroke={COLORS.right} strokeWidth={4} fill="none" />
  );
  const bar = (label: string, v: number, color: string, top: number) => (
    <div style={{position: 'absolute', left: 300, top, width: 300}}>
      <div style={{fontFamily: FONTS.title, fontStyle: 'italic', fontWeight: 800, fontSize: 34, color: COLORS.text}}>{label}</div>
      <div style={{height: 28, border: `3px solid ${color}`, marginTop: 4, padding: 3}}>
        <div style={{height: '100%', width: `${Math.max(0, Math.min(100, v))}%`, background: color}} />
      </div>
      <div style={{fontFamily: FONTS.caption, fontWeight: 600, fontSize: 28, color}}>{Math.round(v)}%</div>
    </div>
  );
  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        left: (VIDEO.width - SAFE.right + SAFE.left - W) / 2,
        width: W,
        height: H,
        opacity: s * out,
        transform: `scale(${0.9 + 0.1 * s})`,
        background: 'rgba(13,13,13,0.82)',
      }}
    >
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {corner(4, 4, 1, 1)}
        {corner(W - 4, 4, -1, 1)}
        {corner(4, H - 4, 1, -1)}
        {corner(W - 4, H - 4, -1, -1)}
        <g transform={`translate(100 ${H / 2}) rotate(${-steerDeg})`} stroke={COLORS.text} strokeWidth={8} fill="none">
          <circle r={62} />
          <circle r={12} fill={COLORS.right} stroke="none" />
          <line x1={-58} y1={4} x2={-12} y2={2} />
          <line x1={58} y1={4} x2={12} y2={2} />
          <line x1={0} y1={12} x2={0} y2={58} />
          <line x1={0} y1={-62} x2={0} y2={-50} stroke={COLORS.right} strokeWidth={10} />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 186,
          top: H / 2 - 40,
          fontFamily: FONTS.title,
          fontStyle: 'italic',
          fontWeight: 800,
          fontSize: 32,
          lineHeight: 1,
          color: COLORS.text,
          width: 110,
        }}
      >
        {steerLabel}
      </div>
      {bar('ACELERADOR', throttle, COLORS.right, 22)}
      {brake !== undefined ? bar('FREIO', brake, COLORS.wrong, 128) : null}
    </div>
  );
};

// ───────────── Guia de área segura (só para conferência) ─────────────
export const SafeAreaGuide: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: SAFE.top, background: 'rgba(255,0,255,0.18)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: SAFE.bottom, background: 'rgba(255,0,255,0.18)'}} />
    <div style={{position: 'absolute', top: 0, bottom: 0, right: 0, width: SAFE.right, background: 'rgba(255,0,255,0.12)'}} />
    <div style={{position: 'absolute', top: 0, bottom: 0, left: 0, width: SAFE.left, background: 'rgba(255,0,255,0.12)'}} />
  </div>
);

// ───────────── Etiqueta sobre o carro (número da fila + REC) ─────────────
/**
 * Plaquinha flutuando sobre um carro: número da posição na fila e, se `rec`,
 * o selo "● REC" piscando (gravando). O `anchor` vem de projectToScreen.
 */
export const CarTag: React.FC<{
  anchor: {x: number; y: number; visible?: boolean};
  label?: string;
  rec?: boolean;
  at: number;
  until?: number;
  highlight?: 'right' | 'wrong';
}> = ({anchor, label, rec = false, at, until, highlight}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < at || anchor.visible === false) return null;
  if (until !== undefined && frame >= until) return null;
  const s = spring({frame: frame - at, fps, config: {damping: 14, stiffness: 200}});
  const border = highlight === 'right' ? COLORS.right : highlight === 'wrong' ? COLORS.wrong : COLORS.text;
  const blink = Math.floor(frame / 15) % 2 === 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: anchor.x,
        top: anchor.y,
        transform: `translate(-50%, -100%) scale(${0.6 + 0.4 * s})`,
        transformOrigin: 'center bottom',
        opacity: s,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <div style={{display: 'flex', gap: 6, alignItems: 'stretch'}}>
        {label ? (
          <div
            style={{
              minWidth: 46,
              height: 46,
              border: `3px solid ${border}`,
              background: 'rgba(13,13,13,0.85)',
              color: border,
              fontFamily: FONTS.title,
              fontStyle: 'italic',
              fontWeight: 900,
              fontSize: 38,
              lineHeight: '44px',
              textAlign: 'center',
              padding: '0 6px',
            }}
          >
            {label}
          </div>
        ) : null}
        {rec ? (
          <div
            style={{
              height: 46,
              background: COLORS.text,
              color: COLORS.bg,
              fontFamily: FONTS.title,
              fontStyle: 'italic',
              fontWeight: 900,
              fontSize: 32,
              lineHeight: '48px',
              padding: '0 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span style={{display: 'inline-block', width: 14, height: 14, borderRadius: 7, background: COLORS.bg, opacity: blink ? 1 : 0.25}} />
            REC
          </div>
        ) : null}
      </div>
      <div style={{width: 2, height: 26, background: border, opacity: 0.8}} />
    </div>
  );
};
