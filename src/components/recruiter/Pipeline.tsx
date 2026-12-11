'use client';
import { useEffect, useState } from 'react';
import type { MatchResult } from '@/lib/recruiter/types';

export type SafetyItem = { id: string; label: string; ok: boolean; detail: string; ms: number };
export type Stage = { id: 'safety' | 'fetch' | 'extract'; ms: number; note: string };
export type LinkInfo = {
  host?: string; title?: string; chars?: number;
  safety: SafetyItem[]; stages: Stage[];
  raw: unknown[];
};
export type StepStatus = 'done' | 'active' | 'pending' | 'fail';
export type Step = { key: string; label: string; status: StepStatus; ms?: number; note?: string; rows?: SafetyItem[]; rowsShown?: number };

export const GATE_IDS = ['scheme', 'credentials', 'port', 'host', 'dns', 'ip-range'];
export const FETCH_IDS = ['redirects', 'tls', 'content-type', 'size', 'login-wall'];
export const AGENT_LABEL: Record<string, string> = {
  parser: 'Parse', 'skill-extractor': 'Skills', 'role-classifier': 'Role', 'seniority-reader': 'Seniority',
  retriever: 'Retrieve (RAG)', matcher: 'Match', critic: 'Critic', scorer: 'Score', writer: 'Report',
};
export const ALL_LABELS = ['Safety gate', 'Fetch', 'Extract', ...Object.values(AGENT_LABEL)];

const ICON = { done: '✓', active: '›', pending: '·', fail: '✗' } as const;
const COLOR = { done: 'text-[#d6ff3f]', active: 'text-[#ecebe4]', pending: 'text-[#8d8d93]', fail: 'text-[#ff6b5e]' } as const;
const fmt = (n: number) => `${n.toFixed(n < 10 ? 1 : 0)} ms`;

/** Continuous workflow: chip diagram, progress bar and detailed vertical stepper. */
export function Stepper({ steps, total }: { steps: Step[]; total: number }) {
  const done = steps.filter((s) => s.status === 'done').length;
  const pct = Math.round((done / total) * 100);
  return (
    <div className="space-y-4">
      <div className="h-1 bg-[#26262a]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Overall progress">
        <div className="h-full bg-[#d6ff3f] transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
      </div>
      <ol className="flex flex-wrap gap-1 text-[10px]" aria-hidden="true">
        {ALL_LABELS.map((l, i) => {
          const s = steps[i]?.status ?? 'pending';
          return (
            <li key={l} className="flex items-center gap-1">
              <span className={`border px-1.5 py-0.5 ${s === 'done' ? 'border-[#d6ff3f]/50 text-[#d6ff3f]' : s === 'fail' ? 'border-[#ff6b5e]/60 text-[#ff6b5e]' : s === 'active' ? 'border-[#ecebe4] text-[#ecebe4]' : 'border-[#26262a] text-[#8d8d93]'}`}>{l}</span>
              {i < ALL_LABELS.length - 1 && <span className="text-[#26262a]">→</span>}
            </li>
          );
        })}
      </ol>
      <ol className="space-y-2" aria-live="polite" aria-label="Workflow steps">
        {steps.map((s, i) => (
          <li key={s.key} className={`border p-3 font-mono text-[12px] ${s.status === 'fail' ? 'border-[#ff6b5e]/50' : 'border-[#26262a]'} ${s.status === 'pending' ? 'opacity-40' : ''}`}>
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 w-4 text-center ${COLOR[s.status]}`} aria-hidden="true">{ICON[s.status]}</span>
              <span className="min-w-0 flex-1">
                <span className="text-[#8d8d93]">{i + 1}.</span> <span className="text-[#ecebe4]">{s.label}</span>
                {s.note && s.status !== 'pending' && <span className="mt-0.5 block break-words text-[#8d8d93]">{s.note}</span>}
              </span>
              <span className="shrink-0 tabular-nums text-[#8d8d93]">{s.status === 'done' && s.ms != null ? fmt(s.ms) : ''}</span>
              <span className="sr-only">{s.status === 'done' ? 'done' : s.status === 'active' ? 'running' : s.status === 'fail' ? 'failed' : 'pending'}</span>
            </div>
            {s.rows && s.rows.length > 0 && (
              <ul className="mt-2 space-y-1 border-l border-[#26262a] pl-3">
                {s.rows.slice(0, s.rowsShown ?? s.rows.length).map((r) => (
                  <li key={r.id} className="flex items-start gap-2 text-[11px]">
                    <span className={r.ok ? 'text-[#d6ff3f]' : 'text-[#ff6b5e]'} aria-hidden="true">{r.ok ? '✓' : '✗'}</span>
                    <span className="sr-only">{r.ok ? 'passed' : 'failed'}</span>
                    <span className="min-w-0 flex-1 break-words"><span className="text-[#ecebe4]">{r.label}</span> <span className="text-[#8d8d93]">{r.detail}</span></span>
                    <span className="shrink-0 tabular-nums text-[#8d8d93]">{fmt(r.ms)}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function RawReport({ raw }: { raw: unknown[] }) {
  if (!raw.length) return null;
  return (
    <details className="border border-[#26262a] p-3 text-[11px]">
      <summary className="cursor-pointer text-[#8d8d93] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">Raw safety report (JSON)</summary>
      <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words text-[#8d8d93]">{JSON.stringify(raw, null, 2)}</pre>
    </details>
  );
}

export function linkSteps(l: LinkInfo): Step[] {
  const st = (id: Stage['id']) => l.stages.find((s) => s.id === id);
  return [
    { key: 'gate', label: 'Safety gate', status: 'done', ms: st('safety')?.ms, note: st('safety')?.note, rows: l.safety.filter((s) => GATE_IDS.includes(s.id)) },
    { key: 'fetch', label: 'Fetch', status: 'done', ms: st('fetch')?.ms, note: st('fetch')?.note, rows: l.safety.filter((s) => FETCH_IDS.includes(s.id)) },
    { key: 'extract', label: 'Extract', status: 'done', ms: st('extract')?.ms, note: `${(l.chars ?? 0).toLocaleString()} chars${l.title ? ` · ${l.title}` : ''}${l.host ? ` · ${l.host}` : ''}` },
  ];
}

/** RAG agent stage, optionally preceded by completed link steps. */
export default function Pipeline({ agents, totalMs, reduced, onDone, link }: { agents: MatchResult['agents']; totalMs: number; reduced: boolean; onDone: () => void; link?: LinkInfo | null }) {
  const [shown, setShown] = useState(reduced ? agents.length : 0);
  const [skip, setSkip] = useState(false);

  useEffect(() => {
    if (reduced || skip) { setShown(agents.length); const t = setTimeout(onDone, reduced ? 0 : 150); return () => clearTimeout(t); }
    if (shown >= agents.length) { const t = setTimeout(onDone, 350); return () => clearTimeout(t); }
    const raw = agents.reduce((a, x) => a + Math.max(x.ms, 1), 0) || 1;
    const scale = Math.min(1, 2100 / raw);
    const d = Math.min(450, Math.max(120, Math.max(agents[shown].ms, 1) * scale + 120));
    const t = setTimeout(() => setShown((s) => s + 1), d);
    return () => clearTimeout(t);
  }, [shown, skip, reduced, agents, onDone]);

  const pre = link ? linkSteps(link) : [];
  const steps: Step[] = [
    ...pre,
    ...agents.map((a, i): Step => ({
      key: a.agent, label: `${AGENT_LABEL[a.agent] ?? a.agent} (${a.agent})`, ms: a.ms, note: `${a.role}. ${a.note}`,
      status: i < shown ? 'done' : i === shown ? 'active' : 'pending',
    })),
  ];
  const total = link ? pre.length + agents.length : agents.length;
  return (
    <section aria-labelledby="rm-pipe-h" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 id="rm-pipe-h" className="font-mono text-[13px] uppercase tracking-wide text-[#ecebe4]">Running workflow</h3>
        <button type="button" onClick={() => setSkip(true)} className="min-h-[44px] px-2 font-mono text-[12px] text-[#8d8d93] underline hover:text-[#ecebe4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">Skip</button>
      </div>
      <Stepper steps={steps} total={total} />
      {link && <RawReport raw={link.raw} />}
      <p className="font-mono text-[11px] text-[#8d8d93]">Measured compute: {totalMs.toFixed(0)} ms (animation paced for readability).</p>
    </section>
  );
}
