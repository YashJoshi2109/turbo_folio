import React from 'react';
import { useCurrentFrame } from 'remotion';
import { AGENTS, C, DISPLAY, MONO, ramp } from '../theme';
import { AgentCursor } from '../Cursors';
import { SceneFrame } from './SceneFrame';

const STAGES = [
  ['Input', 'router'],
  ['Guard', 'verifier'],
  ['Intent', 'router'],
  ['Tokenize', 'retriever'],
  ['Embed', 'retriever'],
  ['Retrieve', 'retriever'],
  ['Rerank', 'ranker'],
  ['Plan', 'writer'],
  ['Generate', 'writer'],
  ['Cite', 'verifier'],
] as const;
const QUESTION = 'why should we hire him';
const ANSWER = 'Production ML and GenAI work across analytics, forecasting and agent evaluation [1][2]. The portfolio shows the evidence per project [3].';

export const Copilot: React.FC = () => {
  const f = useCurrentFrame();
  const typed = QUESTION.slice(0, Math.max(0, Math.floor((f - 20) * 0.7)));
  const stageAt = (i: number) => 52 + i * 8;
  const ans = ANSWER.slice(0, Math.max(0, Math.floor((f - 138) * 2.6)));
  return (
    <SceneFrame index={6}>
      <div style={{ position: 'absolute', left: 80, top: 14, width: 644, height: 524, border: `1.5px solid ${C.mute}`, borderRadius: 14, background: C.ink, opacity: ramp(f, 2, 14), transform: `scale(${0.96 + 0.04 * ramp(f, 2, 14)})` }}>
        <div style={{ padding: '12px 18px', borderBottom: `1px solid ${C.line}`, fontFamily: MONO, fontSize: 12, color: C.mute }}>COPILOT</div>
        <div style={{ margin: 18, padding: '12px 16px', border: `1px solid ${AGENTS.builder}`, borderRadius: 8, fontFamily: MONO, fontSize: 15, color: C.paper }}>
          {typed}
          {f < 60 && <span style={{ color: C.acid }}>|</span>}
        </div>
        <div style={{ margin: '0 18px', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {STAGES.map(([label, agent], i) => {
            const on = f >= stageAt(i);
            const a = ramp(f, stageAt(i), 8);
            return (
              <div key={label} style={{ height: 66, borderRadius: 8, border: `1.5px solid ${on ? C.acid : C.line}`, background: on ? `rgba(214,255,63,${0.05 + 0.08 * a})` : 'transparent', padding: 8, fontFamily: MONO }}>
                <div style={{ fontSize: 10, color: C.mute }}>{String(i + 1).padStart(2, '0')}</div>
                <div style={{ fontSize: 13, color: on ? C.acid : C.mute, marginTop: 2 }}>{label}</div>
                <div style={{ fontSize: 10, color: on ? C.paper : C.line, marginTop: 2 }}>{agent}</div>
              </div>
            );
          })}
        </div>
        <div style={{ margin: '12px 18px 0', fontFamily: MONO, fontSize: 11, color: C.mute, opacity: ramp(f, 100) }}>
          router, decomposer, retriever (BM25 + vector, RRF), reranker, critic, writer, verifier
        </div>
        <div style={{ margin: '14px 18px', padding: 16, minHeight: 130, borderRadius: 8, background: C.panel, fontFamily: DISPLAY, fontSize: 16, lineHeight: 1.4, color: C.paper, opacity: ramp(f, 134, 8) }}>
          {ans}
        </div>
      </div>
      <AgentCursor agent="builder" keys={[[0, 780, 20], [14, 420, 80], [60, 420, 80], [110, 700, 300]]} clicks={[16]} />
      <AgentCursor agent="evaluator" keys={[[50, 780, 500], [80, 300, 180], [130, 560, 180], [170, 400, 330]]} clicks={[84, 134]} />
      <AgentCursor agent="red-team" keys={[[100, 780, 40], [120, 220, 170], [160, 700, 520]]} clicks={[122]} />
    </SceneFrame>
  );
};
