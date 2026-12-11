import React from 'react';
import { useCurrentFrame } from 'remotion';
import { profile, heroStats } from '@/lib/content';
import { AGENTS, C, DISPLAY, MONO, ramp } from '../theme';
import { AgentCursor } from '../Cursors';
import { Block, SceneFrame } from './SceneFrame';

export const Hero: React.FC = () => {
  const f = useCurrentFrame();
  const type = (s: string, at: number, cps = 1.6) => s.slice(0, Math.max(0, Math.floor((f - at) * cps)));
  return (
    <SceneFrame index={1}>
      <Block at={8} x={24} y={20} w={756} h={30} color={C.line} label="nav" />
      <Block at={24} x={24} y={70} w={470} h={118} color={AGENTS['copy-editor']} label="headline">
        <div style={{ position: 'absolute', left: 14, top: 28, fontFamily: DISPLAY, fontSize: 40, fontWeight: 800, lineHeight: 1.05, color: C.paper }}>
          {type(profile.role, 30, 1.2)}
          <span style={{ color: C.acid }}>.</span>
        </div>
      </Block>
      <Block at={52} x={24} y={206} w={470} h={118} color={AGENTS['layout-stylist']} label="summary">
        <div style={{ position: 'absolute', left: 12, top: 28, right: 12, fontSize: 12, lineHeight: 1.4, color: C.paper, opacity: 0.8 }}>
          {type(profile.summary, 56, 2.4)}
        </div>
      </Block>
      {heroStats.map((s, i) => (
        <Block key={s.value} at={80 + i * 14} x={24 + i * 160} y={344} w={150} h={96} color={AGENTS['data-viz']} label={`stat ${i + 1}`}>
          <div style={{ position: 'absolute', left: 12, top: 34, fontFamily: DISPLAY, fontSize: 30, fontWeight: 800, color: C.acid }}>{s.value}</div>
        </Block>
      ))}
      <Block at={118} x={24} y={462} w={470} h={52} color={AGENTS.builder} label="ask-bar">
        <div style={{ position: 'absolute', left: 14, top: 22, fontFamily: MONO, fontSize: 12, color: C.mute }}>Ask about my work…</div>
      </Block>
      <Block at={40} x={520} y={70} w={260} h={444} color={C.line} label="portrait / 3D" fill="rgba(255,255,255,0.02)" />
      <AgentCursor agent="copy-editor" keys={[[0, 700, 20], [22, 120, 100], [90, 120, 100], [130, 640, 60]]} clicks={[24]} />
      <AgentCursor agent="layout-stylist" keys={[[10, 780, 300], [50, 200, 240], [100, 200, 240], [140, 700, 200]]} clicks={[52]} />
      <AgentCursor agent="data-viz" keys={[[20, 790, 500], [78, 100, 380], [108, 260, 380], [124, 420, 380], [160, 700, 420]]} clicks={[80, 94, 108]} />
      <AgentCursor agent="builder" keys={[[60, 790, 560], [116, 200, 480], [160, 640, 500]]} clicks={[118]} />
      <AgentCursor agent="a11y-reviewer" keys={[[120, 790, 40], [158, 400, 490], [176, 780, 540]]} clicks={[158]} />
    </SceneFrame>
  );
};
