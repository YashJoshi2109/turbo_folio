'use client';

import { useMemo, useRef, useState, KeyboardEvent } from 'react';
import { makeExplorerRuns, type SynRun } from '@/lib/lab-data';

type Key = 'id' | 'steps' | 'toolCalls' | 'errors' | 'latencyMs' | 'passed';
const COLS: { key: Key; label: string }[] = [
  { key: 'id', label: 'Run' },
  { key: 'steps', label: 'Steps' },
  { key: 'toolCalls', label: 'Tool calls' },
  { key: 'errors', label: 'Errors' },
  { key: 'latencyMs', label: 'Latency' },
  { key: 'passed', label: 'Checks' },
];

export default function TraceExplorer() {
  const runs = useMemo(() => makeExplorerRuns(60), []);
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: 'id', dir: 1 });
  const [onlyFailed, setOnlyFailed] = useState(false);
  const [sel, setSel] = useState<string>(runs[0].id);
  const tbody = useRef<HTMLTableSectionElement>(null);

  const rows = useMemo(() => {
    const r = runs.filter((x) => !onlyFailed || !x.passed);
    return [...r].sort((a, b) => {
      const av = a[sort.key], bv = b[sort.key];
      return (av < bv ? -1 : av > bv ? 1 : 0) * sort.dir;
    });
  }, [runs, sort, onlyFailed]);

  const failed = runs.filter((r) => !r.passed).length;
  const run: SynRun | undefined = runs.find((r) => r.id === sel);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const btns = Array.from(tbody.current?.querySelectorAll('button') ?? []) as HTMLButtonElement[];
    const i = btns.indexOf(e.currentTarget);
    btns[Math.max(0, Math.min(btns.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs uppercase tracking-wider text-mute" aria-live="polite">
          {rows.length} of {runs.length} synthetic runs shown &middot; {failed} with a failed check
        </p>
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3 font-mono text-xs uppercase tracking-wider">
          <input type="checkbox" checked={onlyFailed} onChange={(e) => setOnlyFailed(e.target.checked)} className="h-5 w-5 accent-[#d6ff3f]" />
          Only failed
        </label>
      </div>

      <div className="mt-3 max-h-[420px] overflow-auto rounded-lg border border-line" tabIndex={0} role="region" aria-label="Synthetic runs table, scrollable">
        <table className="w-full min-w-[560px] border-collapse text-left text-sm">
          <caption className="sr-only">Synthetic agent runs. Select a run id to see its spans below the table.</caption>
          <thead className="sticky top-0 bg-panel">
            <tr>
              {COLS.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'} className="border-b border-line p-0 font-mono text-[11px] uppercase tracking-wider text-mute">
                  <button
                    type="button"
                    onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key && s.dir === 1 ? -1 : 1 }))}
                    className="min-h-[44px] w-full px-3 text-left uppercase hover:text-acid"
                  >
                    {c.label} {sort.key === c.key ? (sort.dir === 1 ? '▲' : '▼') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={tbody}>
            {rows.map((r) => (
              <tr key={r.id} className={r.id === sel ? 'bg-line/60' : ''}>
                <td className="p-0">
                  <button type="button" onClick={() => setSel(r.id)} onKeyDown={onKey} aria-pressed={r.id === sel} className="min-h-[44px] px-3 font-mono text-xs text-acid underline">
                    {r.id}
                  </button>
                </td>
                <td className="px-3 font-mono">{r.steps}</td>
                <td className="px-3 font-mono">{r.toolCalls}</td>
                <td className="px-3 font-mono">{r.errors}</td>
                <td className="px-3 font-mono">{(r.latencyMs / 1000).toFixed(1)} s</td>
                <td className="px-3 font-mono text-xs">
                  {r.passed ? 'pass' : <span className="text-[#ff8a7a]">fail: {r.failedChecks.join(', ')}</span>}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={6} className="p-4 text-mute">No runs match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {run && (
        <div className="mt-6 rounded-lg border border-line bg-panel p-4" aria-live="polite">
          <h3 className="font-mono text-xs uppercase tracking-widest text-acid">Spans for {run.id} (synthetic)</h3>
          <ol className="mt-3 divide-y divide-line">
            {run.spans.map((sp, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="w-6 font-mono text-xs text-mute">{i + 1}</span>
                <span className="w-20 font-mono text-[11px] uppercase tracking-wider text-mute">{sp.kind}</span>
                <span className="flex-1">{sp.name}</span>
                <span className="font-mono text-xs text-mute">{sp.ms} ms</span>
                {sp.error && <span className="font-mono text-[11px] uppercase text-[#ff8a7a]">&times; {sp.error}</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
