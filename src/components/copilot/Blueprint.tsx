'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState, type ComponentType } from 'react';
import type { Trace } from '@/lib/copilot/types';
import { DURATION, FPS, H, STAGE_ORDER, W } from './blueprint/theme';
import { PipelineComp } from './blueprint/PipelineComp';

const Player = dynamic(() => import('@remotion/player').then((m) => m.Player as unknown as ComponentType<any>), {
  ssr: false,
  loading: () => <div style={{ width: '100%', aspectRatio: '16 / 9', background: '#0b0b0c' }} />,
});

type Phase = 'idle' | 'running' | 'done';

export default function Blueprint({ trace, phase }: { trace: Trace | null; phase: Phase }) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const animating = !reduced && (!trace || phase === 'running');
  const holdEnd = !!trace && (reduced || phase !== 'running');
  const key = `${trace ? trace.query : 'idle'}-${animating ? 'a' : 'h'}-${holdEnd ? 'e' : 's'}`;

  return (
    <div
      role="group"
      aria-label="Blueprint animation of the retrieval and answer pipeline for this query"
      className="w-full overflow-hidden border border-line bg-ink"
    >
      <div style={{ width: '100%', aspectRatio: '16 / 9' }}>
        <Player
          key={key}
          component={PipelineComp}
          inputProps={{ trace }}
          durationInFrames={DURATION}
          compositionWidth={W}
          compositionHeight={H}
          fps={FPS}
          controls={false}
          autoPlay={animating}
          loop={animating}
          initialFrame={holdEnd ? DURATION - 1 : 0}
          clickToPlay={false}
          acknowledgeRemotionLicense
          style={{ width: '100%', aspectRatio: '16 / 9' }}
        />
      </div>
      <ol className="sr-only">
        {STAGE_ORDER.map((d) => {
          const s = trace?.stages.find((x) => x.id === d.id);
          return (
            <li key={d.id}>
              {s?.label ?? d.label}: {s ? `${s.detail} (${s.agent}, ${s.realMs.toFixed(2)} ms)` : 'awaiting query'}
            </li>
          );
        })}
      </ol>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-line p-3 font-mono text-[10px] text-mute sm:hidden" aria-hidden="true">
        {STAGE_ORDER.map((d) => {
          const s = trace?.stages.find((x) => x.id === d.id);
          return (
            <li key={d.id} className="truncate">
              <span className="text-acid">{s?.label ?? d.label}</span> {s ? s.detail : '--'}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
