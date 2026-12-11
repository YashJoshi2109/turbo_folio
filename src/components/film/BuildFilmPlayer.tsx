'use client';

import dynamic from 'next/dynamic';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { PlayerRef } from '@remotion/player';
import { DURATION, SCENES } from './theme';

const Player = dynamic(() => import('./PlayerInner'), {
  ssr: false,
  loading: () => <div style={{ width: '100%', aspectRatio: '16 / 9', background: '#0b0b0c' }} />,
});

export type BuildFilmHandle = { seekToScene: (index: number) => void };

const BuildFilmPlayer = forwardRef<BuildFilmHandle, { showSceneList?: boolean }>(function BuildFilmPlayer({ showSceneList = false }, ref) {
  const playerRef = useRef<PlayerRef | null>(null);
  const [reduced, setReduced] = useState<boolean | null>(null); // unknown until mounted; Player renders after, so autoPlay is right from the start
  const [scene, setScene] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const seek = (i: number) => {
    const p = playerRef.current;
    if (!p) return;
    p.seekTo(SCENES[i].from + 1);
    p.play();
    setScene(i);
  };
  useImperativeHandle(ref, () => ({ seekToScene: seek }));

  useEffect(() => {
    const t = setInterval(() => {
      const p = playerRef.current;
      if (p) setScene(Math.min(SCENES.length - 1, Math.floor(p.getCurrentFrame() / (DURATION / SCENES.length))));
    }, 250);
    return () => clearInterval(t);
  }, []);

  return (
    <div>
      <div
        role="group"
        aria-label="Film: a multi-agent team builds this portfolio, component by component. A visualisation, not a recording."
        className="w-full overflow-hidden border border-line bg-ink"
      >
        {reduced === null ? (
          <div style={{ width: '100%', aspectRatio: '16 / 9', background: '#0b0b0c' }} />
        ) : (
          <Player innerRef={playerRef} autoPlay={!reduced} />
        )}
      </div>
      <p className="mt-3 font-mono text-xs text-mute">
        Visualisation of the build workflow. Real session steps:{' '}
        <a href="/build-trace" className="text-acid underline">
          /build-trace
        </a>
      </p>
      {showSceneList && (
        <ol className="mt-6 grid gap-2 sm:grid-cols-2">
          {SCENES.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => seek(i)}
                aria-current={scene === i ? 'true' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg border px-4 py-3 text-left ${scene === i ? 'border-acid bg-panel' : 'border-line bg-panel/60'} hover:border-acid`}
              >
                <span className="font-mono text-xs text-acid">{String(s.n).padStart(2, '0')}</span>
                <span>
                  <span className="block font-display text-base font-bold">{s.name}</span>
                  <span className="block text-sm text-mute">{s.blurb}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
});

export default BuildFilmPlayer;
