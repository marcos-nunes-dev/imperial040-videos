// Carro em linhas. Padrão: hatch estilo Gol G5/G6 modelado em código (cars/hatchG5.ts).
// Também aceita um carro.glb (model={{type:'glb', src}}) ou a caixa simples de teste ('placeholder').
// Coordenadas locais: +Z = frente, +X = esquerda, +Y = cima, chão em y = 0.
import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {continueRender, delayRender} from 'remotion';
import {COLORS, EDGE_THRESHOLD, LINE} from '../../brand/theme';
import type {CarPose} from '../../lib/drive';
import {Outlined, Polyline, fillMaterial, type LineStyle} from './Outlined';
import {buildHatchG5, rimDetails} from './cars/hatchG5';

export type CarVariant = 'right' | 'wrong';

export type CarModel =
  /** Hatch estilo Gol G5/G6 modelado em código (padrão). */
  | {type: 'hatch'}
  /** Caixa simples (só para testes rápidos). */
  | {type: 'placeholder'}
  | {
      type: 'glb';
      /** Caminho via staticFile(), ex.: staticFile('videos/curva/carro.glb') */
      src: string;
      /** Giro para a frente do modelo apontar para +Z (graus). */
      rotateY?: number;
      /** Comprimento real do carro (m). O modelo é escalado para isso. */
      length?: number;
      /** Ângulo das arestas para ESTE modelo (maior = menos linhas). */
      threshold?: number;
    };

const VARIANT: Record<CarVariant, {line: LineStyle; fill: string; fillOpacity: number}> = {
  right: {line: {color: COLORS.line, width: LINE.car}, fill: COLORS.bg, fillOpacity: 1},
  wrong: {line: {color: COLORS.wrong, width: LINE.carWrong, opacity: 0.95}, fill: COLORS.wrongFill, fillOpacity: 0.92},
};

// ───────────── Hatch provisório ─────────────
const WHEEL_R = 0.31;
const WHEELS: {x: number; z: number; front: boolean}[] = [
  {x: 0.8, z: 1.27, front: true},
  {x: -0.8, z: 1.27, front: true},
  {x: 0.8, z: -1.3, front: false},
  {x: -0.8, z: -1.3, front: false},
];

const extrudeSide = (pts: [number, number][], width: number, arches?: {z: number; r: number}[]) => {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  if (arches) {
    // borda de baixo, de trás para frente, com os arcos das rodas
    for (const a of arches) {
      shape.lineTo(a.z - a.r, 0.3);
      shape.absarc(a.z, 0.31, a.r, Math.PI, 0, true);
    }
  }
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {depth: width, bevelEnabled: false, curveSegments: 10});
  g.rotateY(-Math.PI / 2);
  g.translate(width / 2, 0, 0);
  return g;
};

const usePlaceholderGeometry = () =>
  useMemo(() => {
    const body = extrudeSide(
      [
        [-1.98, 0.3],
        [1.95, 0.3],
        [2.03, 0.46],
        [2.0, 0.64],
        [1.82, 0.79],
        [0.95, 0.93],
        [-1.82, 0.99],
        [-1.98, 0.84],
      ],
      1.74,
      [
        {z: -1.3, r: 0.41},
        {z: 1.27, r: 0.41},
      ],
    );
    const cabin = extrudeSide(
      [
        [0.93, 0.93],
        [-1.8, 0.985],
        [-1.76, 1.08],
        [-1.32, 1.45],
        [-0.05, 1.47],
        [0.1, 1.44],
      ],
      1.48,
    );
    const tire = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.2, 22, 1, false);
    tire.rotateZ(Math.PI / 2);
    const mirror = new THREE.BoxGeometry(0.16, 0.1, 0.12);
    return {body, cabin, tire, mirror};
  }, []);

const Detail: React.FC<{line: LineStyle}> = ({line}) => {
  const d = useMemo(() => {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const side = (s: number) => {
      const x = s * 0.745;
      const xb = s * 0.871;
      return {
        window: [v(x, 1.0, 0.78), v(x, 1.39, 0.02), v(x, 1.41, -1.24), v(x, 1.06, -1.66), v(x, 1.0, -1.66)],
        pillar: [v(x, 1.0, -0.42), v(x, 1.42, -0.42)],
        door: [v(xb, 0.92, 0.9), v(xb, 0.38, 0.92), v(xb, 0.36, -0.62), v(xb, 0.97, -0.62)],
        handle: [v(xb, 0.83, -0.38), v(xb, 0.83, -0.18)],
        rocker: [v(xb, 0.44, -0.88), v(xb, 0.44, 0.84)],
      };
    };
    return {
      L: side(1),
      R: side(-1),
      headL: [v(0.83, 0.68, 1.95), v(0.42, 0.7, 1.99), v(0.42, 0.6, 2.02), v(0.83, 0.58, 1.99)],
      headR: [v(-0.83, 0.68, 1.95), v(-0.42, 0.7, 1.99), v(-0.42, 0.6, 2.02), v(-0.83, 0.58, 1.99)],
      grille: [v(0.32, 0.5, 2.03), v(-0.32, 0.5, 2.03), v(-0.32, 0.38, 2.0), v(0.32, 0.38, 2.0)],
      tailL: [v(0.86, 0.92, -1.97), v(0.55, 0.93, -1.98), v(0.55, 0.78, -1.99), v(0.86, 0.76, -1.98)],
      tailR: [v(-0.86, 0.92, -1.97), v(-0.55, 0.93, -1.98), v(-0.55, 0.78, -1.99), v(-0.86, 0.76, -1.98)],
      rearWin: [v(0.62, 1.1, -1.775), v(0.58, 1.4, -1.36), v(-0.58, 1.4, -1.36), v(-0.62, 1.1, -1.775)],
      plate: [v(0.26, 0.62, -1.99), v(-0.26, 0.62, -1.99), v(-0.26, 0.5, -1.99), v(0.26, 0.5, -1.99)],
    };
  }, []);
  const thin = {...line, width: (line.width ?? 2) * 0.7};
  return (
    <>
      {[d.L, d.R].map((s, i) => (
        <group key={i}>
          <Polyline points={s.window} line={thin} />
          <Polyline points={s.pillar} line={thin} />
          <Polyline points={s.door} line={thin} />
          <Polyline points={s.handle} line={thin} />
          <Polyline points={s.rocker} line={thin} />
        </group>
      ))}
      <Polyline points={d.headL} line={thin} closed />
      <Polyline points={d.headR} line={thin} closed />
      <Polyline points={d.grille} line={thin} closed />
      <Polyline points={d.tailL} line={thin} closed />
      <Polyline points={d.tailR} line={thin} closed />
      <Polyline points={d.rearWin} line={thin} closed />
      <Polyline points={d.plate} line={thin} closed />
    </>
  );
};

const Wheel: React.FC<{tire: THREE.BufferGeometry; x: number; spin: number; line: LineStyle; fill: string; fillOpacity: number}> = ({
  tire,
  x,
  spin,
  line,
  fill,
  fillOpacity,
}) => {
  const spokes = useMemo(() => {
    const out: THREE.Vector3[][] = [];
    const face = x > 0 ? 0.105 : -0.105;
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ring.push(new THREE.Vector3(face, Math.sin(a) * 0.19, Math.cos(a) * 0.19));
    }
    out.push(ring);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      out.push([
        new THREE.Vector3(face, Math.sin(a) * 0.05, Math.cos(a) * 0.05),
        new THREE.Vector3(face, Math.sin(a) * 0.19, Math.cos(a) * 0.19),
      ]);
    }
    return out;
  }, [x]);
  const thin = {...line, width: (line.width ?? 2) * 0.75};
  return (
    <group rotation={[spin, 0, 0]}>
      <Outlined geometry={tire} threshold={30} line={line} fill={fill} fillOpacity={fillOpacity} />
      {spokes.map((p, i) => (
        <Polyline key={i} points={p} line={thin} closed={i === 0} />
      ))}
    </group>
  );
};

const PlaceholderHatch: React.FC<{pose: CarPose; variant: CarVariant}> = ({pose, variant}) => {
  const g = usePlaceholderGeometry();
  const v = VARIANT[variant];
  return (
    <>
      {/* carroceria (inclina ao frear / rola na curva) */}
      <group position={[0, 0.45, 0]} rotation={[pose.pitch, 0, pose.roll]}>
        <group position={[0, -0.45, 0]}>
          <Outlined geometry={g.body} threshold={EDGE_THRESHOLD.car} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} />
          <Outlined geometry={g.cabin} threshold={EDGE_THRESHOLD.car} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} />
          <Outlined geometry={g.mirror} position={[0.86, 1.0, 0.78]} line={v.line} fill={v.fill} />
          <Outlined geometry={g.mirror} position={[-0.86, 1.0, 0.78]} line={v.line} fill={v.fill} />
          <Detail line={v.line} />
        </group>
      </group>
      {WHEELS.map((w, i) => (
        <group key={i} position={[w.x, WHEEL_R, w.z]} rotation={[0, w.front ? pose.steer : 0, 0]}>
          <Wheel tire={g.tire} x={w.x} spin={pose.wheelSpin} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} />
        </group>
      ))}
    </>
  );
};


// ───────────── Hatch estilo Gol G5/G6 ─────────────
const HatchG5: React.FC<{pose: CarPose; variant: CarVariant}> = ({pose, variant}) => {
  const g = useMemo(() => buildHatchG5(), []);
  const v = VARIANT[variant];
  const w = v.line.width ?? 2;
  return (
    <>
      <group position={[0, 0.45, 0]} rotation={[pose.pitch, 0, pose.roll]}>
        <group position={[0, -0.45, 0]}>
          {/* ângulo alto: só quinas vivas; o resto do desenho vem do contorno + linhas de estilo */}
          <Outlined geometry={g.body} threshold={88} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} silhouette />
          <Outlined geometry={g.cabin} threshold={88} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} silhouette />
          {g.mirrors.map((m, i) => (
            <group key={i} position={m.position} scale={[m.side, 1, 1]}>
              <Outlined geometry={g.mirror} threshold={40} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} silhouette />
            </group>
          ))}
          {g.details.map((d, i) => (
            <Polyline key={i} points={d.points} closed={d.closed} line={{...v.line, width: w * (d.weight ?? 0.85)}} />
          ))}
        </group>
      </group>
      {g.wheels.map((wh, i) => (
        <group key={i} position={[wh.x, g.wheelR, wh.z]} rotation={[0, wh.front ? pose.steer : 0, 0]}>
          <group rotation={[pose.wheelSpin, 0, 0]}>
            <Outlined geometry={g.tire} threshold={28} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} silhouette />
            <mesh geometry={g.rimDisc} position={[Math.sign(wh.x) * 0.06, 0, 0]} material={fillMaterial(v.fill, v.fillOpacity)} />
            {rimDetailsFor(Math.sign(wh.x)).map((d, k) => (
              <Polyline key={k} points={d.points} closed={d.closed} line={{...v.line, width: w * (d.weight ?? 0.8)}} />
            ))}
          </group>
        </group>
      ))}
    </>
  );
};
const rimCache = new Map<number, ReturnType<typeof rimDetails>>();
const rimDetailsFor = (sign: number) => {
  let r = rimCache.get(sign);
  if (!r) {
    r = rimDetails(sign);
    rimCache.set(sign, r);
  }
  return r;
};

// ───────────── Modelo .glb ─────────────
type GlbParts = {body: THREE.BufferGeometry[]; wheels: {geometry: THREE.BufferGeometry; center: THREE.Vector3}[]};
const glbCache = new Map<string, GlbParts>();
const WHEEL_NAME = /wheel|roda|tire|tyre|pneu|rim/i;

const loadGlb = async (model: Extract<CarModel, {type: 'glb'}>): Promise<GlbParts> => {
  const key = JSON.stringify(model);
  const hit = glbCache.get(key);
  if (hit) return hit;
  const gltf = await new GLTFLoader().loadAsync(model.src);
  const root = gltf.scene;
  root.rotation.y = THREE.MathUtils.degToRad(model.rotateY ?? 0);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const scale = (model.length ?? 4.0) / size.z;
  const center = box.getCenter(new THREE.Vector3());
  const fix = new THREE.Matrix4()
    .makeScale(scale, scale, scale)
    .multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));
  const parts: GlbParts = {body: [], wheels: []};
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const g = mesh.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(fix, mesh.matrixWorld));
    let isWheel = false;
    for (let p: THREE.Object3D | null = mesh; p; p = p.parent) if (WHEEL_NAME.test(p.name)) isWheel = true;
    if (isWheel) {
      g.computeBoundingBox();
      const c = g.boundingBox!.getCenter(new THREE.Vector3());
      g.translate(-c.x, -c.y, -c.z);
      parts.wheels.push({geometry: g, center: c});
    } else parts.body.push(g);
  });
  glbCache.set(key, parts);
  return parts;
};

const GlbCar: React.FC<{pose: CarPose; variant: CarVariant; model: Extract<CarModel, {type: 'glb'}>}> = ({pose, variant, model}) => {
  const [parts, setParts] = useState<GlbParts | null>(() => glbCache.get(JSON.stringify(model)) ?? null);
  useEffect(() => {
    if (parts) return;
    const h = delayRender('Carregando carro.glb');
    loadGlb(model)
      .then((p) => {
        setParts(p);
        continueRender(h);
      })
      .catch((e) => {
        console.error(e);
        continueRender(h);
      });
  }, [model, parts]);
  if (!parts) return null;
  const v = VARIANT[variant];
  const th = model.threshold ?? EDGE_THRESHOLD.car;
  return (
    <>
      <group position={[0, 0.45, 0]} rotation={[pose.pitch, 0, pose.roll]}>
        <group position={[0, -0.45, 0]}>
          {parts.body.map((g, i) => (
            <Outlined key={i} geometry={g} threshold={th} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} />
          ))}
        </group>
      </group>
      {parts.wheels.map((w, i) => (
        <group key={i} position={w.center} rotation={[0, w.center.z > 0 ? pose.steer : 0, 0]}>
          <group rotation={[pose.wheelSpin, 0, 0]}>
            <Outlined geometry={w.geometry} threshold={th} line={v.line} fill={v.fill} fillOpacity={v.fillOpacity} />
          </group>
        </group>
      ))}
    </>
  );
};

export const Car: React.FC<{pose: CarPose; variant?: CarVariant; model?: CarModel; opacity?: number}> = ({
  pose,
  variant = 'right',
  model = {type: 'hatch'},
}) => (
  <group position={pose.position} rotation={[0, pose.yaw, 0]}>
    {model.type === 'glb' ? (
      <GlbCar pose={pose} variant={variant} model={model} />
    ) : model.type === 'placeholder' ? (
      <PlaceholderHatch pose={pose} variant={variant} />
    ) : (
      <HatchG5 pose={pose} variant={variant} />
    )}
  </group>
);
