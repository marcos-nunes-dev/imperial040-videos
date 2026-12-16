// Movimento do carro ao longo de um traçado, quadro a quadro (determinístico).
// Calcula posição, direção, giro das rodas, esterço e inclinação da carroceria
// (mergulho ao frear, rolagem na curva) a partir de chaves de VELOCIDADE.
import * as THREE from 'three';

export type SpeedKey = {t: number; kmh: number}; // t em segundos desde o início da composição
export type AngleKey = {t: number; deg: number};

export type DriveDef = {
  line: THREE.Curve<THREE.Vector3>;
  speed: SpeedKey[];
  /** Onde o carro está em t=0, em metros a partir do início do traçado. */
  startS?: number;
  /** Rotação extra (graus) por cima da direção do traçado — usada para "rodar". */
  extraYaw?: AngleKey[];
  /** Raio da roda (m). */
  wheelRadius?: number;
  wheelBase?: number;
};

export type CarPose = {
  position: THREE.Vector3;
  yaw: number; // rad, 0 = olhando para +Z
  pitch: number; // rad, + = nariz para baixo (frenagem)
  roll: number; // rad, + = carroceria tomba para a direita
  steer: number; // rad, + = rodas para a esquerda
  wheelSpin: number; // rad acumulado
  speedKmh: number;
  accel: number; // m/s² (negativo = freando)
  s: number; // metros percorridos no traçado
};

const smooth = (t: number) => t * t * (3 - 2 * t);

const interpKeys = <K extends {t: number}>(keys: K[], t: number, get: (k: K) => number) => {
  if (keys.length === 0) return 0;
  if (t <= keys[0].t) return get(keys[0]);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t <= b.t) return get(a) + (get(b) - get(a)) * smooth((t - a.t) / (b.t - a.t));
  }
  return get(keys[keys.length - 1]);
};

const cache = new WeakMap<DriveDef, Map<number, CarPose[]>>();

/** Lista de poses para todos os quadros (calculada uma vez e guardada). */
export const simulateDrive = (def: DriveDef, fps: number, frames: number): CarPose[] => {
  let byFps = cache.get(def);
  if (!byFps) {
    byFps = new Map();
    cache.set(def, byFps);
  }
  const key = fps * 100000 + frames;
  const hit = byFps.get(key);
  if (hit) return hit;

  const L = def.line.getLength();
  const r = def.wheelRadius ?? 0.31;
  const wb = def.wheelBase ?? 2.5;
  const dt = 1 / fps;
  const yawAt = (s: number) => {
    const t = def.line.getTangentAt(THREE.MathUtils.clamp(s / L, 0, 1));
    return Math.atan2(t.x, t.z);
  };
  const curvAt = (s: number) => {
    const ds = 1.2;
    let d = yawAt(Math.min(L, s + ds)) - yawAt(Math.max(0, s - ds));
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return d / (2 * ds);
  };

  const raw: {s: number; v: number}[] = [];
  let s = def.startS ?? 0;
  for (let f = 0; f < frames; f++) {
    const v = interpKeys(def.speed, f * dt, (k) => k.kmh) / 3.6;
    raw.push({s: Math.min(s, L), v});
    s += v * dt;
  }

  // Suaviza aceleração e curvatura (evita tremidas na carroceria)
  const win = Math.round(fps * 0.25);
  const avg = (arr: number[], i: number) => {
    let sum = 0;
    let n = 0;
    for (let j = i - win; j <= i + win; j++) {
      if (j >= 0 && j < arr.length) {
        sum += arr[j];
        n++;
      }
    }
    return sum / n;
  };
  const accRaw = raw.map((p, i) => (i === 0 ? 0 : (p.v - raw[i - 1].v) / dt));
  const curvRaw = raw.map((p) => curvAt(p.s));

  let spin = 0;
  const poses: CarPose[] = raw.map((p, i) => {
    const a = avg(accRaw, i);
    const k = avg(curvRaw, i);
    if (i > 0) spin += (raw[i].s - raw[i - 1].s) / r;
    const extra = THREE.MathUtils.degToRad(interpKeys(def.extraYaw ?? [], i * dt, (kk) => kk.deg));
    const lat = p.v * p.v * k; // aceleração lateral (m/s²)
    return {
      position: def.line.getPointAt(THREE.MathUtils.clamp(p.s / L, 0, 1)),
      yaw: yawAt(p.s) + extra,
      pitch: THREE.MathUtils.clamp(-a * 0.0042, -0.035, 0.05),
      roll: THREE.MathUtils.clamp(lat * 0.0055, -0.07, 0.07),
      steer: THREE.MathUtils.clamp(Math.atan(wb * k) * 1.6, -0.6, 0.6),
      wheelSpin: spin,
      speedKmh: p.v * 3.6,
      accel: a,
      s: p.s,
    };
  });
  byFps.set(key, poses);
  return poses;
};

export const poseAt = (poses: CarPose[], frame: number) =>
  poses[THREE.MathUtils.clamp(Math.round(frame), 0, poses.length - 1)];

/** Ponto do carro (coordenadas locais: x = esquerda, y = cima, z = frente) em coordenadas do mundo. */
export const carLocalToWorld = (pose: CarPose, local: [number, number, number]) => {
  const v = new THREE.Vector3(...local);
  v.applyEuler(new THREE.Euler(0, pose.yaw, 0, 'YXZ'));
  return v.add(pose.position);
};
