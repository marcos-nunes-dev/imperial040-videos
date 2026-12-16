// Câmeras: tipos de plano + transição suave entre eles.
// A câmera é uma função pura do quadro, então as etiquetas 2D conseguem
// projetar pontos 3D exatamente onde aparecem na tela.
import * as THREE from 'three';
import {VIDEO} from '../brand/theme';
import type {CarPose} from './drive';

export type CamState = {position: THREE.Vector3; target: THREE.Vector3; fov: number; /** Direção "para cima" da tela (padrão: céu). */ up?: THREE.Vector3; /** Plano de corte próximo (m): tudo mais perto que isso some — evita mureta/pneu tapando a câmera. */ near: number};

export type ShotType =
  | 'top' // vista de cima (mapa), levemente inclinada
  | 'chase' // atrás do carro
  | 'side' // lateral, acompanhando
  | 'low' // baixa, parada perto da zebra, olhando o carro passar
  | 'fixed'; // posição e alvo fixos no mundo

export type Shot = {
  /** Quadro em que o plano começa. */
  from: number;
  type: ShotType;
  /** Qual carro a câmera segue (id usado no array de poses). */
  follow?: string;
  /** Enquadra o centro de vários carros (ex.: o comboio todo). Direção vem do 1º. */
  followMany?: string[];
  /** Desloca o ponto seguido: [lateral (+esq), frente] em metros. */
  offset?: [number, number];
  /** Duração da transição a partir do plano anterior (quadros). Padrão 18. */
  blend?: number;
  // Ajustes opcionais (padrões bons para cada tipo):
  height?: number; // m
  distance?: number; // m
  side?: 1 | -1; // lado da câmera lateral (1 = esquerda do carro)
  fov?: number;
  lookAhead?: number; // m à frente do carro
  /** Para 'top': centro fixo no mundo em vez de seguir o carro. */
  center?: [number, number];
  /** Para 'top': gira a vista (graus). 0 = +Z para cima da tela. */
  rotate?: number;
  /** Para 'low'/'fixed': posição da câmera no mundo [x, y, z]. */
  at?: [number, number, number];
  /** Para 'fixed': alvo no mundo. */
  target?: [number, number, number];
  /** Movimento lento extra (dolly) em m/s ao longo do plano. */
  drift?: number;
  /** Corta objetos mais perto que isso da câmera (m). */
  near?: number;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const fwd = (yaw: number) => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const leftOf = (yaw: number) => new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

/** Direção média do carro nos últimos quadros (câmera não treme com o volante). */
const smoothYaw = (poses: CarPose[], frame: number, win = 12) => {
  let sx = 0;
  let sz = 0;
  for (let i = frame - win; i <= frame; i++) {
    const p = poses[THREE.MathUtils.clamp(i, 0, poses.length - 1)];
    sx += Math.sin(p.yaw);
    sz += Math.cos(p.yaw);
  }
  return Math.atan2(sx, sz);
};

/** Direção do traçado (sem o giro extra de "rodar") — mantém a câmera estável se o carro rodar. */
const pathYaw = (poses: CarPose[], frame: number) => {
  const a = poses[THREE.MathUtils.clamp(frame - 3, 0, poses.length - 1)].position;
  const b = poses[THREE.MathUtils.clamp(frame + 3, 0, poses.length - 1)].position;
  if (a.distanceToSquared(b) < 1e-4) return smoothYaw(poses, frame);
  return Math.atan2(b.x - a.x, b.z - a.z);
};

const shotState = (shot: Shot, frame: number, cars: Record<string, CarPose[]>): CamState => {
  const poses = cars[shot.followMany?.[0] ?? shot.follow ?? Object.keys(cars)[0]];
  const f = THREE.MathUtils.clamp(frame, 0, poses.length - 1);
  let pose = poses[f];
  if (shot.followMany || shot.offset) {
    const ids = shot.followMany ?? [shot.follow ?? Object.keys(cars)[0]];
    const c = new THREE.Vector3();
    for (const id of ids) c.add(cars[id][THREE.MathUtils.clamp(frame, 0, cars[id].length - 1)].position);
    c.divideScalar(ids.length);
    if (shot.offset) {
      const y = pathYaw(poses, f);
      c.addScaledVector(leftOf(y), shot.offset[0]).addScaledVector(fwd(y), shot.offset[1]);
    }
    pose = {...pose, position: c};
  }
  const local = (frame - shot.from) / VIDEO.fps;
  const drift = (shot.drift ?? 0) * local;

  switch (shot.type) {
    case 'top': {
      const c = shot.center ? new THREE.Vector3(shot.center[0], 0, shot.center[1]) : pose.position.clone();
      const h = (shot.height ?? 34) - drift;
      // Seguindo carros: a vista gira junto com a estrada (fila sempre "em pé" na tela).
      let rot = THREE.MathUtils.degToRad(shot.rotate ?? 0);
      if (!shot.center) {
        let sx = 0;
        let sz = 0;
        for (let i = f - 20; i <= f; i++) {
          const y = pathYaw(poses, i);
          sx += Math.sin(y);
          sz += Math.cos(y);
        }
        rot += Math.atan2(sx, sz);
      }
      // inclinação leve: câmera um pouco "atrás" do centro (sentido da tela para baixo)
      const back = new THREE.Vector3(-Math.sin(rot), 0, -Math.cos(rot)).multiplyScalar(h * 0.18);
      // "up" da câmera aponta para a frente da estrada
      return {position: c.clone().add(back).setY(h), target: c, fov: shot.fov ?? 40, near: shot.near ?? 1, up: new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot))};
    }
    case 'chase': {
      let yaw = 0;
      // segue a direção do traçado, suavizada
      let sx = 0;
      let sz = 0;
      for (let i = f - 10; i <= f; i++) {
        const y = pathYaw(poses, i);
        sx += Math.sin(y);
        sz += Math.cos(y);
      }
      yaw = Math.atan2(sx, sz);
      const d = (shot.distance ?? 10) - drift;
      const pos = pose.position.clone().addScaledVector(fwd(yaw), -d).setY(shot.height ?? 3.0);
      // alvo um pouco abaixo/à frente: o carro fica no meio da tela, acima da legenda
      const tgt = pose.position.clone().addScaledVector(fwd(yaw), shot.lookAhead ?? 0).setY(shot.lookAhead !== undefined && Math.abs(shot.lookAhead) > 4 ? 0.3 : -0.15);
      return {position: pos, target: tgt, fov: shot.fov ?? 46, near: shot.near ?? Math.max(0.5, d * 0.45)};
    }
    case 'side': {
      const yaw = pathYaw(poses, f);
      const d = (shot.distance ?? 15) - drift;
      const pos = pose.position
        .clone()
        .addScaledVector(leftOf(yaw), d * (shot.side ?? 1))
        .addScaledVector(fwd(yaw), 0.6)
        .setY(shot.height ?? 1.6);
      const tgt = pose.position.clone().setY(0.7);
      return {position: pos, target: tgt, fov: shot.fov ?? 36, near: shot.near ?? Math.max(0.5, d - 4.5)};
    }
    case 'low': {
      const at = shot.at ? new THREE.Vector3(...shot.at) : pose.position.clone().add(new THREE.Vector3(4, 0.45, 8));
      const tgt = pose.position.clone().setY(0.7);
      return {position: at.setY(shot.at?.[1] ?? 0.45), target: tgt, fov: shot.fov ?? 44, near: shot.near ?? 0.3};
    }
    case 'fixed':
    default: {
      return {
        position: new THREE.Vector3(...(shot.at ?? [0, 20, -20])),
        target: new THREE.Vector3(...(shot.target ?? [0, 0, 0])),
        fov: shot.fov ?? 40,
        near: shot.near ?? 0.5,
      };
    }
  }
};

/** Garante que a câmera nunca entre dentro de um carro. */
const keepOutOfCars = (cam: CamState, cars: Record<string, CarPose[]>, frame: number) => {
  const MIN = 3.6;
  for (const poses of Object.values(cars)) {
    const p = poses[THREE.MathUtils.clamp(frame, 0, poses.length - 1)].position;
    const flat = cam.position.clone().sub(p);
    const dist = flat.length();
    if (dist < MIN) {
      if (dist < 1e-3) flat.set(0, 1, 0);
      cam.position.copy(p).addScaledVector(flat.normalize(), MIN);
    }
  }
  if (cam.position.y < 0.25) cam.position.y = 0.25;
  return cam;
};

const lerpState = (a: CamState, b: CamState, t: number): CamState => ({
  position: a.position.clone().lerp(b.position, t),
  target: a.target.clone().lerp(b.target, t),
  fov: a.fov + (b.fov - a.fov) * t,
  up: a.up || b.up ? (a.up ?? new THREE.Vector3(0, 1, 0)).clone().lerp(b.up ?? new THREE.Vector3(0, 1, 0), t).normalize() : undefined,
  near: Math.min(a.near, b.near) + (Math.max(a.near, b.near) - Math.min(a.near, b.near)) * (a.near < b.near ? t : 1 - t),
});

/** Estado da câmera no quadro, já com a transição suave entre planos. */
export const cameraAt = (shots: Shot[], frame: number, cars: Record<string, CarPose[]>): CamState => {
  const sorted = [...shots].sort((a, b) => a.from - b.from);
  let i = 0;
  for (let k = 0; k < sorted.length; k++) if (frame >= sorted[k].from) i = k;
  const cur = sorted[i];
  let state = shotState(cur, frame, cars);
  const blend = cur.blend ?? 18;
  if (i > 0 && frame < cur.from + blend) {
    const prev = shotState(sorted[i - 1], frame, cars);
    state = lerpState(prev, state, ease((frame - cur.from) / blend));
  }
  return keepOutOfCars(state, cars, frame);
};

/** Câmera three.js igual à do vídeo — para projetar pontos 3D na tela. */
export const toThreeCamera = (s: CamState) => {
  const cam = new THREE.PerspectiveCamera(s.fov, VIDEO.width / VIDEO.height, s.near, 400);
  cam.position.copy(s.position);
  cam.up.copy(s.up ?? new THREE.Vector3(0, 1, 0));
  cam.lookAt(s.target);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
};

/** Ponto 3D → pixel na tela (1080x1920). `visible` = falso se estiver atrás da câmera. */
export const projectToScreen = (s: CamState, p: THREE.Vector3) => {
  const cam = toThreeCamera(s);
  const v = p.clone().project(cam);
  return {
    x: ((v.x + 1) / 2) * VIDEO.width,
    y: ((1 - v.y) / 2) * VIDEO.height,
    visible: v.z > -1 && v.z < 1,
  };
};
