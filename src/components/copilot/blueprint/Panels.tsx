import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Trace } from '@/lib/copilot/types';
import { C, MONO, START, clamp01 } from './theme';

export const PANEL = {
  tokens: { x: 36, y: 232, w: 400, h: 170 },
  corpus: { x: 448, y: 232, w: 400, h: 170 },
  rerank: { x: 860, y: 232, w: 384, h: 170 },
  gen: { x: 36, y: 414, w: 560, h: 170 },
  cite: { x: 608, y: 414, w: 636, h: 170 },
};

type Box = { x: number; y: number; w: number; h: number };

const Panel: React.FC<{ box: Box; fig: string; title: string; start: number; idle: boolean; children?: React.ReactNode }> = ({
  box,
  fig,
  title,
  start,
  idle,
  children,
}) => {
  const frame = useCurrentFrame();
  const o = idle ? 0.4 : interpolate(frame, [start - 6, start + 8], [0.3, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div
      style={{
        position: 'absolute',
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        boxSizing: 'border-box',
        border: `1px solid ${C.cyanDim}`,
        background: 'rgba(19,19,21,0.6)',
        opacity: o,
        fontFamily: MONO,
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', left: 8, top: 6, fontSize: 9, color: C.cyan, letterSpacing: 1.2 }}>
        {fig} {title}
      </div>
      <div style={{ position: 'absolute', inset: 0, top: 22 }}>{children}</div>
    </div>
  );
};

const idleNote = (
  <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 10, color: C.mute }}>--</div>
);

/* ---------- tokenize ---------- */
const TokenPanel: React.FC<{ trace: Trace | null }> = ({ trace }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = START.tokenize;
  const toks = trace?.queryTokens ?? [];
  const MAX = 28;
  const shown = toks.slice(0, MAX);
  let x = 10;
  let y = 6;
  const pills = shown.map((t, i) => {
    const w = Math.min(120, 7 * t.length + 34);
    if (x + w > PANEL.tokens.w - 10) {
      x = 10;
      y += 28;
    }
    const left = x;
    const top = y;
    x += w + 6;
    const sc = frame >= s + i * 3 ? spring({ frame: frame - s - i * 3, fps, config: { damping: 11, stiffness: 180 } }) : 0;
    return (
      <div
        key={i}
        style={{
          position: 'absolute',
          left,
          top,
          width: w,
          height: 22,
          transform: `scale(${sc})`,
          opacity: sc > 0 ? 1 : 0,
          border: `1px solid ${C.acid}`,
          background: 'rgba(214,255,63,0.08)',
          color: C.paper,
          fontSize: 10.5,
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          padding: '0 6px',
          boxSizing: 'border-box',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{ color: C.acid, fontSize: 8.5 }}>{i}</span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{t}</span>
      </div>
    );
  });
  return (
    <Panel box={PANEL.tokens} fig="FIG. 02" title="TOKENIZE / QUERY TOKENS" start={s} idle={!trace}>
      {trace ? pills : idleNote}
      {trace && toks.length > MAX && frame >= s + MAX * 3 && (
        <div style={{ position: 'absolute', right: 10, bottom: 4, fontSize: 9, color: C.mute }}>+{toks.length - MAX} more</div>
      )}
    </Panel>
  );
};

/* ---------- retrieve ---------- */
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

const CorpusPanel: React.FC<{ trace: Trace | null }> = ({ trace }) => {
  const frame = useCurrentFrame();
  const s = START.retrieve;
  const total = trace?.chunksTotal ?? 0;
  const gridW = 236;
  const gridH = 140;
  const cell = total > 0 ? Math.max(3, Math.min(14, Math.floor(Math.sqrt((gridW * gridH) / total)) - 1)) : 8;
  const step = cell + 2;
  const cols = Math.max(1, Math.floor(gridW / step));
  const prog = clamp01((frame - s) / 24);
  const scanned = Math.round(total * prog);
  const retrieved = trace?.retrieved ?? [];
  const litAt = new Map<number, number>();
  retrieved.forEach((r, k) => {
    let idx = hash(r.id) % Math.max(total, 1);
    while (litAt.has(idx)) idx = (idx + 1) % Math.max(total, 1);
    litAt.set(idx, k);
  });
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < Math.min(total, scanned); i++) {
    const k = litAt.get(i);
    const lit = k !== undefined && frame >= s + 24 + k * 3;
    cells.push(
      <div
        key={i}
        style={{
          position: 'absolute',
          left: 10 + (i % cols) * step,
          top: 4 + Math.floor(i / cols) * step,
          width: cell,
          height: cell,
          background: lit ? C.acid : 'transparent',
          border: `1px solid ${lit ? C.acid : C.cyanDim}`,
          boxShadow: lit ? '0 0 8px rgba(214,255,63,0.7)' : 'none',
        }}
      />,
    );
  }
  const maxTf = Math.max(...retrieved.map((r) => r.tf), 1e-9);
  const bars = retrieved.slice(0, 8).map((r, k) => {
    const g = clamp01((frame - s - 28 - k * 3) / 14);
    const bh = (r.tf / maxTf) * 100 * g;
    return (
      <div key={r.id} style={{ position: 'absolute', left: 262 + k * 16, bottom: 24, width: 11, height: Math.max(1, bh), background: C.acid, opacity: 0.85 }}>
        <div style={{ position: 'absolute', bottom: -12, left: -2, fontSize: 7, color: C.mute }}>{k + 1}</div>
      </div>
    );
  });
  return (
    <Panel box={PANEL.corpus} fig="FIG. 03" title={trace ? `RETRIEVE / ${total} CHUNKS` : 'RETRIEVE / CORPUS'} start={s} idle={!trace}>
      {trace ? (
        <>
          {cells}
          {bars}
          <div style={{ position: 'absolute', left: 262, top: 2, fontSize: 8, color: C.mute }}>TF SCORE</div>
          {retrieved[0] && frame > s + 40 && (
            <div style={{ position: 'absolute', left: 262, top: 14, fontSize: 8, color: C.acid }}>max {maxTf.toFixed(2)}</div>
          )}
        </>
      ) : (
        idleNote
      )}
    </Panel>
  );
};

/* ---------- rerank ---------- */
const RerankPanel: React.FC<{ trace: Trace | null }> = ({ trace }) => {
  const frame = useCurrentFrame();
  const s = START.rerank;
  const rows = (trace?.retrieved ?? []).slice(0, 6);
  const byTf = [...rows].sort((a, b) => b.tf - a.tf);
  const maxTf = Math.max(...rows.map((r) => r.tf), 1e-9);
  const grow = clamp01((frame - s) / 16);
  const sort = clamp01((frame - s - 18) / 22);
  const RH = 22;
  return (
    <Panel box={PANEL.rerank} fig="FIG. 04" title="RERANK / TF vs FINAL" start={s} idle={!trace}>
      {trace ? (
        <>
          {rows.map((r, finalRank) => {
            const tfRank = byTf.indexOf(r);
            const y = 4 + interpolate(sort, [0, 1], [tfRank, finalRank]) * RH;
            const moved = tfRank !== finalRank;
            return (
              <div key={r.id} style={{ position: 'absolute', left: 8, top: y, width: PANEL.rerank.w - 16, height: RH - 3, fontSize: 8.5, color: C.paper }}>
                <div style={{ position: 'absolute', left: 0, top: 0, width: 150, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: C.mute }}>
                  {r.id}
                </div>
                <div style={{ position: 'absolute', left: 154, top: 1, height: 4, width: 150 * (r.tf / maxTf) * grow, background: C.cyan }} />
                <div style={{ position: 'absolute', left: 154, top: 8, height: 4, width: 150 * r.rerank * grow, background: C.acid }} />
                <div style={{ position: 'absolute', left: 310, top: 0, lineHeight: 1.15, color: C.cyan }}>
                  {r.tf.toFixed(2)}
                  <br />
                  <span style={{ color: C.acid }}>{r.rerank.toFixed(2)}</span>
                </div>
                {moved && sort > 0.9 && <div style={{ position: 'absolute', left: 350, top: 2, color: C.acid }}>{tfRank > finalRank ? '↑' : '↓'}</div>}
              </div>
            );
          })}
          <div style={{ position: 'absolute', left: 8, bottom: 3, fontSize: 8, color: C.mute }}>
            <span style={{ color: C.cyan }}>-- tf</span> &nbsp; <span style={{ color: C.acid }}>-- rerank</span>
          </div>
        </>
      ) : (
        idleNote
      )}
    </Panel>
  );
};

/* ---------- generate ---------- */
export const genProgress = (frame: number, n: number) => {
  const p = clamp01((frame - START.generate) / (START.cite - START.generate - 8));
  return Math.round(p * n);
};

export const plainAnswer = (toks: string[], n: number) => {
  const hasWs = toks.some((t) => /\s/.test(t));
  return toks
    .slice(0, n)
    .join(hasWs ? '' : ' ')
    .replace(/\*\*/g, '')
    .replace(/\s*\n+\s*/g, ' / ');
};

const GenPanel: React.FC<{ trace: Trace | null }> = ({ trace }) => {
  const frame = useCurrentFrame();
  const s = START.generate;
  const toks = trace?.answerTokens ?? [];
  const n = genProgress(frame, toks.length);
  const full = plainAnswer(toks, n);
  const text = full.length > 190 ? '…' + full.slice(-190) : full;
  const gen = trace?.stages.find((x) => x.id === 'generate');
  const tps = gen && gen.ms > 0 ? toks.length / (gen.ms / 1000) : 0;
  const pct = toks.length ? n / toks.length : 0;
  const caret = Math.floor(frame / 8) % 2 === 0;
  return (
    <Panel box={PANEL.gen} fig="FIG. 05" title="GENERATE / STREAM" start={s} idle={!trace}>
      {trace ? (
        <>
          <div style={{ position: 'absolute', left: 12, top: 4, right: 12, height: 80, fontSize: 12.5, lineHeight: '19px', color: C.paper, overflow: 'hidden' }}>
            {frame >= s ? text : ''}
            {frame >= s && n < toks.length && caret ? <span style={{ color: C.acid }}>▌</span> : null}
          </div>
          <div style={{ position: 'absolute', left: 12, right: 12, top: 94, height: 4, background: C.line }}>
            <div style={{ width: `${pct * 100}%`, height: '100%', background: C.acid }} />
          </div>
          <div style={{ position: 'absolute', left: 12, top: 104, fontSize: 11, color: C.paper }}>
            <span style={{ color: C.acid, fontSize: 20 }}>{n}</span> / {toks.length} tokens
          </div>
          <div style={{ position: 'absolute', right: 12, top: 108, fontSize: 10, color: C.mute }}>
            {frame >= s && tps > 0 ? `${tps.toFixed(1)} tok/s` : '-- tok/s'}
          </div>
        </>
      ) : (
        idleNote
      )}
    </Panel>
  );
};

/* ---------- cite ---------- */
const CitePanel: React.FC<{ trace: Trace | null }> = ({ trace }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = START.cite;
  const cites = (trace?.citations ?? []).slice(0, 6);
  const n = Math.max(cites.length, 1);
  const colW = Math.min(150, (PANEL.cite.w - 24) / n);
  const x0 = 12;
  return (
    <Panel box={PANEL.cite} fig="FIG. 06" title="CITE / GROUNDING" start={s} idle={!trace}>
      {trace ? (
        <>
          <svg width={PANEL.cite.w} height={PANEL.cite.h} style={{ position: 'absolute', left: 0, top: -22 }}>
            {cites.map((c, i) => {
              const cx = x0 + i * colW + (colW - 8) / 2;
              const g = clamp01((frame - s - 8 - i * 5) / 16);
              const len = 56;
              return (
                <line key={c.n} x1={cx} y1={66} x2={cx} y2={122} stroke={C.acid} strokeWidth={1} strokeDasharray="4 3" strokeDashoffset={len * (1 - g)} opacity={g > 0 ? 0.9 : 0} pathLength={len} />
              );
            })}
          </svg>
          {cites.map((c, i) => {
            const chunk = trace.retrieved.find((r) => r.id === c.chunkId);
            const sc = frame >= s + i * 5 ? spring({ frame: frame - s - i * 5, fps, config: { damping: 12 } }) : 0;
            const left = x0 + i * colW;
            return (
              <React.Fragment key={c.n}>
                <div
                  style={{
                    position: 'absolute',
                    left,
                    top: 10,
                    width: colW - 8,
                    height: 24,
                    transform: `scale(${sc})`,
                    border: `1px solid ${C.acid}`,
                    background: 'rgba(214,255,63,0.1)',
                    color: C.acid,
                    fontSize: 12,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  [{c.n}]
                </div>
                <div
                  style={{
                    position: 'absolute',
                    left,
                    top: 100,
                    width: colW - 8,
                    height: 44,
                    boxSizing: 'border-box',
                    padding: '4px 5px',
                    border: `1px solid ${C.cyanDim}`,
                    fontSize: 8,
                    lineHeight: 1.25,
                    color: C.paper,
                    overflow: 'hidden',
                    opacity: clamp01((frame - s - 14 - i * 5) / 8),
                  }}
                >
                  {c.source}
                  <div style={{ color: C.mute }}>
                    {c.chunkId}
                    {chunk ? ` · ${chunk.tokens}t` : ''}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
          {cites.length === 0 && (
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 10, color: C.mute }}>
              {frame >= s ? 'NO CITATIONS (ungrounded)' : '--'}
            </div>
          )}
        </>
      ) : (
        idleNote
      )}
    </Panel>
  );
};

export const Panels: React.FC<{ trace: Trace | null }> = ({ trace }) => (
  <>
    <TokenPanel trace={trace} />
    <CorpusPanel trace={trace} />
    <RerankPanel trace={trace} />
    <GenPanel trace={trace} />
    <CitePanel trace={trace} />
  </>
);
