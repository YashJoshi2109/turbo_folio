'use client';

import { useId, useMemo, useState } from 'react';
import { makeGateRuns } from '@/lib/lab-data';

const DEFAULTS = { comp: 92, p95: 5, err: 3 };

function Slider({ label, unit, value, min, max, step, onChange }: { label: string; unit: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex justify-between font-mono text-xs uppercase tracking-wider">
        <span>{label}</span>
        <output htmlFor={id} className="text-acid">{value.toFixed(step < 1 ? 1 : 0)}{unit}</output>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 h-11 w-full cursor-pointer accent-[#d6ff3f]" />
    </div>
  );
}

export default function GateSimulator() {
  const runs = useMemo(() => makeGateRuns(200), []);
  const [t, setT] = useState(DEFAULTS);

  const r = useMemo(() => {
    const fails = { comp: 0, p95: 0, err: 0 };
    let blocked = 0;
    for (const x of runs) {
      const a = x.completion < t.comp, b = x.p95s > t.p95, c = x.toolErrPct > t.err;
      if (a) fails.comp++;
      if (b) fails.p95++;
      if (c) fails.err++;
      if (a || b || c) blocked++;
    }
    return { fails, blocked };
  }, [runs, t]);

  const checks = [
    { k: 'comp' as const, l: 'Task completion below minimum' },
    { k: 'p95' as const, l: 'P95 latency above maximum' },
    { k: 'err' as const, l: 'Tool-error rate above maximum' },
  ];
  const top = Math.max(...checks.map((c) => r.fails[c.k]));
  const worst = checks.filter((c) => r.fails[c.k] === top && top > 0);

  return (
    <div className="rounded-2xl border border-line bg-panel p-5 md:p-6">
      <p className="font-mono text-xs uppercase tracking-widest text-acid">Synthetic, illustrative, not production data</p>
      <p className="mt-2 text-sm text-mute">
        200 imaginary release candidates drawn from a seeded random generator. Each has a task completion rate, a P95 latency and a tool-error rate. Move the sliders and watch the gate re-score them.
      </p>
      <div className="mt-6 grid gap-x-8 gap-y-2 md:grid-cols-3">
        <Slider label="Min task completion" unit="%" value={t.comp} min={80} max={99} step={0.5} onChange={(v) => setT({ ...t, comp: v })} />
        <Slider label="Max P95 latency" unit=" s" value={t.p95} min={2} max={8} step={0.1} onChange={(v) => setT({ ...t, p95: v })} />
        <Slider label="Max tool-error rate" unit="%" value={t.err} min={0} max={8} step={0.1} onChange={(v) => setT({ ...t, err: v })} />
      </div>
      <button type="button" onClick={() => setT(DEFAULTS)} className="btn mt-4 min-h-[44px]">Reset thresholds</button>

      <div className="mt-8" aria-live="polite">
        <p className="font-display text-4xl font-extrabold uppercase">
          <span className="text-acid">{r.blocked}</span> of {runs.length} blocked
          <span className="ml-3 text-lg text-mute">{runs.length - r.blocked} would ship</span>
        </p>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div className="bg-acid" style={{ width: `${((runs.length - r.blocked) / runs.length) * 100}%` }} />
        </div>
        <p className="mt-4 text-sm text-paper/80">
          {worst.length
            ? `Blocks the most: ${worst.map((w) => w.l.toLowerCase()).join(' and ')}.`
            : 'No check blocks anything at these thresholds.'}{' '}
          <span className="text-mute">A candidate can fail more than one check, so the counts below can add up to more than the blocked total.</span>
        </p>
        <ul className="mt-4 space-y-3">
          {checks.map((c) => (
            <li key={c.k}>
              <div className="flex justify-between font-mono text-[11px] uppercase tracking-wider">
                <span className="text-mute">{c.l}</span>
                <span>{r.fails[c.k]}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-line" aria-hidden="true">
                <div className="h-2 rounded-full bg-paper/80" style={{ width: `${(r.fails[c.k] / runs.length) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
