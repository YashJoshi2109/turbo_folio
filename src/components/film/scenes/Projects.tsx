import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { projects } from '@/lib/projects';
import { AGENTS, C, DISPLAY, MONO, ramp } from '../theme';
import { AgentCursor } from '../Cursors';
import { SceneFrame } from './SceneFrame';

const HUES = [AGENTS.builder, AGENTS['layout-stylist'], AGENTS['motion-director'], AGENTS.evaluator, AGENTS['data-viz']];

export const Projects: React.FC = () => {
  const f = useCurrentFrame();
  const list = projects.slice(0, 5);
  const fan = interpolate(f, [20, 70], [0, 1], { easing: Easing.out(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const active = f < 90 ? 0 : f < 120 ? 1 : f < 150 ? 2 : 3;
  return (
    <SceneFrame index={4}>
      <div style={{ position: 'absolute', left: 24, top: 18, fontFamily: MONO, fontSize: 12, color: C.acid }}>PROJECTS · 3D STACK</div>
      <div style={{ position: 'absolute', left: 0, top: 50, width: 520, height: 480, perspective: 1100 }}>
        <div style={{ position: 'absolute', left: 150, top: 120, width: 230, height: 270, transformStyle: 'preserve-3d', transform: `rotateY(${-24 * fan}deg) rotateX(${8 * fan}deg)` }}>
          {list.map((p, i) => {
            const isActive = i === active;
            const z = (list.length - i) * 34 * fan;
            return (
              <div
                key={p.slug}
                style={{
                  position: 'absolute',
                  inset: 0,
                  border: `1.5px solid ${HUES[i]}`,
                  borderRadius: 10,
                  background: C.ink,
                  transform: `translateX(${i * 46 * fan}px) translateZ(${-i * 40 + z - 80}px) translateY(${isActive ? -18 : 0}px)`,
                  boxShadow: isActive ? `0 0 28px ${HUES[i]}55` : 'none',
                  padding: 16,
                  opacity: ramp(f, 4 + i * 4, 10),
                }}
              >
                <div style={{ fontFamily: MONO, fontSize: 11, color: HUES[i] }}>0{i + 1}</div>
                <div style={{ marginTop: 10, fontFamily: DISPLAY, fontSize: 24, fontWeight: 800, lineHeight: 1.05 }}>{p.title}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 540, top: 70, width: 240 }}>
        {list.map((p, i) => (
          <div
            key={p.slug}
            style={{
              fontFamily: MONO,
              fontSize: 13,
              padding: '12px 10px',
              borderBottom: `1px solid ${C.line}`,
              color: i === active ? C.acid : C.mute,
              opacity: ramp(f, 40 + i * 8, 10),
              background: i === active ? 'rgba(214,255,63,0.06)' : 'transparent',
            }}
          >
            0{i + 1} {p.title}
          </div>
        ))}
        <div style={{ marginTop: 18, fontFamily: MONO, fontSize: 11, color: C.mute, opacity: ramp(f, 90, 10) }}>auto-advance</div>
      </div>
      <AgentCursor agent="motion-director" keys={[[0, 780, 40], [24, 300, 250], [70, 360, 300], [110, 540, 180]]} clicks={[22, 72]} />
      <AgentCursor agent="builder" keys={[[50, 780, 480], [86, 600, 130], [118, 600, 190], [150, 600, 250]]} clicks={[90, 120, 150]} />
      <AgentCursor agent="layout-stylist" keys={[[100, 100, 520], [140, 300, 440]]} clicks={[140]} />
    </SceneFrame>
  );
};
