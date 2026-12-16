// Marcações explicativas no 3D: traçado em faixa, círculos no chão e setas de força.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {COLORS} from '../../brand/theme';
import {ribbonGeometry} from '../../lib/track';

export type Meaning = 'right' | 'wrong';
const colorOf = (m: Meaning) => (m === 'right' ? COLORS.right : COLORS.wrong);

/**
 * Traçado em faixa colorida no chão. `progress` (0..1) desenha a faixa aos poucos.
 * Verde = traçado certo, vermelho = traçado errado.
 */
export const RacingLine: React.FC<{
  line: THREE.Curve<THREE.Vector3>;
  meaning?: Meaning;
  progress?: number;
  /** Começa a desenhar a partir deste ponto (0..1) — útil para mostrar só o trecho à frente. */
  from?: number;
  width?: number;
  opacity?: number;
}> = ({line, meaning = 'right', progress = 1, from = 0, width = 0.55, opacity = 1}) => {
  const SEG = 400;
  const geom = useMemo(() => ribbonGeometry(line, {width, y: meaning === 'right' ? 0.03 : 0.025, segments: SEG}), [line, width, meaning]);
  const mat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({color: colorOf(meaning), transparent: true, depthWrite: false, side: THREE.DoubleSide});
    m.fog = true;
    return m;
  }, [meaning]);
  mat.opacity = opacity;
  const a = Math.floor(THREE.MathUtils.clamp(from, 0, 1) * SEG) * 6;
  const b = Math.floor(THREE.MathUtils.clamp(progress, 0, 1) * SEG) * 6;
  geom.setDrawRange(a, Math.max(0, b - a));
  return <mesh geometry={geom} material={mat} renderOrder={meaning === 'right' ? 3 : 2} />;
};

/** Círculo no chão (ponto de tangência, ponto de frenagem...). `t` 0..1 anima a entrada. */
export const GroundRing: React.FC<{
  position: THREE.Vector3 | [number, number, number];
  meaning?: Meaning;
  radius?: number;
  t?: number;
  thickness?: number;
}> = ({position, meaning = 'right', radius = 2.2, t = 1, thickness = 0.32}) => {
  const geom = useMemo(() => new THREE.RingGeometry(radius - thickness, radius, 64), [radius, thickness]);
  const mat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({color: colorOf(meaning), transparent: true, depthWrite: false, side: THREE.DoubleSide});
    m.fog = true;
    return m;
  }, [meaning]);
  const e = 1 - Math.pow(1 - THREE.MathUtils.clamp(t, 0, 1), 3);
  mat.opacity = e;
  const p = Array.isArray(position) ? position : [position.x, position.y, position.z];
  return (
    <mesh geometry={geom} material={mat} position={[p[0], 0.04, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={0.6 + 0.4 * e} renderOrder={4} />
  );
};

/**
 * Seta de força 3D (ex.: peso indo para frente, força lateral).
 * `from` → `to` em coordenadas do mundo. `t` 0..1 faz a seta "crescer".
 */
export const ForceArrow: React.FC<{
  from: THREE.Vector3;
  to: THREE.Vector3;
  meaning?: Meaning;
  t?: number;
  thickness?: number;
}> = ({from, to, meaning = 'right', t = 1, thickness = 0.09}) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({color: colorOf(meaning), transparent: true, depthTest: false}), [meaning]);
  const e = THREE.MathUtils.clamp(t, 0, 1);
  mat.opacity = Math.min(1, e * 2);
  const dir = to.clone().sub(from);
  const full = dir.length();
  const len = Math.max(0.001, full * e);
  const head = Math.min(0.55, full * 0.3);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return (
    <group position={from} quaternion={quat} renderOrder={10}>
      <mesh material={mat} position={[0, Math.max(0, len - head) / 2, 0]} renderOrder={10}>
        <cylinderGeometry args={[thickness, thickness, Math.max(0.001, len - head), 10]} />
      </mesh>
      <mesh material={mat} position={[0, Math.max(0, len - head) + head / 2, 0]} renderOrder={10}>
        <coneGeometry args={[thickness * 3, head, 14]} />
      </mesh>
    </group>
  );
};

/**
 * Cone de visão da câmera/celular no chão (ex.: carro gravando a faixa da esquerda).
 * `origin` e `dirYaw` em coordenadas do mundo; `t` 0..1 abre o cone.
 */
export const ViewCone: React.FC<{
  origin: THREE.Vector3;
  dirYaw: number;
  spreadDeg?: number;
  length?: number;
  t?: number;
}> = ({origin, dirYaw, spreadDeg = 34, length = 16, t = 1}) => {
  const e = THREE.MathUtils.clamp(t, 0, 1);
  const half = THREE.MathUtils.degToRad(spreadDeg / 2);
  const geo = useMemo(() => {
    const segs = 16;
    const pos: number[] = [0, 0, 0];
    for (let i = 0; i <= segs; i++) {
      const a = -half + (2 * half * i) / segs;
      pos.push(Math.sin(a), 0, Math.cos(a));
    }
    const idx: number[] = [];
    for (let i = 1; i <= segs; i++) idx.push(0, i, i + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return g;
  }, [half]);
  const mat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({color: COLORS.line, transparent: true, depthWrite: false, side: THREE.DoubleSide});
    m.fog = true;
    return m;
  }, []);
  mat.opacity = 0.22 * e;
  const L = Math.max(0.01, length * (1 - Math.pow(1 - e, 3)));
  return (
    <group position={[origin.x, 0.05, origin.z]} rotation={[0, dirYaw, 0]}>
      <mesh geometry={geo} material={mat} scale={[L, 1, L]} renderOrder={5} />
    </group>
  );
};

/**
 * Pisca-alerta: as 4 lanternas piscam em âmbar (~1,4 piscada/s).
 * Recebe a pose do carro e o quadro atual; `on=false` desliga.
 */
const HAZARD_SPOTS: [number, number, number][] = [
  [0.66, 0.72, 1.86],
  [-0.66, 0.72, 1.86],
  [0.64, 0.86, -1.9],
  [-0.64, 0.86, -1.9],
];
export const HazardLights: React.FC<{
  position: THREE.Vector3;
  yaw: number;
  frame: number;
  fps: number;
  on?: boolean;
}> = ({position, yaw, frame, fps, on = true}) => {
  const core = useMemo(() => new THREE.MeshBasicMaterial({color: COLORS.hazard, transparent: true, depthWrite: false}), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({color: COLORS.hazard, transparent: true, opacity: 0.28, depthWrite: false}), []);
  const dot = useMemo(() => new THREE.SphereGeometry(0.11, 12, 8), []);
  const halo = useMemo(() => new THREE.SphereGeometry(0.34, 16, 10), []);
  if (!on) return null;
  const phase = ((frame / fps) * 1.4) % 1;
  if (phase > 0.55) return null; // apagado
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {HAZARD_SPOTS.map((p, i) => (
        <group key={i} position={p}>
          <mesh geometry={dot} material={core} renderOrder={20} />
          <mesh geometry={halo} material={glow} renderOrder={19} />
        </group>
      ))}
    </group>
  );
};
