import React from 'react';
import { useCurrentFrame } from 'remotion';
import { AGENTS, C, DISPLAY, MONO, ramp, type AgentId } from '../theme';
import { SceneFrame } from './SceneFrame';

const TARGETS: AgentId[] = ['researcher', 'builder', 'layout-stylist', 'copy-editor', 'motion-director', 'data-viz', 'evaluator'];
const OX = 250;
const OY = 276;
const TX = 560;
const ty = (i: number) => 50 + i * 70;

export const Plan: React.FC = () => {
  const f = useCurrentFrame();
  const doc = ramp(f, 0, 14);
  const orch = ramp(f, 18, 14);
  return (
    <SceneFrame index={0}>
      <svg width={804} height={552} style={{ position: 'absolute', inset: 0 }}>
        {TARGETS.map((a, i) => {
          const p = ramp(f, 40 + i * 14, 18);
          return (
            <path
              key={a}
              d={`M ${OX + 70} ${OY} C ${OX + 200} ${OY}, ${TX - 130} ${ty(i) + 24}, ${TX} ${ty(i) + 24}`}
              fill="none"
              stroke={AGENTS[a]}
              strokeWidth={2}
              strokeDasharray="400"
              strokeDashoffset={400 * (1 - p)}
              opacity={0.9}
            />
          );
        })}
        <path d={`M 150 ${OY} L ${OX - 70} ${OY}`} stroke={C.acid} strokeWidth={2} strokeDasharray="120" strokeDashoffset={120 * (1 - ramp(f, 14, 12))} />
      </svg>
      <div style={{ position: 'absolute', left: 36, top: OY - 60, width: 114, height: 120, border: `1.5px solid ${C.mute}`, borderRadius: 6, opacity: doc, padding: 10, fontFamily: MONO, fontSize: 11, color: C.mute }}>
        <div style={{ color: C.paper, marginBottom: 8 }}>résumé.pdf</div>
        {[80, 60, 90, 50, 70].map((w, i) => (
          <div key={i} style={{ height: 5, width: `${w}%`, background: C.line, marginBottom: 7 }} />
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: OX - 70,
          top: OY - 38,
          width: 140,
          height: 76,
          border: `2px solid ${AGENTS.orchestrator}`,
          borderRadius: 10,
          opacity: orch,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: MONO,
          fontSize: 14,
          color: AGENTS.orchestrator,
          background: 'rgba(214,255,63,0.07)',
        }}
      >
        orchestrator
      </div>
      {TARGETS.map((a, i) => {
        const p = ramp(f, 54 + i * 14, 10);
        return (
          <div
            key={a}
            style={{
              position: 'absolute',
              left: TX,
              top: ty(i),
              width: 200,
              height: 48,
              border: `1.5px solid ${AGENTS[a]}`,
              borderRadius: 8,
              opacity: p,
              transform: `translateX(${(1 - p) * 20}px)`,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingLeft: 14,
              fontFamily: MONO,
              fontSize: 14,
              color: AGENTS[a],
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: 4, background: AGENTS[a] }} />
            {a}
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 36, bottom: 28, fontFamily: DISPLAY, fontSize: 30, fontWeight: 800, opacity: ramp(f, 120, 14) }}>
        1 orchestrator, <span style={{ color: C.acid }}>7</span> agents fanned out
      </div>
    </SceneFrame>
  );
};
