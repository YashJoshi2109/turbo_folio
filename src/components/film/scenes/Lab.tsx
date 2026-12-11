import React from 'react';
import { useCurrentFrame } from 'remotion';
import { traceRoles, traceSteps } from '@/lib/trace';
import { C, MONO, ramp } from '../theme';
import { AgentCursor } from '../Cursors';
import { Block, SceneFrame } from './SceneFrame';

export const Lab: React.FC = () => {
  const f = useCurrentFrame();
  const counts = traceRoles.map((r) => ({ r, n: traceSteps.filter((s) => s.roles.includes(r.id)).length }));
  const max = Math.max(...counts.map((c) => c.n));
  const rows = traceSteps.slice(0, 7);
  return (
    <SceneFrame index={5}>
      <div style={{ position: 'absolute', left: 24, top: 16, fontFamily: MONO, fontSize: 12, color: C.acid }}>LAB · STEPS PER ROLE</div>
      {counts.map(({ r, n }, i) => (
        <div key={r.id} style={{ position: 'absolute', left: 24, top: 44 + i * 38, width: 756, height: 28, opacity: ramp(f, 12 + i * 8, 10) }}>
          <span style={{ position: 'absolute', left: 0, top: 6, width: 170, fontFamily: MONO, fontSize: 12, color: C.mute }}>{r.label}</span>
          <div style={{ position: 'absolute', left: 180, top: 4, height: 20, width: (n / max) * 520 * ramp(f, 20 + i * 8, 24), background: r.color, borderRadius: 3 }} />
          <span style={{ position: 'absolute', left: 190 + (n / max) * 520 * ramp(f, 20 + i * 8, 24), top: 6, fontFamily: MONO, fontSize: 12, color: C.paper }}>{n}</span>
        </div>
      ))}
      <div style={{ position: 'absolute', left: 24, top: 288, fontFamily: MONO, fontSize: 12, color: C.acid, opacity: ramp(f, 70) }}>TRACE TABLE</div>
      <Block at={70} x={24} y={312} w={756} h={226} color={C.line}>
        {rows.map((s, i) => (
          <div key={s.n} style={{ position: 'absolute', left: 0, right: 0, top: 6 + i * 30, height: 28, opacity: ramp(f, 80 + i * 9, 8), borderBottom: `1px solid ${C.line}`, fontFamily: MONO, fontSize: 12, display: 'flex', gap: 14, padding: '6px 12px', whiteSpace: 'nowrap', overflow: 'hidden' }}>
            <span style={{ color: C.mute }}>{s.n}</span>
            <span style={{ color: traceRoles.find((r) => r.id === s.roles[0])?.color }}>{s.roles[0]}</span>
            <span style={{ color: C.paper, opacity: 0.85, overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.action}</span>
          </div>
        ))}
      </Block>
      <AgentCursor agent="data-viz" keys={[[0, 780, 30], [16, 300, 60], [90, 500, 190], [130, 420, 330]]} clicks={[18, 40, 70, 92]} />
      <AgentCursor agent="evaluator" keys={[[50, 780, 520], [84, 400, 360], [140, 120, 500], [170, 700, 480]]} clicks={[86, 118, 150]} />
    </SceneFrame>
  );
};
