import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { C, DISPLAY, MONO, SCENES, SCENE_LEN, STAGE } from '../theme';
import { CounterBar, LogPanel } from '../LogPanel';

/** Common chrome for every scene: chip, stage box, log panel, counters, honesty caption. */
export const SceneFrame: React.FC<{ index: number; children: React.ReactNode }> = ({ index, children }) => {
  const f = useCurrentFrame();
  const s = SCENES[index];
  const fade = interpolate(f, [0, 8, SCENE_LEN - 8, SCENE_LEN], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: C.ink, color: C.paper, fontFamily: DISPLAY, opacity: fade }}>
      <div
        style={{
          position: 'absolute',
          left: 32,
          top: 22,
          fontFamily: MONO,
          fontSize: 13,
          letterSpacing: 2,
          color: C.ink,
          background: C.acid,
          padding: '5px 12px',
          borderRadius: 999,
          fontWeight: 700,
        }}
      >
        SCENE {String(s.n).padStart(2, '0')} · {s.name.toUpperCase()}
      </div>
      <div style={{ position: 'absolute', right: 32, top: 26, fontFamily: MONO, fontSize: 12, color: C.mute }}>
        Visualisation of the build workflow. Real session steps: /build-trace
      </div>
      <div
        style={{
          position: 'absolute',
          left: STAGE.x,
          top: STAGE.y,
          width: STAGE.w,
          height: STAGE.h,
          background: C.panel,
          border: `1px solid ${C.line}`,
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
      <LogPanel sceneIndex={index} />
      <CounterBar sceneIndex={index} />
    </AbsoluteFill>
  );
};

/** Wireframe block that fades/slides in at frame `at`. */
export const Block: React.FC<{
  at: number;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  label?: string;
  fill?: string;
  children?: React.ReactNode;
  radius?: number;
}> = ({ at, x, y, w, h, color = C.mute, label, fill = 'transparent', children, radius = 6 }) => {
  const f = useCurrentFrame();
  const a = interpolate(f, [at, at + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const placed = f >= at;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y + (1 - a) * 14,
        width: w,
        height: h,
        opacity: a,
        border: `1.5px ${placed ? 'solid' : 'dashed'} ${color}`,
        background: fill,
        borderRadius: radius,
        overflow: 'hidden',
      }}
    >
      {label && (
        <span style={{ position: 'absolute', left: 8, top: 6, fontFamily: MONO, fontSize: 11, color }}>{label}</span>
      )}
      {children}
    </div>
  );
};
