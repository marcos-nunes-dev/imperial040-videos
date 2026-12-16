// Palco 3D: canvas transparente (o fundo grunge aparece por trás), câmera e neblina.
import React, {useLayoutEffect} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {COLORS, FOG, VIDEO} from '../../brand/theme';
import type {CamState} from '../../lib/camera';

const CameraRig: React.FC<{cam: CamState}> = ({cam}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.copy(cam.position);
    camera.fov = cam.fov;
    camera.near = cam.near;
    camera.far = 400;
    camera.lookAt(cam.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  });
  return null;
};

export const Scene3D: React.FC<{cam: CamState; children: React.ReactNode; fog?: boolean}> = ({cam, children, fog = true}) => (
  <ThreeCanvas
    width={VIDEO.width}
    height={VIDEO.height}
    style={{position: 'absolute', inset: 0}}
    dpr={1}
    gl={{antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'}}
    linear
    flat
    camera={{fov: cam.fov, near: 0.1, far: 400, position: cam.position.toArray()}}
  >
    <CameraRig cam={cam} />
    {fog ? <fog attach="fog" args={[COLORS.bg, FOG.near, FOG.far]} /> : null}
    {children}
  </ThreeCanvas>
);
