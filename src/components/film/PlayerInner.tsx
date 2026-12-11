'use client';

import { Player, type PlayerRef } from '@remotion/player';
import type { MutableRefObject } from 'react';
import { BuildFilm } from './BuildFilm';
import { DURATION, FPS, H, W } from './theme';

/** Loaded client-only by BuildFilmPlayer; `innerRef` is a plain prop because next/dynamic does not forward refs. */
export default function PlayerInner({ innerRef, autoPlay }: { innerRef: MutableRefObject<PlayerRef | null>; autoPlay: boolean }) {
  return (
    <Player
      ref={innerRef}
      component={BuildFilm}
      durationInFrames={DURATION}
      compositionWidth={W}
      compositionHeight={H}
      fps={FPS}
      controls
      loop
      clickToPlay
      spaceKeyToPlayOrPause
      autoPlay={autoPlay}
      style={{ width: '100%', aspectRatio: '16 / 9' }}
    />
  );
}
