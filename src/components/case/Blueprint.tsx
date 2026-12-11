'use client';

import React, { useId, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import type { Blueprint as BP, BlueprintNode, NodeKind } from '@/lib/projects';

const ROW = 104;
const NODE_H = 64;

function kindStyle(kind: NodeKind, accent: string, on: boolean): React.CSSProperties {
  const base: React.CSSProperties =
    kind === 'ai' ? { background: accent, color: '#0b0b0c', border: `1px solid ${accent}` }
    : kind === 'code' ? { background: '#0b0b0c', color: '#ecebe4', border: '1px solid #ecebe4' }
    : kind === 'human' ? { background: '#0b0b0c', color: '#ecebe4', border: '1px dashed #ecebe4' }
    : { background: '#131315', color: '#ecebe4', border: '1px solid #3a3a40' };
  return on ? { ...base, boxShadow: `0 0 0 2px ${accent}` } : base;
}

const KINDS: [NodeKind, string][] = [['ai', 'AI'], ['code', 'Code'], ['human', 'Human'], ['data', 'Data']];

const CSS = `
@keyframes bpdash{to{stroke-dashoffset:-16}}
.bp-edge{stroke-dasharray:5 3}
.bp-on .bp-edge{animation:bpdash 1s linear infinite}
@media (prefers-reduced-motion:reduce){.bp-on .bp-edge{animation:none}}
`;

export default function Blueprint({ blueprint, accent, title }: { blueprint: BP; accent: string; title: string }) {
  const { lanes, nodes, edges, guardrails, failures } = blueprint;
  const [active, setActive] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const uid = useId();
  const n = nodes.length;
  const idx = new Map(nodes.map((x, i) => [x.id, i]));
  const laneOf = (x: BlueprintNode) => Math.max(0, lanes.indexOf(x.lane));
  const colW = 1000 / n;
  const nodeW = colW * 0.86;
  const H = lanes.length * ROW;
  const cx = (i: number) => (i + 0.5) * colW;
  const cy = (x: BlueprintNode) => laneOf(x) * ROW + ROW / 2;
  const byId = (id: string) => nodes.find((x) => x.id === id)!;
  const sel = nodes.find((x) => x.id === active) ?? null;
  const usedKinds = KINDS.filter(([k]) => nodes.some((x) => x.kind === k));

  const edgePaths = edges.map((e) => {
    const a = byId(e.from), b = byId(e.to);
    const x1 = cx(idx.get(a.id)!) + nodeW / 2, y1 = cy(a);
    const x2 = cx(idx.get(b.id)!) - nodeW / 2, y2 = cy(b);
    const mx = (x1 + x2) / 2;
    return { e, d: `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`, mx, my: (y1 + y2) / 2 };
  });

  const nodeBtn = (x: BlueprintNode, cls: string, style?: React.CSSProperties) => (
    <React.Fragment key={x.id}>
    <button
      type="button"
      onFocus={() => setActive(x.id)}
      onMouseEnter={() => setActive(x.id)}
      onClick={() => setActive(x.id)}
      aria-pressed={active === x.id}
      aria-label={`${x.label}. ${x.note}`}
      className={`${cls} text-left font-mono uppercase tracking-wider focus:outline-none focus-visible:ring-2 focus-visible:ring-acid focus-visible:ring-offset-2 focus-visible:ring-offset-ink`}
      style={{ ...kindStyle(x.kind, accent, active === x.id), ...style }}
    >
      {x.label}
    </button>
    </React.Fragment>
  );

  return (
    <figure ref={ref} className={`rounded-lg border border-line bg-panel p-4 md:p-6 ${inView ? 'bp-on' : ''}`}>
      <style>{CSS}</style>
      <figcaption className="kicker mb-5">Orchestration blueprint: {title}</figcaption>

      <ol className="sr-only">
        {edges.map((e, i) => (
          <li key={i}>{byId(e.from).label} to {byId(e.to).label}{e.label ? `, ${e.label}` : ''}</li>
        ))}
      </ol>

      {/* md+: swimlane */}
      <div className="hidden overflow-x-auto md:block">
        <div className="relative flex" style={{ minWidth: Math.max(760, n * 112) }}>
          <div className="w-24 shrink-0 lg:w-28">
            {lanes.map((l) => (
              <div key={l} className="flex items-center border-t border-line pr-2 font-mono text-[10px] uppercase tracking-wider text-mute first:border-t-0" style={{ height: ROW }}>
                {l}
              </div>
            ))}
          </div>
          <div className="relative min-w-0 flex-1" style={{ height: H }}>
            {lanes.map((l, i) => (
              <div key={l} aria-hidden="true" className="absolute inset-x-0 border-t border-line first:border-t-0" style={{ top: i * ROW, height: ROW, background: i % 2 ? 'transparent' : 'rgba(255,255,255,0.015)' }} />
            ))}
            <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <marker id={`${uid}-ah`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0 0L8 4L0 8z" fill={accent} />
                </marker>
              </defs>
              {edgePaths.map(({ e, d }, i) => (
                <path key={i} d={d} fill="none" stroke={accent} strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="bp-edge" markerEnd={`url(#${uid}-ah)`} opacity={active && active !== e.from && active !== e.to ? 0.25 : 0.9} />
              ))}
            </svg>
            {nodes.map((x, i) => (
              nodeBtn(x, 'absolute flex items-center justify-center px-2 text-center text-[10px] leading-tight lg:text-[11px] rounded-md', { left: `${(cx(i) - nodeW / 2) / 10}%`, width: `${nodeW / 10}%`, top: laneOf(x) * ROW + (ROW - NODE_H) / 2, height: NODE_H, minHeight: 44 })
            ))}
          </div>
        </div>
      </div>

      {/* mobile: stacked lanes */}
      <div className="space-y-3 md:hidden">
        {lanes.map((l) => {
          const inLane = nodes.filter((x) => x.lane === l);
          if (!inLane.length) return null;
          return (
            <section key={l} aria-label={`Lane: ${l}`} className="rounded-md border border-line bg-ink p-3">
              <h4 className="mb-3 font-mono text-[10px] uppercase tracking-wider text-mute">{l}</h4>
              <div className="flex flex-col gap-2">
                {inLane.map((x) => (
                  nodeBtn(x, 'flex min-h-[44px] items-center gap-3 rounded-md px-3 py-2 text-xs')
                ))}
              </div>
            </section>
          );
        })}
      </div>

        <div className="mt-5">
          <h4 className="mb-2 font-mono text-[10px] uppercase tracking-wider text-mute">Hand-offs</h4>
          <ol className="space-y-1 text-xs text-paper/80">
            {edges.map((e, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-mute">{String(i + 1).padStart(2, '0')}</span>
                <span>{byId(e.from).label} <span style={{ color: accent }}>→</span> {byId(e.to).label}{e.label ? <span className="text-mute"> ({e.label})</span> : null}</span>
              </li>
            ))}
          </ol>
        </div>

      <div aria-live="polite" className="mt-5 min-h-[3.5rem] rounded-md border border-line bg-ink p-4 text-sm">
        {sel ? (
          <p><span className="font-mono text-[11px] uppercase tracking-wider" style={{ color: accent }}>{sel.lane} · {sel.label}</span><br /><span className="text-paper/85">{sel.note}</span></p>
        ) : (
          <p className="text-mute">Hover, tap or focus a node to read its note.</p>
        )}
      </div>

      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 font-mono text-[11px] uppercase tracking-wider text-mute">
        {usedKinds.map(([k, l]) => (
          <li key={k} className="flex items-center gap-2">
            <span className="h-3 w-5 rounded-sm" style={kindStyle(k, accent, false)} /> {l}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <svg width="22" height="8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" stroke={accent} strokeWidth="1.5" strokeDasharray="5 3" /></svg> Hand-off
        </li>
      </ul>

      <div className="mt-6 grid gap-6 border-t border-line pt-6 md:grid-cols-2">
        <div>
          <h3 className="kicker mb-3" style={{ color: accent }}>Guardrails</h3>
          <ul className="space-y-2 text-sm leading-relaxed text-paper/85">
            {guardrails.map((g) => <li key={g} className="flex gap-2"><span aria-hidden="true" style={{ color: accent }}>+</span><span>{g}</span></li>)}
          </ul>
        </div>
        <div>
          <h3 className="kicker mb-3" style={{ color: accent }}>Failure handling and caveats</h3>
          <ul className="space-y-2 text-sm leading-relaxed text-paper/85">
            {failures.map((g) => <li key={g} className="flex gap-2"><span aria-hidden="true" style={{ color: accent }}>!</span><span>{g}</span></li>)}
          </ul>
        </div>
      </div>
      <p className="mt-6 text-xs text-mute">Architecture as described in the case study; illustrative layout.</p>
    </figure>
  );
}
