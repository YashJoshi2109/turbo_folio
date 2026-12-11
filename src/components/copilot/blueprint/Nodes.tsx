import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Trace } from '@/lib/copilot/types';
import { C, DISPLAY, MONO, NODE, START, STAGE_ORDER, clamp01, nodeX } from './theme';

const fmtMs = (n: number) => (n < 1 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.round(n).toString());

export const StageCard: React.FC<{ index: number; trace: Trace | null }> = ({ index, trace }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const def = STAGE_ORDER[index];
  const stage = trace?.stages.find((s) => s.id === def.id);
  const start = START[def.id];
  const nextStart = START[STAGE_ORDER[index + 1]?.id] ?? start + 60;
  const idle = !trace;
  const on = !idle && frame >= start;
  const active = on && frame < nextStart;
  const pop = on ? spring({ frame: frame - start, fps, config: { damping: 16, stiffness: 140 } }) : 0;
  // idle: gentle sweeping highlight so the sheet feels alive
  const sweep = idle ? clamp01(1 - Math.abs(((frame / 12) % (STAGE_ORDER.length + 4)) - index) / 1.5) : 0;
  const border = active ? C.acid : on ? C.cyanDim : `rgba(111,211,255,${0.14 + sweep * 0.5})`;
  return (
    <div
      style={{
        position: 'absolute',
        left: nodeX(index),
        top: NODE.y + (on ? (1 - pop) * 8 : 0),
        width: NODE.w,
        height: NODE.h,
        boxSizing: 'border-box',
        padding: '8px 9px',
        background: active ? 'rgba(214,255,63,0.07)' : 'rgba(19,19,21,0.82)',
        border: `1px solid ${border}`,
        boxShadow: active ? '0 0 22px rgba(214,255,63,0.22)' : 'none',
        opacity: idle ? 0.55 + sweep * 0.45 : on ? 0.55 + 0.45 * pop : 0.35,
        overflow: 'hidden',
        fontFamily: MONO,
      }}
    >
      <div style={{ fontSize: 9, color: C.cyan, opacity: 0.8, letterSpacing: 1 }}>
        {String(index + 1).padStart(2, '0')} / {def.id.toUpperCase()}
      </div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 15, color: C.paper, marginTop: 3, lineHeight: 1.1 }}>
        {stage?.label ?? def.label}
      </div>
      <div style={{ fontSize: 8.5, color: C.acid, marginTop: 3, letterSpacing: 1 }}>
        AGENT:{(stage?.agent ?? def.agent).toUpperCase()}
      </div>
      <div
        style={{
          fontSize: 9,
          color: C.mute,
          marginTop: 5,
          lineHeight: 1.3,
          display: '-webkit-box',
          WebkitLineClamp: 4,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {on && stage ? stage.detail : '--'}
      </div>
      <div style={{ position: 'absolute', left: 9, bottom: 6, fontSize: 9, color: on ? C.paper : C.mute }}>
        {on && stage ? `${fmtMs(stage.realMs)} ms` : '-- ms'}
      </div>
    </div>
  );
};

/** Connector lines between cards plus travelling packets. */
export const Connectors: React.FC<{ trace: Trace | null }> = ({ trace }) => {
  const frame = useCurrentFrame();
  const cy = NODE.y + NODE.h / 2;
  const els: React.ReactNode[] = [];
  for (let i = 0; i < STAGE_ORDER.length - 1; i++) {
    const x1 = nodeX(i) + NODE.w;
    const x2 = nodeX(i + 1);
    const start = START[STAGE_ORDER[i + 1].id];
    const lit = !!trace && frame >= start - 14;
    els.push(
      <g key={i}>
        <line x1={x1} y1={cy} x2={x2} y2={cy} stroke={lit ? C.acid : C.cyan} strokeOpacity={lit ? 0.85 : 0.25} strokeDasharray="3 3" />
        <path d={`M${x2 - 5} ${cy - 3} L${x2} ${cy} L${x2 - 5} ${cy + 3}`} fill="none" stroke={lit ? C.acid : C.cyan} strokeOpacity={lit ? 0.9 : 0.3} />
      </g>,
    );
    let t: number | null = null;
    if (trace) {
      const p = (frame - (start - 16)) / 16;
      if (p >= 0 && p <= 1) t = p;
    } else {
      const p = ((frame + i * 9) % 54) / 54;
      t = p < 0.5 ? p * 2 : null;
    }
    if (t !== null) {
      const px = interpolate(t, [0, 1], [x1, x2]);
      els.push(<circle key={`p${i}`} cx={px} cy={cy} r={3.2} fill={C.acid} opacity={trace ? 1 : 0.6} />);
      els.push(<circle key={`g${i}`} cx={px} cy={cy} r={7} fill={C.acid} opacity={0.15} />);
    }
  }
  return <svg width={1280} height={720} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>{els}</svg>;
};
