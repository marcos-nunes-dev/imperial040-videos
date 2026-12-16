// VITRINE: carro parado girando 360° — para conferir modelos de carro.
// Quadro 0 = de frente (3/4), 45 = lateral, 90 = traseira 3/4, 135 = outra lateral.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Background, GrainOverlay} from '../../components/2d/Background';
import {BrandFooter} from '../../components/2d/Overlays';
import {Scene3D} from '../../components/3d/Scene3D';
import {Car, type CarModel, type CarVariant} from '../../components/3d/Car';
import type {CarPose} from '../../lib/drive';
import type {CamState} from '../../lib/camera';

export const VITRINE_FRAMES = 180;

export const Vitrine: React.FC<{model?: CarModel; variant?: CarVariant; height?: number; distance?: number}> = ({
  model = {type: 'hatch'},
  variant = 'right',
  height = 1.6,
  distance = 12,
}) => {
  const frame = useCurrentFrame();
  const ang = THREE.MathUtils.degToRad(35 + (frame / VITRINE_FRAMES) * 360);
  const cam: CamState = {
    position: new THREE.Vector3(Math.sin(ang) * distance, height, Math.cos(ang) * distance),
    target: new THREE.Vector3(0, 0.65, 0),
    fov: 30,
    near: 0.5,
  };
  const pose: CarPose = {
    position: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    pitch: 0,
    roll: 0,
    steer: 0.25,
    wheelSpin: 0,
    speedKmh: 0,
    accel: 0,
    s: 0,
  };
  return (
    <AbsoluteFill>
      <Background />
      <Scene3D cam={cam} fog={false}>
        <Car pose={pose} variant={variant} model={model} />
      </Scene3D>
      <GrainOverlay />
      <BrandFooter />
    </AbsoluteFill>
  );
};
