import React from 'react';
import {Composition} from 'remotion';
import {VIDEO} from './brand/theme';
import {DemoSetup} from './videos/demo-setup/Video';
import {META as DEMO} from './videos/demo-setup/roteiro';
import {Vitrine, VITRINE_FRAMES} from './videos/vitrine/Video';
import {Regras01Estrada} from './videos/regras-01-estrada/Video';
import {META as R01, DURATION_FRAMES as R01_FRAMES} from './videos/regras-01-estrada/roteiro';
import './brand/fonts';

// Cada vídeo novo ganha uma <Composition> aqui.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id={R01.id}
      component={Regras01Estrada}
      durationInFrames={R01_FRAMES}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{showSafeArea: false}}
    />
    <Composition
      id={DEMO.id}
      component={DemoSetup}
      durationInFrames={Math.round(DEMO.durationSec * VIDEO.fps)}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{showSafeArea: false}}
    />
    <Composition
      id="Vitrine"
      component={Vitrine}
      durationInFrames={VITRINE_FRAMES}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
      defaultProps={{model: {type: 'hatch' as const}, variant: 'right' as const, height: 1.6, distance: 12}}
    />
  </>
);
