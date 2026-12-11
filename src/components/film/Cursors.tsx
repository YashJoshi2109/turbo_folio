import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { AGENTS, MONO, type AgentId } from './theme';

export type Key = [frame: number, x: number, y: number];

const pos = (keys: Key[], f: number) => {
  if (f <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i][0]) {
      const [f0, x0, y0] = keys[i - 1];
      const [f1, x1, y1] = keys[i];
      const t = interpolate(f, [f0, f1], [0, 1], { easing: Easing.inOut(Easing.cubic) });
      return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t };
    }
  }
  const k = keys[keys.length - 1];
  return { x: k[1], y: k[2] };
};

/** A coloured agent cursor following keyframes (stage coordinates). Ripples on each `clicks` frame. */
export const AgentCursor: React.FC<{ agent: AgentId; keys: Key[]; clicks?: number[]; hideAfter?: number }> = ({
  agent,
  keys,
  clicks = [],
  hideAfter,
}) => {
  const f = useCurrentFrame();
  const color = AGENTS[agent];
  const { x, y } = pos(keys, f);
  const opacity = interpolate(f, [keys[0][0] - 8, keys[0][0]], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) *
    (hideAfter ? interpolate(f, [hideAfter, hideAfter + 10], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1);
  const ripple = clicks.map((c) => f - c).find((d) => d >= 0 && d < 14);
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity, pointerEvents: 'none', zIndex: 20 }}>
      {ripple !== undefined && (
        <div
          style={{
            position: 'absolute',
            left: -14 - ripple,
            top: -14 - ripple,
            width: 28 + ripple * 2,
            height: 28 + ripple * 2,
            borderRadius: '50%',
            border: `2px solid ${color}`,
            opacity: 1 - ripple / 14,
          }}
        />
      )}
      <svg width={22} height={26} viewBox="0 0 22 26" style={{ position: 'absolute', left: -2, top: -2 }}>
        <path d="M2 2 L2 20 L7 15 L11 24 L14 22.5 L10 14 L17 14 Z" fill={color} stroke="#0b0b0c" strokeWidth={1.5} strokeLinejoin="round" />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 16,
          top: 20,
          whiteSpace: 'nowrap',
          background: color,
          color: '#0b0b0c',
          fontFamily: MONO,
          fontSize: 11,
          fontWeight: 700,
          padding: '2px 7px',
          borderRadius: 4,
        }}
      >
        {agent}
      </div>
    </div>
  );
};
