import React from 'react';
import { Sequence } from 'remotion';
import { SCENES, SCENE_LEN } from './theme';
import { Plan } from './scenes/Plan';
import { Hero } from './scenes/Hero';
import { About } from './scenes/About';
import { Experience } from './scenes/Experience';
import { Projects } from './scenes/Projects';
import { Lab } from './scenes/Lab';
import { Copilot } from './scenes/Copilot';
import { Ship } from './scenes/Ship';

const COMPS = [Plan, Hero, About, Experience, Projects, Lab, Copilot, Ship];

/** Remotion composition `BuildFilm`: 1280x720 @30fps, 8 scenes of 180 frames. */
export const BuildFilm: React.FC = () => (
  <>
    {SCENES.map((s, i) => {
      const Comp = COMPS[i];
      return (
        <Sequence key={s.id} from={s.from} durationInFrames={SCENE_LEN} name={`${s.n} ${s.name}`}>
          <Comp />
        </Sequence>
      );
    })}
  </>
);
