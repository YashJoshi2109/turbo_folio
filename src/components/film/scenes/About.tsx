import React from 'react';
import { useCurrentFrame } from 'remotion';
import { profile, capabilities } from '@/lib/content';
import { AGENTS, C, DISPLAY, MONO, ramp } from '../theme';
import { AgentCursor } from '../Cursors';
import { Block, SceneFrame } from './SceneFrame';

export const About: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <SceneFrame index={2}>
      <div style={{ position: 'absolute', left: 24, top: 18, fontFamily: MONO, fontSize: 12, color: C.acid, opacity: ramp(f, 4) }}>ABOUT</div>
      <Block at={10} x={24} y={44} w={756} h={118} color={AGENTS['copy-editor']} label="about copy">
        <div style={{ position: 'absolute', left: 12, top: 26, right: 12, fontSize: 13, lineHeight: 1.45, color: C.paper, opacity: 0.85 }}>
          {profile.summary2.slice(0, Math.max(0, Math.floor((f - 16) * 4)))}
        </div>
      </Block>
      <div style={{ position: 'absolute', left: 24, top: 178, fontFamily: MONO, fontSize: 12, color: C.acid, opacity: ramp(f, 30) }}>WHAT I DO</div>
      {capabilities.map((c, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        return (
          <Block key={c.title} at={40 + i * 16} x={24 + col * 254} y={204 + row * 160} w={244} h={148} color={i % 2 ? AGENTS['layout-stylist'] : AGENTS['copy-editor']}>
            <div style={{ position: 'absolute', left: 12, top: 14, right: 12, fontFamily: DISPLAY, fontSize: 16, fontWeight: 700, lineHeight: 1.15 }}>{c.title}</div>
            <div style={{ position: 'absolute', left: 12, bottom: 12, fontFamily: MONO, fontSize: 10, color: C.mute }}>{c.tags.slice(0, 2).join(' · ')}</div>
          </Block>
        );
      })}
      <AgentCursor agent="copy-editor" keys={[[0, 760, 30], [14, 200, 90], [60, 300, 100], [100, 300, 230], [140, 600, 240]]} clicks={[16, 42, 74]} />
      <AgentCursor agent="layout-stylist" keys={[[30, 780, 500], [58, 80, 300], [90, 340, 300], [124, 600, 400], [160, 300, 470]]} clicks={[56, 88, 120, 136]} />
      <AgentCursor agent="motion-director" keys={[[90, 780, 100], [130, 500, 300], [170, 120, 450]]} clicks={[132]} />
    </SceneFrame>
  );
};
