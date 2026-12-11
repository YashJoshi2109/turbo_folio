import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import type { Trace } from '@/lib/copilot/types';
import { Grid } from './Grid';
import { Connectors, StageCard } from './Nodes';
import { Panels, genProgress } from './Panels';
import { C, DISPLAY, MONO, STAGE_ORDER, START, clamp01 } from './theme';

const Readout: React.FC<{ label: string; value: string; hot?: boolean }> = ({ label, value, hot }) => (
  <div style={{ flex: 1, padding: '8px 12px', borderRight: `1px solid ${C.cyanDim}`, minWidth: 0 }}>
    <div style={{ fontSize: 8.5, color: C.mute, letterSpacing: 1.2 }}>{label}</div>
    <div style={{ fontSize: 22, fontFamily: DISPLAY, fontWeight: 800, color: hot ? C.acid : C.paper, marginTop: 4, whiteSpace: 'nowrap' }}>{value}</div>
  </div>
);

export const PipelineComp: React.FC<{ trace: Trace | null }> = ({ trace }) => {
  const frame = useCurrentFrame();
  const idle = !trace;
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin(frame / 14));

  let readouts: { label: string; value: string; hot?: boolean }[];
  if (trace) {
    const tokP = clamp01((frame - START.tokenize) / 20);
    const scanP = clamp01((frame - START.retrieve) / 24);
    const gen = genProgress(frame, trace.answerTokens.length);
    const gens = trace.stages.find((s) => s.id === 'generate');
    const tps = gens && gens.ms > 0 && frame >= START.generate ? (trace.answerTokens.length / (gens.ms / 1000)).toFixed(1) : '--';
    readouts = [
      { label: 'QUERY TOKENS', value: frame >= START.tokenize ? String(Math.round(trace.queryTokens.length * tokP)) : '--' },
      { label: 'CHUNKS SCANNED', value: frame >= START.retrieve ? `${Math.round(trace.chunksTotal * scanP)}/${trace.chunksTotal}` : '--' },
      { label: 'TOP-K', value: frame >= START.retrieve + 24 ? String(trace.retrieved.length) : '--' },
      { label: 'ANSWER TOKENS', value: frame >= START.generate ? `${gen}/${trace.answerTokens.length}` : '--', hot: frame >= START.generate && frame < START.cite },
      { label: 'TOK/S', value: tps },
      { label: 'GROUNDED', value: frame >= START.plan ? (trace.grounded ? 'YES' : 'NO') : '--', hot: frame >= START.plan && trace.grounded },
      { label: 'TOTAL MS', value: frame >= START.cite ? trace.totalMs.toFixed(trace.totalMs < 100 ? 1 : 0) : '--', hot: frame >= START.cite },
    ];
  } else {
    readouts = ['QUERY TOKENS', 'CHUNKS SCANNED', 'TOP-K', 'ANSWER TOKENS', 'TOK/S', 'GROUNDED', 'TOTAL MS'].map((label) => ({ label, value: '--' }));
  }

  const q = trace?.query ?? '';
  return (
    <AbsoluteFill style={{ background: C.ink, fontFamily: MONO, color: C.paper }}>
      <Grid />
      {/* title block */}
      <div style={{ position: 'absolute', left: 36, top: 28, right: 36, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ fontSize: 11, letterSpacing: 2, color: C.cyan }}>
          FIG. 01 <span style={{ color: C.paper }}>RAG ANSWER PIPELINE</span> <span style={{ color: C.mute }}>/ ELEVATION A-A</span>
        </div>
        <div style={{ fontSize: 11, color: idle ? C.acid : C.paper, opacity: idle ? pulse : 1, maxWidth: 640, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {idle ? 'AWAITING QUERY' : <>QUERY <span style={{ color: C.acid }}>&quot;{q}&quot;</span></>}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 36, top: 56, width: 1208, height: 1, background: C.cyanDim }} />
      <div style={{ position: 'absolute', left: 36, top: 60, fontSize: 8, color: C.mute, letterSpacing: 1 }}>
        {STAGE_ORDER.length} STAGES · SCALE NTS · ALL VALUES MEASURED FROM TRACE
      </div>

      <Connectors trace={trace} />
      {STAGE_ORDER.map((_, i) => (
        <StageCard key={i} index={i} trace={trace} />
      ))}
      <Panels trace={trace} />

      {idle && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 300,
            textAlign: 'center',
            fontFamily: DISPLAY,
            fontWeight: 900,
            fontSize: 44,
            letterSpacing: 6,
            color: C.acid,
            opacity: pulse * 0.9,
            textShadow: '0 0 24px rgba(214,255,63,0.35)',
            pointerEvents: 'none',
          }}
        >
          AWAITING QUERY
        </div>
      )}

      {/* readouts */}
      <div style={{ position: 'absolute', left: 36, top: 598, width: 1208, height: 66, display: 'flex', border: `1px solid ${C.cyanDim}`, background: 'rgba(19,19,21,0.75)' }}>
        {readouts.map((r) => (
          <Readout key={r.label} {...r} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export default PipelineComp;
