import React from 'react';
import {Composition} from 'remotion';
import {VIDEO} from './brand/theme';
import {DemoSetup} from './videos/demo-setup/Video';
import {META as DEMO} from './videos/demo-setup/roteiro';
import {Vitrine, VITRINE_FRAMES} from './videos/vitrine/Video';
import './brand/fonts';

// Cada vídeo novo ganha uma <Composition> aqui.
export const RemotionRoot: React.FC = () => (
  <>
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
