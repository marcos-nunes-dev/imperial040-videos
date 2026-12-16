// Rodovia de PISTA DUPLA (duas faixas no mesmo sentido) em linhas:
// faixa tracejada no meio, linhas de borda, acostamento, guard-rails, placas e árvores low-poly.
// A linha central da "track" é a divisória entre as faixas.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {COLORS, EDGE_THRESHOLD, LINE} from '../../brand/theme';
import {ribbonGeometry, type Track} from '../../lib/track';
import {Outlined, Polyline} from './Outlined';
import {rng} from './Track';

/** Medidas da rodovia (m). Use RIGHT_LANE / LEFT_LANE como `lateral` dos carros. */
export const HIGHWAY = {
  laneWidth: 3.6,
  RIGHT_LANE: -1.8,
  LEFT_LANE: 1.8,
  shoulder: 2.5, // acostamento à direita
  median: 1.2, // faixa até o canteiro central à esquerda
};

const yawOf = (t: THREE.Vector3) => Math.atan2(t.x, t.z);

export const HighwayScene: React.FC<{track: Track; trees?: boolean; signs?: boolean; seed?: number}> = ({
  track,
  trees = true,
  signs = true,
  seed = 40,
}) => {
  const H = HIGHWAY;
  const edgeR = -H.laneWidth; // borda direita da pista
  const edgeL = H.laneWidth; // borda esquerda
  const railR = edgeR - H.shoulder - 0.6;
  const railL = edgeL + H.median;

  const parts = useMemo(() => {
    const paint = new THREE.MeshBasicMaterial({color: COLORS.trackEdge, transparent: true, opacity: 0.85, depthWrite: false});
    paint.fog = true;
    const paintDim = new THREE.MeshBasicMaterial({color: COLORS.lineDim, transparent: true, opacity: 0.6, depthWrite: false});
    paintDim.fog = true;

    // Linhas contínuas das bordas
    const edgeLineR = ribbonGeometry(track.curve, {width: 0.18, lateral: edgeR, y: 0.01, segments: 1200});
    const edgeLineL = ribbonGeometry(track.curve, {width: 0.18, lateral: edgeL, y: 0.01, segments: 1200});
    // Divisória tracejada (4 m pintado, 8 m vazio)
    const dashes: THREE.BufferGeometry[] = [];
    for (let s = 0; s < track.length - 4; s += 12) {
      dashes.push(ribbonGeometry(track.curve, {width: 0.16, lateral: 0, y: 0.012, segments: 2, uFrom: s / track.length, uTo: (s + 4) / track.length}));
    }
    const dash = mergeGeometries(dashes, false);
    // Borda externa do acostamento (mais apagada)
    const shoulderLine = ribbonGeometry(track.curve, {width: 0.1, lateral: edgeR - H.shoulder, y: 0.01, segments: 1200});

    // Guard-rails: postes + duas lâminas (linhas)
    const post = new THREE.BoxGeometry(0.12, 0.75, 0.12);
    const posts: THREE.BufferGeometry[] = [];
    const beamR: THREE.Vector3[][] = [[], []];
    const beamL: THREE.Vector3[][] = [[], []];
    const step = 4;
    for (let s = 0; s < track.length; s += step) {
      const u = s / track.length;
      for (const lat of [railR, railL]) {
        const p = track.pointAt(u, lat, 0.375);
        const g = post.clone();
        g.applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yawOf(track.tangentAt(u)), 0)), new THREE.Vector3(1, 1, 1)));
        posts.push(g);
      }
      beamR[0].push(track.pointAt(u, railR + 0.08, 0.68));
      beamR[1].push(track.pointAt(u, railR + 0.08, 0.5));
      beamL[0].push(track.pointAt(u, railL - 0.08, 0.68));
      beamL[1].push(track.pointAt(u, railL - 0.08, 0.5));
    }

    // Árvores dos dois lados
    const treeGs: THREE.BufferGeometry[] = [];
    if (trees) {
      const rand = rng(seed);
      const cone = new THREE.ConeGeometry(1.5, 3.8, 6);
      const cone2 = new THREE.ConeGeometry(1.1, 2.8, 6);
      const trunk = new THREE.CylinderGeometry(0.16, 0.2, 1.2, 5);
      const n = Math.floor(track.length / 9);
      for (let i = 0; i < n; i++) {
        const u = rand();
        const side = rand() > 0.5 ? 1 : -1;
        const lat = side > 0 ? railL + 6 + rand() * 30 : railR - 6 - rand() * 30;
        const p = track.pointAt(u, lat, 0);
        const sc = 0.8 + rand() * 0.7;
        const yaw = rand() * Math.PI;
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
        for (const [g, y] of [
          [trunk, 0.6],
          [cone, 1.2 + 1.9],
          [cone2, 2.7 + 1.4],
        ] as const) {
          const c = g.clone().scale(sc, sc, sc).translate(0, y * sc, 0);
          c.applyMatrix4(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
          treeGs.push(c.toNonIndexed());
        }
      }
    }
    return {
      paint,
      paintDim,
      edgeLineR,
      edgeLineL,
      dash,
      shoulderLine,
      posts: mergeGeometries(posts.map((g) => g.toNonIndexed()), false),
      beams: [...beamR, ...beamL],
      trees: treeGs.length ? mergeGeometries(treeGs, false) : null,
    };
  }, [track, trees, seed, edgeR, edgeL, railR, railL, H.shoulder]);

  // Placas a cada ~350 m na direita
  const signList = useMemo(() => {
    if (!signs) return [];
    const out: {p: THREE.Vector3; yaw: number; key: number}[] = [];
    for (let s = 150; s < track.length; s += 350) {
      const u = s / track.length;
      out.push({p: track.pointAt(u, railR - 1.2), yaw: yawOf(track.tangentAt(u)) + Math.PI, key: s});
    }
    return out;
  }, [track, signs, railR]);

  const rail = {color: COLORS.lineDim, width: LINE.scenery};
  return (
    <group>
      <mesh geometry={parts.edgeLineR} material={parts.paint} />
      <mesh geometry={parts.edgeLineL} material={parts.paint} />
      <mesh geometry={parts.dash} material={parts.paint} />
      <mesh geometry={parts.shoulderLine} material={parts.paintDim} />
      <Outlined geometry={parts.posts} threshold={EDGE_THRESHOLD.scenery} line={rail} />
      {parts.beams.map((b, i) => (
        <Polyline key={i} points={b} line={rail} />
      ))}
      {parts.trees ? <Outlined geometry={parts.trees} threshold={EDGE_THRESHOLD.scenery} line={{color: COLORS.lineDim, width: LINE.sceneryFar}} /> : null}
      {signList.map((s) => (
        <RoadSign key={s.key} position={s.p} yaw={s.yaw} />
      ))}
    </group>
  );
};

const boardGeo = new THREE.BoxGeometry(2.4, 1.3, 0.06);
const postGeo = new THREE.BoxGeometry(0.1, 2.4, 0.1);

/** Placa de rodovia genérica (moldura + duas "linhas de texto" + seta). */
export const RoadSign: React.FC<{position: THREE.Vector3; yaw: number}> = ({position, yaw}) => {
  const line = {color: COLORS.line, width: LINE.scenery};
  const marks = useMemo(
    () => [
      [new THREE.Vector3(-0.9, 3.0, 0.04), new THREE.Vector3(0.4, 3.0, 0.04)],
      [new THREE.Vector3(-0.9, 2.7, 0.04), new THREE.Vector3(0.1, 2.7, 0.04)],
      [new THREE.Vector3(0.65, 2.65, 0.04), new THREE.Vector3(0.65, 3.1, 0.04), new THREE.Vector3(0.5, 2.95, 0.04)],
      [new THREE.Vector3(0.65, 3.1, 0.04), new THREE.Vector3(0.8, 2.95, 0.04)],
    ],
    [],
  );
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Outlined geometry={postGeo} position={[-0.8, 1.2, 0]} line={line} />
      <Outlined geometry={postGeo} position={[0.8, 1.2, 0]} line={line} />
      <Outlined geometry={boardGeo} position={[0, 2.85, 0]} line={line} />
      {marks.map((m, i) => (
        <Polyline key={i} points={m} line={{...line, width: LINE.scenery * 0.8}} />
      ))}
    </group>
  );
};
