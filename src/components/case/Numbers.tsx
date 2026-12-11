'use client';

import { useRef } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

type Num = { value: string; label: string };

/** Pure percentage like "96.4%" or ">75%". Returns null for anything else. */
function parsePct(v: string): { n: number; prefix: string } | null {
  const m = v.trim().match(/^([>≥<~]?)\s*(\d+(?:\.\d+)?)%$/);
  if (!m) return null;
  const n = parseFloat(m[2]);
  return n >= 0 && n <= 100 ? { n, prefix: m[1] } : null;
}

function Gauge({ n, prefix, value, label, accent, on, reduce }: { n: number; prefix: string; value: string; label: string; accent: string; on: boolean; reduce: boolean }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const shown = on || reduce ? n : 0;
  return (
    <li className="flex items-center gap-4 rounded-lg border border-line bg-panel p-4 md:p-5">
      <div className="relative h-24 w-24 shrink-0 md:h-28 md:w-28">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={r} fill="none" stroke="#26262a" strokeWidth="8" />
          <circle
            cx="50" cy="50" r={r} fill="none" stroke={accent} strokeWidth="8" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)}
            style={{ transition: reduce ? 'none' : 'stroke-dashoffset 1.1s cubic-bezier(.2,.7,.2,1)' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display text-lg font-extrabold md:text-xl">
          {prefix}{n}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-wider text-mute">{label}</p>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-mute/70">on a 0 to 100 scale</p>
        <span className="sr-only">{value}</span>
      </div>
    </li>
  );
}

export default function Numbers({ numbers, accent, source }: { numbers: Num[]; accent: string; source: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const reduce = !!useReducedMotion();
  const gauges = numbers.map((n) => ({ n, p: parsePct(n.value) })).filter((x) => x.p);
  const tiles = numbers.filter((n) => !parsePct(n.value));

  return (
    <div ref={ref}>
      {gauges.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {gauges.map(({ n, p }) => (
            <Gauge key={n.label} n={p!.n} prefix={p!.prefix} value={n.value} label={n.label} accent={accent} on={inView} reduce={reduce} />
          ))}
        </ul>
      )}
      {tiles.length > 0 && (
        <ul className={`grid grid-cols-2 gap-3 md:grid-cols-3 ${gauges.length ? 'mt-3' : ''}`}>
          {tiles.map((n) => (
            <li key={n.label} className="relative overflow-hidden rounded-lg border border-line bg-panel p-5 md:p-6">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px]" style={{ background: accent }} />
              <p className="display break-words text-3xl sm:text-4xl md:text-5xl" style={{ color: accent }}>{n.value}</p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-mute">{n.label}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-mute">{source}</p>
    </div>
  );
}
