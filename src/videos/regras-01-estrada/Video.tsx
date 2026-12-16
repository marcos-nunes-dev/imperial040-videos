// Regras Imperial 040 · Vídeo 01 · Gravação em estrada — MONTAGEM (o conteúdo está em roteiro.ts)
import React, {useMemo} from 'react';
import {AbsoluteFill, Html5Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Background, GrainOverlay} from '../../components/2d/Background';
import {Stamp, StepBadge, Title} from '../../components/2d/Texts';
import {BrandFooter, Callout, CarTag, SafeAreaGuide, Subtitles} from '../../components/2d/Overlays';
import {Scene3D} from '../../components/3d/Scene3D';
import {HighwayScene, HIGHWAY} from '../../components/3d/Highway';
import {Car} from '../../components/3d/Car';
import {HazardLights, RacingLine, ViewCone} from '../../components/3d/Markers';
import {carLocalToWorld, poseAt, simulateLaneDrive, type CarPose} from '../../lib/drive';
import {buildLine} from '../../lib/track';
import {cameraAt, projectToScreen} from '../../lib/camera';
import {LAYOUT} from '../../brand/theme';
import {CAPTIONS, CARS, F, META, hazardOn, MAIN, ROAD, SHOTS, variantAt, WRONG_ORDER} from './roteiro';

// Câmera na janela do motorista, mirando para TRÁS à esquerda:
// pega a frente de quem vem chegando pela faixa da esquerda e a passagem (não só a lateral).
const CAM_WINDOW: [number, number, number] = [0.85, 0.02, -0.15];
const CAM_AIM = THREE.MathUtils.degToRad(125); // 0 = frente, 90 = esquerda, 180 = trás
const CAM_SPREAD = 50;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Faixa (verde/vermelha) desenhando o caminho real de um carro entre dois tempos. */
const trailFrom = (poses: CarPose[], f0: number, f1: number) => {
  const pts: THREE.Vector3[] = [];
  for (let f = f0; f <= f1; f += 3) pts.push(poses[Math.min(f, poses.length - 1)].position.clone());
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  c.arcLengthDivisions = 1500;
  return c;
};

export const Regras01Estrada: React.FC<{showSafeArea?: boolean}> = ({showSafeArea = false}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;

  const cars = useMemo(() => {
    const out: Record<string, CarPose[]> = {};
    for (const [id, def] of Object.entries(CARS)) out[id] = simulateLaneDrive(def, fps, durationInFrames);
    return out;
  }, [fps, durationInFrames]);
  const cam = cameraAt(SHOTS, frame, cars);
  const pose = (id: string) => poseAt(cars[id], frame);
  const screen = (id: string, local: [number, number, number] = [0, 1.75, 0]) => projectToScreen(cam, carLocalToWorld(pose(id), local));

  // Faixas guia no chão (seguem o comboio)
  const laneRight = useMemo(() => buildLine(ROAD, [{u: 0, lateral: HIGHWAY.RIGHT_LANE}, {u: 1, lateral: HIGHWAY.RIGHT_LANE}]), []);
  const laneLeft = useMemo(() => buildLine(ROAD, [{u: 0, lateral: HIGHWAY.LEFT_LANE}, {u: 1, lateral: HIGHWAY.LEFT_LANE}]), []);
  const Lr = ROAD.length;
  const sA = pose('A').s;
  const sD = pose('D').s;
  const step1 = frame >= F('faixa') && frame < F('Segundo');
  const step1Reveal = interpolate(frame, [F('faixa'), F('faixa') + 20], [0, 1], clamp);
  const step3 = frame >= F('esquerda', 2) && frame < F('Tá');
  const step3Reveal = interpolate(frame, [F('esquerda', 2), F('esquerda', 2) + 20], [0, 1], clamp);

  // Rastros do errado: carro vermelho furando a fila e quem grava saindo da faixa
  const redTrail = useMemo(() => trailFrom(cars.RED, F('emocionado') + 50, F('emocionado') + 210), [cars]);
  const redProg = interpolate(frame, [F('emocionado') + 50, F('emocionado') + 210], [0, 1], clamp);
  const f1Trail = useMemo(() => trailFrom(cars.F1, F('olho', 2) - 30, F('olho', 2) + 80), [cars]);
  const f1Prog = interpolate(frame, [F('olho', 2) - 30, F('olho', 2) + 80], [0, 1], clamp);

  // Quem está gravando no comboio principal
  const filming = frame < F('assume') ? 'A' : 'B';
  const coneT = interpolate(frame, [F('mirando'), F('mirando') + 15], [0, 1], clamp);
  const showCone = frame >= F('mirando') && frame < F('Tá');

  // Ordem da fila (1 = primeiro) para as plaquinhas numeradas
  const rank = [...MAIN].sort((a, b) => pose(b).s - pose(a).s);
  const showNumbers = (frame >= F('um', 2) && frame < F('Segundo')) || frame >= F('Quarto');

  return (
    <AbsoluteFill>
      <Html5Audio src={staticFile(`videos/${META.slug}/narracao.mp3`)} />
      <Background />
      <Scene3D cam={cam}>
        <HighwayScene track={ROAD} />
        {step1 ? <RacingLine line={laneRight} from={(sD - 12) / Lr} progress={(sD - 12 + (sA + 25 - sD + 12) * step1Reveal) / Lr} width={2.2} opacity={0.4} /> : null}
        {step3 ? <RacingLine line={laneLeft} from={(sA - 50) / Lr} progress={(sA - 50 + 110 * step3Reveal) / Lr} width={2.2} opacity={0.4} /> : null}
        {frame >= F('emocionado') + 50 && frame < F('dirige') ? <RacingLine line={redTrail} meaning="wrong" progress={redProg} width={0.2} /> : null}
        {frame >= F('olho', 2) - 30 && frame < F('Quarto') ? <RacingLine line={f1Trail} meaning="wrong" progress={f1Prog} width={0.2} /> : null}
        {showCone ? <ViewCone origin={carLocalToWorld(pose('A'), CAM_WINDOW)} dirYaw={pose('A').yaw + CAM_AIM} spreadDeg={CAM_SPREAD} t={coneT} length={22} /> : null}
        {frame >= F('assume') ? <ViewCone origin={carLocalToWorld(pose('B'), CAM_WINDOW)} dirYaw={pose('B').yaw + CAM_AIM} spreadDeg={CAM_SPREAD} t={interpolate(frame, [F('assume'), F('assume') + 15], [0, 1], clamp)} length={22} /> : null}
        {Object.keys(CARS).map((id) => (
          <Car key={id} pose={pose(id)} variant={variantAt(id, t)} />
        ))}
        {Object.keys(CARS).map((id) => (
          <HazardLights key={'hz' + id} position={pose(id).position} yaw={pose(id).yaw} frame={frame} fps={fps} on={hazardOn(id, t)} />
        ))}
      </Scene3D>
      <GrainOverlay />

      {/* Plaquinhas sobre os carros */}
      {MAIN.map((id) => (
        <CarTag
          key={id}
          anchor={screen(id, [0, 1.6, 0])}
          label={showNumbers ? String(rank.indexOf(id) + 1) : undefined}
          rec={id === filming && ((frame >= F('grava') && frame < F('Tá')) || frame >= F('Quarto'))}
          at={0}
          highlight={frame >= F('fim') && id === 'A' ? 'right' : undefined}
        />
      ))}
      <CarTag anchor={screen('W1', [0, 1.6, 0])} rec at={F('Tá')} until={F('dirige') - 12} />
      {Object.entries(WRONG_ORDER).map(([id, n]) => (
        <CarTag key={id} anchor={screen(id, [0, 1.6, 0])} label={n} at={F('Tá')} until={F('dirige') - 12} highlight={id === 'RED' ? 'wrong' : undefined} />
      ))}
      <CarTag anchor={screen('F1', [0, 1.6, 0])} rec at={F('dirige') - 12} until={F('Quarto')} />

      {/* Etiquetas */}
      <Callout anchor={screen('A', [0, 1.4, 0])} meaning="info" icon="⚠" text="Pisca e desliga" at={F('alerta') - 6} until={F('Terceiro') + 10} dx={-330} dy={-180} />
      <Callout anchor={screen('B', [0, 1.3, 0])} meaning="right" text="Pela esquerda" at={F('esquerda', 2)} until={F('Tá')} dx={60} dy={-200} />
      <Callout anchor={screen('RED', [0, 1.3, 0])} meaning="wrong" text="Furou a fila" at={F('emocionado') + 20} until={F('dirige') - 12} dx={-300} dy={-120} />
      <Callout anchor={screen('F1', [0, 1.3, 0])} meaning="wrong" text="Saiu do traçado" at={F('perder')} until={F('Quarto')} dx={-380} dy={-220} />
      <Callout anchor={screen('A', [0, 1.3, 0])} meaning="right" text="Fim da fila" at={F('fim')} until={F('Manda')} dx={60} dy={-170} />

      {/* Títulos, passos e carimbos */}
      <Title text="Gravar na estrada *tem regra*" kicker="Imperial 040" at={6} until={F('Regras') - 4} />
      <Title text="Gravação em *estrada*" kicker="Regras Imperial 040 · Vídeo 01" at={F('Regras')} until={F('Primeiro') - 4} />
      <StepBadge n={1} label="Comboio" at={F('Primeiro')} until={F('Segundo') - 3} />
      <Stamp text="Só em pista dupla" meaning="neutral" size={60} at={F('Só')} until={F('Segundo') - 3} />
      <StepBadge n={2} label="Quem grava" at={F('Segundo')} until={F('Terceiro') - 3} />
      <StepBadge n={3} label="Passagem" at={F('Terceiro')} until={F('Tá') - 3} />
      <Stamp text="Não fura a fila!" meaning="wrong" size={74} y={LAYOUT.titleY + 30} at={F('corta')} until={F('dirige') - 12} />
      <Stamp text="Olho na pista!" meaning="wrong" size={74} y={LAYOUT.titleY + 30} at={F('olho', 2)} until={F('Quarto') - 3} />
      <StepBadge n={4} label="Troca a fila" at={F('Quarto')} until={F('Manda') - 3} />
      <Stamp text="Respeita a fila" meaning="right" size={74} y={LAYOUT.titleY + 30} at={F('Manda')} />

      <Subtitles captions={CAPTIONS} />
      <BrandFooter />
      {showSafeArea ? <SafeAreaGuide /> : null}
    </AbsoluteFill>
  );
};

