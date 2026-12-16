import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import * as THREE from 'three';
import {Background, GrainOverlay} from '../../components/2d/Background';
import {Title, StepBadge, Stamp} from '../../components/2d/Texts';
import {Callout, Subtitles, BrandFooter, DrivePanel, SafeAreaGuide} from '../../components/2d/Overlays';
import {Scene3D} from '../../components/3d/Scene3D';
import {TrackScene} from '../../components/3d/Track';
import {Car} from '../../components/3d/Car';
import {RacingLine, GroundRing, ForceArrow} from '../../components/3d/Markers';
import {simulateDrive, poseAt, carLocalToWorld} from '../../lib/drive';
import {cameraAt, projectToScreen} from '../../lib/camera';
import {CAPTIONS, CUES, DRIVE_RIGHT, DRIVE_WRONG, LINE_RIGHT, LINE_WRONG, SHOTS, TRACK} from './roteiro';

export const DemoSetup: React.FC<{showSafeArea?: boolean}> = ({showSafeArea = false}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const right = useMemo(() => simulateDrive(DRIVE_RIGHT, fps, durationInFrames), [fps, durationInFrames]);
  const wrong = useMemo(() => simulateDrive(DRIVE_WRONG, fps, durationInFrames), [fps, durationInFrames]);
  const cars = {right, wrong};
  const cam = cameraAt(SHOTS, frame, cars);
  const pR = poseAt(right, frame);
  const pW = poseAt(wrong, frame);

  const apex = TRACK.pointAt(0.6, 3.6);
  const lineProgress = interpolate(frame, [0, 60], [0, 1], {extrapolateRight: 'clamp'});
  const anchorRight = projectToScreen(cam, carLocalToWorld(pR, [0, 1.5, 0]));
  const weightT = interpolate(frame, [CUES.step.at, CUES.step.at + 15], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill>
      <Background />
      <Scene3D cam={cam}>
        <TrackScene track={TRACK} />
        <RacingLine line={LINE_WRONG} meaning="wrong" progress={lineProgress} width={0.4} />
        <RacingLine line={LINE_RIGHT} meaning="right" progress={lineProgress} />
        <GroundRing position={apex} t={interpolate(frame, [CUES.ring.at, CUES.ring.at + 12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
        <Car pose={pW} variant="wrong" />
        <Car pose={pR} variant="right" />
        {frame >= CUES.step.at && frame < CUES.step.until ? (
          <ForceArrow
            from={carLocalToWorld(pR, [0, 2.6, 1.2])}
            to={carLocalToWorld(pR, [0, 1.6, 1.2])}
            t={weightT}
          />
        ) : null}
      </Scene3D>
      <GrainOverlay />
      <Title text="Frear *antes* da curva é o jeito" kicker="Técnica de pista · Imperial 040" at={CUES.title.at} until={CUES.title.until} />
      <StepBadge n={1} label="Freio" at={CUES.step.at} until={CUES.step.until} />
      <Callout anchor={anchorRight} text="Em linha reta" meaning="right" at={CUES.calloutRight.at} until={CUES.calloutRight.until} />
      <Stamp text="Rodou!" meaning="wrong" at={CUES.stamp.at} until={CUES.stamp.until} />
      <DrivePanel at={CUES.panel.at} steerDeg={pR.steer * 180} steerLabel="VOLANTE ABRINDO" throttle={interpolate(frame, [CUES.panel.at, CUES.panel.at + 50], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
      <Subtitles captions={CAPTIONS} />
      <BrandFooter />
      {showSafeArea ? <SafeAreaGuide /> : null}
    </AbsoluteFill>
  );
};
