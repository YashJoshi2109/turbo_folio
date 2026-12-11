import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { experience } from '@/lib/content';
import { AGENTS, C, DISPLAY, MONO, ramp } from '../theme';
import { AgentCursor } from '../Cursors';
import { SceneFrame } from './SceneFrame';

export const Experience: React.FC = () => {
  const f = useCurrentFrame();
  const roles = experience.slice(0, 3);
  const panelW = 640;
  const gap = 24;
  const x = interpolate(f, [30, 82, 96, 148], [0, -(panelW + gap), -(panelW + gap), -2 * (panelW + gap)], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const progress = ramp(f, 30, 118);
  return (
    <SceneFrame index={3}>
      <div style={{ position: 'absolute', left: 24, top: 18, fontFamily: MONO, fontSize: 12, color: C.acid }}>EXPERIENCE · PINNED, SCROLLS SIDEWAYS</div>
      <div style={{ position: 'absolute', left: 24, top: 60, transform: `translateX(${x}px)`, display: 'flex', gap }}>
        {roles.map((r, i) => (
          <div key={r.year} style={{ width: panelW, height: 400, border: `1.5px solid ${C.line}`, borderRadius: 10, padding: 24, position: 'relative', background: C.ink, opacity: ramp(f, 6 + i * 6, 12) }}>
            <span style={{ position: 'absolute', right: 20, top: 20, fontFamily: MONO, fontSize: 13, color: C.ink, background: AGENTS['layout-stylist'], padding: '3px 10px', borderRadius: 999, fontWeight: 700 }}>
              {r.year}
            </span>
            <div style={{ fontFamily: DISPLAY, fontSize: 64, fontWeight: 800, lineHeight: 0.95, color: 'transparent', WebkitTextStroke: `1.5px ${C.paper}` }}>{r.role}</div>
            <div style={{ marginTop: 18, fontFamily: MONO, fontSize: 15, color: C.acid }}>{r.org}</div>
            <div style={{ fontFamily: MONO, fontSize: 12, color: C.mute, marginTop: 4 }}>{r.period}</div>
            <div style={{ marginTop: 18, fontSize: 14, lineHeight: 1.45, color: C.paper, opacity: 0.8, maxWidth: 520 }}>{r.intro}</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 24, right: 24, bottom: 40, height: 4, background: C.line, borderRadius: 2 }}>
        <div style={{ width: `${progress * 100}%`, height: 4, background: C.acid, borderRadius: 2 }} />
      </div>
      <div style={{ position: 'absolute', left: 24, bottom: 16, fontFamily: MONO, fontSize: 11, color: C.mute }}>scroll progress</div>
      <AgentCursor agent="motion-director" keys={[[10, 780, 60], [30, 700, 480], [90, 700, 480], [150, 600, 470]]} clicks={[30]} />
      <AgentCursor agent="layout-stylist" keys={[[40, 780, 500], [66, 560, 80], [120, 560, 80], [150, 300, 130]]} clicks={[66, 120]} />
      <AgentCursor agent="a11y-reviewer" keys={[[110, 400, 540], [150, 120, 300]]} clicks={[150]} />
    </SceneFrame>
  );
};
