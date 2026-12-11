import React from 'react';
import { useCurrentFrame } from 'remotion';
import { profile } from '@/lib/content';
import { AGENTS, AGENT_IDS, C, DISPLAY, MONO, ramp } from '../theme';
import { SceneFrame } from './SceneFrame';

const CHECKS: [string, string, keyof typeof AGENTS][] = [
  ['Viewport 390 px', 'test-runner', 'test-runner'],
  ['Viewport 768 px', 'a11y-reviewer', 'a11y-reviewer'],
  ['Viewport 1440 px', 'perf-profiler', 'perf-profiler'],
  ['Horizontal overflow: 0', 'red-team', 'red-team'],
  ['Console errors: 0', 'test-runner', 'test-runner'],
];

export const Ship: React.FC = () => {
  const f = useCurrentFrame();
  const shipped = ramp(f, 100, 14);
  return (
    <SceneFrame index={7}>
      <div style={{ position: 'absolute', left: 28, top: 22, width: 360, opacity: 1 - shipped * 0.0 }}>
        <div style={{ fontFamily: MONO, fontSize: 12, color: C.acid, marginBottom: 12 }}>QA</div>
        {CHECKS.map(([label, who, c], i) => {
          const done = f >= 14 + i * 14;
          return (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: `1px solid ${C.line}`, fontFamily: MONO, fontSize: 14 }}>
              <span style={{ width: 20, height: 20, borderRadius: 10, border: `2px solid ${done ? '#34d399' : C.line}`, background: done ? '#34d399' : 'transparent', color: C.ink, textAlign: 'center', fontSize: 12, lineHeight: '16px', fontWeight: 700 }}>
                {done ? '✓' : ''}
              </span>
              <span style={{ color: done ? C.paper : C.mute }}>{label}</span>
              <span style={{ marginLeft: 'auto', color: AGENTS[c], fontSize: 11 }}>{who}</span>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 420, top: 22, right: 24, opacity: ramp(f, 90, 14) }}>
        <div style={{ fontFamily: MONO, fontSize: 12, color: C.acid }}>SHIPPED</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 56, fontWeight: 800, lineHeight: 1, marginTop: 8, transform: `translateY(${(1 - shipped) * 16}px)` }}>
          {profile.name}
          <span style={{ color: C.acid }}>.</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 12, color: C.mute, marginTop: 8 }}>portfolio · {profile.role}</div>
      </div>
      <div style={{ position: 'absolute', left: 28, right: 24, top: 330 }}>
        <div style={{ fontFamily: MONO, fontSize: 12, color: C.mute, marginBottom: 10, opacity: ramp(f, 100) }}>12 AGENT ROLES</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {AGENT_IDS.map((a, i) => (
            <span key={a} style={{ fontFamily: MONO, fontSize: 13, color: AGENTS[a], border: `1.5px solid ${AGENTS[a]}`, borderRadius: 999, padding: '5px 12px', opacity: ramp(f, 104 + i * 4, 8) }}>
              {a}
            </span>
          ))}
        </div>
      </div>
    </SceneFrame>
  );
};
