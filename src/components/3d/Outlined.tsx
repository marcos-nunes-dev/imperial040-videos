// Base do estilo "desenho técnico": faces com a cor do fundo (escondem as linhas de trás)
// + arestas como linhas grossas e suaves (Line2), só onde o ângulo passa do limite.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {COLORS, VIDEO} from '../../brand/theme';

export type LineStyle = {
  color?: string;
  width?: number; // px
  opacity?: number;
  dashed?: boolean;
};

const materialCache = new Map<string, LineMaterial>();

/** Material de linha compartilhado (mesma cor/largura = mesmo material). */
export const lineMaterial = ({color = COLORS.line, width = 2, opacity = 1, dashed = false}: LineStyle) => {
  const key = `${color}|${width}|${opacity}|${dashed}`;
  let m = materialCache.get(key);
  if (!m) {
    m = new LineMaterial({
      color: new THREE.Color(color).getHex(),
      linewidth: width,
      transparent: opacity < 1,
      opacity,
      dashed,
      dashSize: 0.5,
      gapSize: 0.35,
      worldUnits: false,
      alphaToCoverage: false,
    });
    m.fog = true;
    m.resolution.set(VIDEO.width, VIDEO.height);
    materialCache.set(key, m);
  }
  return m;
};

const fillCache = new Map<string, THREE.MeshBasicMaterial>();
export const fillMaterial = (color: string = COLORS.bg, opacity = 1) => {
  const key = `${color}|${opacity}`;
  let m = fillCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      side: THREE.DoubleSide,
      // empurra as faces "para trás" para as arestas sempre ganharem na profundidade
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    m.fog = false;
    fillCache.set(key, m);
  }
  return m;
};

/** Converte uma geometria em segmentos de aresta (com cache por geometria+ângulo). */
const edgeCache = new WeakMap<THREE.BufferGeometry, Map<number, LineSegmentsGeometry>>();
export const edgesOf = (geometry: THREE.BufferGeometry, thresholdDeg: number) => {
  let m = edgeCache.get(geometry);
  if (!m) {
    m = new Map();
    edgeCache.set(geometry, m);
  }
  let g = m.get(thresholdDeg);
  if (!g) {
    const edges = new THREE.EdgesGeometry(geometry, thresholdDeg);
    g = new LineSegmentsGeometry().fromEdgesGeometry(edges);
    m.set(thresholdDeg, g);
  }
  return g;
};

export type OutlinedProps = {
  geometry: THREE.BufferGeometry;
  threshold?: number;
  line?: LineStyle;
  /** Cor das faces. null = sem faces (só linhas, nada fica escondido). */
  fill?: string | null;
  fillOpacity?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  renderOrder?: number;
};

export const Outlined: React.FC<OutlinedProps> = ({
  geometry,
  threshold = 30,
  line = {},
  fill = COLORS.bg,
  fillOpacity = 1,
  position,
  rotation,
  scale,
  renderOrder,
}) => {
  const lines = useMemo(() => {
    const l = new LineSegments2(edgesOf(geometry, threshold), lineMaterial(line));
    if (line.dashed) l.computeLineDistances();
    return l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geometry, threshold, line.color, line.width, line.opacity, line.dashed]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {fill ? <mesh geometry={geometry} material={fillMaterial(fill, fillOpacity)} renderOrder={renderOrder} /> : null}
      <primitive object={lines} renderOrder={(renderOrder ?? 0) + 1} />
    </group>
  );
};

/** Linha 3D a partir de uma lista de pontos (polilinha). */
export const Polyline: React.FC<{points: THREE.Vector3[]; line?: LineStyle; closed?: boolean}> = ({
  points,
  line = {},
  closed = false,
}) => {
  const obj = useMemo(() => {
    const pos: number[] = [];
    const n = closed ? points.length : points.length - 1;
    for (let i = 0; i < n; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    const g = new LineSegmentsGeometry().setPositions(pos);
    const l = new LineSegments2(g, lineMaterial(line));
    if (line.dashed) l.computeLineDistances();
    return l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, closed, line.color, line.width, line.opacity, line.dashed]);
  return <primitive object={obj} />;
};
