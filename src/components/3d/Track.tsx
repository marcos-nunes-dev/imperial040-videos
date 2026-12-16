// Pista 3D em linhas: bordas cinza-claro, zebras, muretas, pilhas de pneus, placas e árvores low-poly.
// Tudo é posicionado automaticamente a partir da pista (curvas ganham zebra e pneus por fora).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {COLORS, EDGE_THRESHOLD, LINE} from '../../brand/theme';
import {ribbonGeometry, type Track} from '../../lib/track';
import {Outlined, Polyline} from './Outlined';

// Gerador pseudoaleatório com semente (o mesmo cenário em todo quadro e em todo render)
export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const place = (g: THREE.BufferGeometry, pos: THREE.Vector3, yaw: number) => {
  const c = g.clone();
  c.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1)));
  return c;
};

const yawOf = (t: THREE.Vector3) => Math.atan2(t.x, t.z);

/** Trechos de curva: onde |curvatura| passa do limite. Retorna [uIni, uFim, lado(+1 esq/-1 dir)] */
export const findCorners = (track: Track, minCurv = 0.018) => {
  const out: {u0: number; u1: number; dir: 1 | -1}[] = [];
  const n = 400;
  let start = -1;
  let dir: 1 | -1 = 1;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const k = track.curvatureAt(u);
    const on = Math.abs(k) > minCurv;
    if (on && start < 0) {
      start = u;
      dir = k > 0 ? 1 : -1;
    }
    if ((!on || i === n) && start >= 0) {
      out.push({u0: start, u1: u, dir});
      start = -1;
    }
  }
  return out;
};

export type TrackSceneProps = {
  track: Track;
  /** Liga/desliga peças do cenário. */
  zebras?: boolean;
  tires?: boolean;
  walls?: boolean;
  trees?: boolean;
  signs?: boolean;
  seed?: number;
};

export const TrackScene: React.FC<TrackSceneProps> = ({track, zebras = true, tires = true, walls = true, trees = true, signs = true, seed = 7}) => {
  const W = track.width;
  const parts = useMemo(() => {
    const corners = findCorners(track);
    const rand = rng(seed);

    // Bordas da pista: faixas cinza-claro pintadas no chão
    const edgeMat = new THREE.MeshBasicMaterial({color: COLORS.trackEdge, transparent: true, opacity: 0.85, depthWrite: false});
    edgeMat.fog = true;
    const edgeL = ribbonGeometry(track.curve, {width: 0.32, lateral: W / 2 - 0.25, y: 0.01, segments: 500});
    const edgeR = ribbonGeometry(track.curve, {width: 0.32, lateral: -W / 2 + 0.25, y: 0.01, segments: 500});

    // Zebras: blocos alternados dos dois lados de cada curva
    const zebraA: THREE.BufferGeometry[] = [];
    const zebraB: THREE.BufferGeometry[] = [];
    const block = new THREE.BoxGeometry(1.0, 0.07, 1.15);
    const zebraLaterals: {u0: number; u1: number; lat: number}[] = [];
    for (const c of corners) {
      const pad = 0.02;
      const u0 = Math.max(0, c.u0 - pad);
      const u1 = Math.min(1, c.u1 + pad);
      // por dentro e por fora
      for (const side of [1, -1]) {
        const lat = side * (W / 2 + 0.5);
        zebraLaterals.push({u0, u1, lat});
        const len = (u1 - u0) * track.length;
        const count = Math.floor(len / 1.15);
        for (let i = 0; i < count; i++) {
          const u = u0 + ((i + 0.5) * 1.15) / track.length;
          const p = track.pointAt(u, lat, 0.035);
          const g = place(block, p, yawOf(track.tangentAt(u)));
          (i % 2 ? zebraA : zebraB).push(g);
        }
      }
    }

    // Pilhas de pneus e muretas por fora das curvas
    const tireProfile = [
      new THREE.Vector2(0.2, -0.12),
      new THREE.Vector2(0.3, -0.12),
      new THREE.Vector2(0.34, -0.06),
      new THREE.Vector2(0.34, 0.06),
      new THREE.Vector2(0.3, 0.12),
      new THREE.Vector2(0.2, 0.12),
    ];
    const tire = new THREE.LatheGeometry(tireProfile, 14);
    const tireGs: THREE.BufferGeometry[] = [];
    const wallGs: THREE.BufferGeometry[] = [];
    const wallSeg = new THREE.BoxGeometry(0.35, 0.9, 3.0);
    for (const c of corners) {
      const outside = -c.dir; // lado de fora da curva
      const u0 = Math.max(0, c.u0 - 0.05);
      const u1 = Math.min(1, c.u1 + 0.05);
      const len = (u1 - u0) * track.length;
      if (tires) {
        const n = Math.floor(len / 0.72);
        for (let i = 0; i < n; i++) {
          const u = u0 + (i * 0.72) / track.length;
          for (let h = 0; h < 3; h++) {
            const p = track.pointAt(u, outside * (W / 2 + 4.2), 0.12 + h * 0.24);
            tireGs.push(place(tire, p, 0));
          }
        }
      }
      if (walls) {
        const n = Math.floor(len / 3.05);
        for (let i = 0; i < n; i++) {
          const u = u0 + ((i + 0.5) * 3.05) / track.length;
          const p = track.pointAt(u, outside * (W / 2 + 5.0), 0.45);
          wallGs.push(place(wallSeg, p, yawOf(track.tangentAt(u))));
        }
      }
    }
    // Retas: mureta contínua dos dois lados (mais afastada)
    if (walls) {
      for (let u = 0; u < 1; u += 3.05 / track.length) {
        if (corners.some((c) => u > c.u0 - 0.06 && u < c.u1 + 0.06)) continue;
        for (const side of [1, -1]) {
          const p = track.pointAt(u, side * (W / 2 + 6.5), 0.45);
          wallGs.push(place(wallSeg, p, yawOf(track.tangentAt(u))));
        }
      }
    }

    // Árvores low-poly ao longe
    const treeGs: THREE.BufferGeometry[] = [];
    if (trees) {
      const cone = new THREE.ConeGeometry(1.4, 3.6, 6);
      const cone2 = new THREE.ConeGeometry(1.05, 2.6, 6);
      const trunk = new THREE.CylinderGeometry(0.16, 0.2, 1.2, 5);
      for (let i = 0; i < 46; i++) {
        const u = rand();
        const side = rand() > 0.5 ? 1 : -1;
        const lat = side * (W / 2 + 13 + rand() * 22);
        const p = track.pointAt(u, lat, 0);
        // não colocar árvore em cima da pista em curvas fechadas
        let tooClose = false;
        for (let k = 0; k <= 40; k++) if (track.pointAt(k / 40).distanceTo(p) < W / 2 + 10) tooClose = true;
        if (tooClose) continue;
        const s = 0.8 + rand() * 0.6;
        const yaw = rand() * Math.PI;
        const t = trunk.clone().scale(s, s, s).translate(0, 0.6 * s, 0);
        const c1 = cone.clone().scale(s, s, s).translate(0, (1.2 + 1.8) * s, 0);
        const c2 = cone2.clone().scale(s, s, s).translate(0, (2.6 + 1.3) * s, 0);
        for (const g of [t, c1, c2]) treeGs.push(place(g, p, yaw));
      }
    }

    const merge = (arr: THREE.BufferGeometry[]) => (arr.length ? mergeGeometries(arr.map((g) => g.toNonIndexed()), false) : null);
    return {
      edgeMat,
      edgeL,
      edgeR,
      zebraA: merge(zebraA),
      zebraB: merge(zebraB),
      tires: merge(tireGs),
      walls: merge(wallGs),
      trees: merge(treeGs),
      corners,
      zebraLaterals,
    };
  }, [track, seed, tires, walls, trees, W]);

  // Placas: antes de cada curva, placas de distância (3 barras, 2 barras, 1 barra) + seta de curva
  const signGroups = useMemo(() => {
    if (!signs) return [];
    return parts.corners.flatMap((c, ci) => {
      const outside = -c.dir;
      return [3, 2, 1].map((bars, bi) => {
        const u = c.u0 - ((bars * 25) / track.length) * 0.9;
        if (u < 0.01) return null;
        const p = track.pointAt(u, outside * (W / 2 + 3.0));
        return {key: `${ci}-${bi}`, p, yaw: yawOf(track.tangentAt(u)) + Math.PI, bars};
      }).filter(Boolean) as {key: string; p: THREE.Vector3; yaw: number; bars: number}[];
    });
  }, [parts.corners, track, W, signs]);

  const line = {color: COLORS.lineDim, width: LINE.scenery};
  const lineBright = {color: COLORS.line, width: LINE.scenery};
  return (
    <group>
      <mesh geometry={parts.edgeL} material={parts.edgeMat} />
      <mesh geometry={parts.edgeR} material={parts.edgeMat} />
      {zebras && parts.zebraA ? <Outlined geometry={parts.zebraA} threshold={30} line={lineBright} fill={'#4A4A4A'} /> : null}
      {zebras && parts.zebraB ? <Outlined geometry={parts.zebraB} threshold={30} line={lineBright} fill={COLORS.bg} /> : null}
      {parts.tires ? <Outlined geometry={parts.tires} threshold={EDGE_THRESHOLD.tires} line={line} /> : null}
      {parts.walls ? <Outlined geometry={parts.walls} threshold={EDGE_THRESHOLD.scenery} line={line} /> : null}
      {parts.trees ? <Outlined geometry={parts.trees} threshold={EDGE_THRESHOLD.scenery} line={{color: COLORS.lineDim, width: LINE.sceneryFar}} /> : null}
      {signGroups.map((s) => (
        <DistanceSign key={s.key} position={s.p} yaw={s.yaw} bars={s.bars} />
      ))}
    </group>
  );
};

const signBoard = new THREE.BoxGeometry(1.1, 1.5, 0.06);
const signPost = new THREE.BoxGeometry(0.08, 1.2, 0.08);

/** Placa de distância (barras diagonais = 300/200/100 m antes da curva). */
export const DistanceSign: React.FC<{position: THREE.Vector3; yaw: number; bars: number}> = ({position, yaw, bars}) => {
  const line = {color: COLORS.line, width: LINE.scenery};
  const stripes = useMemo(
    () =>
      Array.from({length: bars}, (_, i) => {
        const y = 1.7 + (i - (bars - 1) / 2) * 0.38;
        return [new THREE.Vector3(-0.42, y - 0.14, 0.04), new THREE.Vector3(0.42, y + 0.14, 0.04)];
      }),
    [bars],
  );
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Outlined geometry={signPost} position={[0, 0.6, 0]} line={line} />
      <Outlined geometry={signBoard} position={[0, 1.95, 0]} line={line} />
      <group position={[0, 0.25, 0]}>
        {stripes.map((p, i) => (
          <Polyline key={i} points={p} line={line} />
        ))}
      </group>
    </group>
  );
};
