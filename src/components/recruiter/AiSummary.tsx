'use client';
import { useEffect, useState } from 'react';
import type { MatchResult, ValuePlan } from '@/lib/recruiter/types';

export type AiResult = { summary: string; model?: string; tokens?: number };

/** Opt-in AI summary. Renders nothing unless the server says it is enabled. Never auto-calls. */
export default function AiSummary({ result: r, plan, value, onValue }: { result: MatchResult; plan: ValuePlan | null; value: AiResult | null; onValue: (v: AiResult) => void }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let live = true;
    fetch('/api/recruiter-summary').then((x) => (x.ok ? x.json() : null)).then((j) => { if (live && j?.enabled) setEnabled(true); }).catch(() => {});
    return () => { live = false; };
  }, []);

  const run = async () => {
    if (busy || value) return;
    setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/recruiter-summary', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          role: r.role.label, company: r.input.company, score: r.score.total, band: r.score.band,
          strengths: r.strengths.slice(0, 6), gaps: r.gaps.slice(0, 5),
          priorities: (plan?.priorities ?? []).slice(0, 6).map((p) => `${p.need} | ${p.fit} | ${p.proof}`),
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && typeof j.summary === 'string') {
        const t = j.tokens ?? ((j.inTokens ?? 0) + (j.outTokens ?? 0) || undefined);
        onValue({ summary: j.summary, model: j.model, tokens: typeof t === 'number' ? t : undefined });
      } else if (res.status === 429 || j.error === 'rate_limited') setMsg('Limit reached, try again later.');
      else if (j.error === 'budget_reached') setMsg('AI summaries are paused for now. The report above is complete.');
      else setHidden(true);
    } catch { setHidden(true); } finally { setBusy(false); }
  };

  if (!enabled || hidden) return null;
  return (
    <section aria-labelledby="rm-ai" className="border border-[#26262a] bg-[#131315] p-4 sm:p-5 min-w-0">
      <h3 id="rm-ai" className="mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#8d8d93]">AI executive summary</h3>
      {value ? (
        <div className="space-y-2">
          <p className="break-words text-[13px] leading-relaxed text-[#ecebe4]">{value.summary}</p>
          <p className="text-[11px] text-[#8d8d93]">AI-written from the report above{value.model ? ` · ${value.model}` : ''}{value.tokens ? ` · ${value.tokens} tokens` : ''}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <button type="button" onClick={run} disabled={busy} className="inline-flex min-h-[44px] items-center rounded-sm border border-[#26262a] px-3.5 font-mono text-[12px] text-[#ecebe4] hover:border-[#d6ff3f] hover:text-[#d6ff3f] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ff3f]">
            {busy ? 'Generating...' : 'Generate AI summary (optional · Claude Haiku, ~1 short call)'}
          </button>
          <p className="text-[11px] text-[#8d8d93]">Sends only the role, score and the report bullets, never the job text or link.</p>
          <p role="status" className="text-[12px] text-[#f0c14a]">{msg}</p>
        </div>
      )}
    </section>
  );
}
