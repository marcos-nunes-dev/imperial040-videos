// Pista e traçados. Unidades em METROS. Chão = plano XZ, Y para cima.
// Convenção: "lateral positivo" = lado ESQUERDO de quem anda no sentido da pista.
import * as THREE from 'three';

export type Vec2 = [number, number]; // [x, z] no chão

export type TrackDef = {
  /** Pontos da linha central (x, z). A curva passa suave por eles. */
  points: Vec2[];
  /** Largura do asfalto (m). */
  width: number;
};

export type Track = TrackDef & {
  curve: THREE.CatmullRomCurve3;
  length: number;
  /** u = 0..1 ao longo da pista (por distância). */
  pointAt: (u: number, lateral?: number, y?: number) => THREE.Vector3;
  tangentAt: (u: number) => THREE.Vector3;
  leftAt: (u: number) => THREE.Vector3;
  /** Curvatura com sinal (1/m). Positivo = curva para a esquerda. */
  curvatureAt: (u: number) => number;
};

const UP = new THREE.Vector3(0, 1, 0);

export const buildTrack = (def: TrackDef): Track => {
  const curve = new THREE.CatmullRomCurve3(
    def.points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'centripetal',
  );
  curve.arcLengthDivisions = 2000;
  const length = curve.getLength();
  const tangentAt = (u: number) => curve.getTangentAt(THREE.MathUtils.clamp(u, 0, 1)).setY(0).normalize();
  const leftAt = (u: number) => new THREE.Vector3().crossVectors(UP, tangentAt(u)).normalize();
  const pointAt = (u: number, lateral = 0, y = 0) =>
    curve.getPointAt(THREE.MathUtils.clamp(u, 0, 1)).addScaledVector(leftAt(u), lateral).setY(y);
  const curvatureAt = (u: number) => {
    const du = 1.5 / length;
    const a = tangentAt(Math.max(0, u - du));
    const b = tangentAt(Math.min(1, u + du));
    const yawA = Math.atan2(a.x, a.z);
    const yawB = Math.atan2(b.x, b.z);
    let d = yawB - yawA;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return d / (2 * du * length);
  };
  return {...def, curve, length, pointAt, tangentAt, leftAt, curvatureAt};
};

/** Chave de traçado: em u (0..1 da pista), o carro fica a `lateral` metros do centro. */
export type LineKey = {u: number; lateral: number};

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Interpola a posição lateral entre as chaves, suavemente. */
export const lateralAt = (keys: LineKey[], u: number) => {
  if (u <= keys[0].u) return keys[0].lateral;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (u <= b.u) return a.lateral + (b.lateral - a.lateral) * smooth((u - a.u) / (b.u - a.u));
  }
  return keys[keys.length - 1].lateral;
};

/**
 * Cria um traçado (linha que o carro segue) a partir da pista + chaves laterais.
 * Ex. traçado ideal "fora-dentro-fora" numa curva à esquerda:
 *   [{u:0, lateral:-3.5}, {u:0.42, lateral:-3.5}, {u:0.55, lateral:3.6}, {u:0.75, lateral:-3.5}]
 */
export const buildLine = (track: Track, keys: LineKey[], uFrom = 0, uTo = 1): THREE.CatmullRomCurve3 => {
  const n = 160;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = uFrom + ((uTo - uFrom) * i) / n;
    pts.push(track.pointAt(u, lateralAt(keys, u)));
  }
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  c.arcLengthDivisions = 2000;
  return c;
};

/** Desloca uma curva qualquer lateralmente (ex.: traçado errado que escapa para fora). */
export const offsetCurve = (curve: THREE.Curve<THREE.Vector3>, lateralFn: (u: number) => number) => {
  const n = 200;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const t = curve.getTangentAt(u).setY(0).normalize();
    const left = new THREE.Vector3().crossVectors(UP, t);
    pts.push(curve.getPointAt(u).addScaledVector(left, lateralFn(u)));
  }
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  c.arcLengthDivisions = 2000;
  return c;
};

/** Faixa plana no chão ao longo de uma curva (para bordas, traçados, zebras). */
export const ribbonGeometry = (
  curve: THREE.Curve<THREE.Vector3>,
  {width, y = 0.02, segments = 300, uFrom = 0, uTo = 1, lateral = 0}: {
    width: number;
    y?: number;
    segments?: number;
    uFrom?: number;
    uTo?: number;
    lateral?: number;
  },
) => {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = uFrom + ((uTo - uFrom) * i) / segments;
    const p = curve.getPointAt(THREE.MathUtils.clamp(u, 0, 1));
    const t = curve.getTangentAt(THREE.MathUtils.clamp(u, 0, 1)).setY(0).normalize();
    const left = new THREE.Vector3().crossVectors(UP, t);
    const a = p.clone().addScaledVector(left, lateral + width / 2);
    const b = p.clone().addScaledVector(left, lateral - width / 2);
    pos.push(a.x, y, a.z, b.x, y, b.z);
    if (i < segments) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
