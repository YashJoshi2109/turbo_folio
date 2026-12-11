'use client';
import Link from 'next/link';
import type { ValuePlan as VP } from '@/lib/recruiter/types';
import { LEVEL_COLOR } from './charts/Donut';

const ICON = { strong: '✓', partial: '◐', gap: '✕' } as const;
const TEXT = { strong: 'Strong', partial: 'Partial', gap: 'Gap' } as const;
const card = 'border border-[#26262a] bg-[#131315] p-4 sm:p-5 min-w-0';
const h4 = 'mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8d8d93]';
const lnk = 'text-[#d6ff3f] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]';

export default function ValuePlan({ plan }: { plan: VP }) {
  return (
    <section aria-labelledby="rm-vp" className="space-y-4 border border-[#d6ff3f]/30 bg-[#0f100c] p-4 sm:p-5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#d6ff3f]">Value plan</p>
        <h3 id="rm-vp" className="mt-1 text-[16px] font-bold leading-snug text-[#ecebe4] sm:text-[18px]">{plan.headline}</h3>
      </div>

      <div className={card}>
        <h4 className={h4}>Priorities: what the role needs vs what he has done</h4>
        {plan.priorities.length === 0 ? <p className="text-[12px] text-[#8d8d93]">No clear priorities could be extracted from this input. Paste a fuller job description for a sharper plan.</p> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {plan.priorities.map((p, i) => (
              <li key={i} className="min-w-0 border border-[#26262a] p-3 text-[12px] leading-relaxed">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="min-w-0 break-words font-bold text-[#ecebe4]">{p.need}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] font-bold" style={{ color: LEVEL_COLOR[p.fit], borderColor: `${LEVEL_COLOR[p.fit]}66` }}>
                    <span aria-hidden="true">{ICON[p.fit]}</span>{TEXT[p.fit]}
                  </span>
                </div>
                <p className="mt-1.5 break-words text-[#8d8d93]">{p.proof}</p>
                {p.slug && <Link href={`/projects/${p.slug}`} className={`mt-1.5 inline-block text-[11px] ${lnk}`}>Case study →</Link>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={card}>
        <h4 className={h4}>First 90 days</h4>
        {plan.firstNinety.length === 0 ? <p className="text-[12px] text-[#8d8d93]">Not enough matched skills to sketch a grounded plan.</p> : (
          <ol className="grid gap-4 md:grid-flow-col md:auto-cols-fr md:gap-0">
            {plan.firstNinety.map((s, i) => (
              <li key={i} className="relative min-w-0 border-l border-[#26262a] pl-4 md:border-l-0 md:border-t md:pl-0 md:pr-4 md:pt-4">
                <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-[#d6ff3f] md:-top-[5px] md:left-0" aria-hidden="true" />
                <p className="font-mono text-[11px] font-bold text-[#d6ff3f]">{s.when}</p>
                <p className="mt-0.5 break-words text-[13px] font-bold text-[#ecebe4]">{s.title}</p>
                <p className="mt-1 break-words text-[12px] leading-relaxed text-[#8d8d93]">{s.detail}</p>
                {s.basedOn.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1" aria-label="Based on">
                    {s.basedOn.map((b) => <li key={b} className="rounded-sm border border-[#26262a] px-1.5 py-0.5 text-[10px] text-[#8d8d93]">{b}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      {plan.workHeCouldOwn.length > 0 && (
        <div className={card}>
          <h4 className={h4}>Work he could own</h4>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {plan.workHeCouldOwn.map((w, i) => (
              <li key={i} className="min-w-0 border border-[#26262a] p-3 text-[12px] leading-relaxed">
                <p className="break-words font-bold text-[#ecebe4]">{w.title}</p>
                <p className="mt-1 break-words text-[#8d8d93]">{w.why}</p>
                {w.evidenceSlug && <Link href={`/projects/${w.evidenceSlug}`} className={`mt-1.5 inline-block text-[11px] ${lnk}`}>Evidence →</Link>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <h4 className={h4}>Strengths he brings</h4>
          {plan.ramp.strengths.length ? <ul className="space-y-1.5 text-[12px] leading-relaxed text-[#ecebe4]">{plan.ramp.strengths.map((s, i) => <li key={i} className="flex gap-2"><span className="text-[#d6ff3f]" aria-hidden="true">✓</span><span className="min-w-0 break-words">{s}</span></li>)}</ul> : <p className="text-[12px] text-[#8d8d93]">No standout strengths for this input.</p>}
        </div>
        <div className={card}>
          <h4 className={h4}>What he would learn fast</h4>
          {plan.ramp.learnFast.length ? <ul className="space-y-1.5 text-[12px] leading-relaxed text-[#ecebe4]">{plan.ramp.learnFast.map((s, i) => <li key={i} className="flex gap-2"><span className="text-[#f0c14a]" aria-hidden="true">◐</span><span className="min-w-0 break-words">{s}</span></li>)}</ul> : <p className="text-[12px] text-[#8d8d93]">No notable ramp-up areas found.</p>}
        </div>
      </div>

      {plan.questionsToAsk.length > 0 && (
        <div className={card}>
          <h4 className={h4}>Questions to ask the hiring team</h4>
          <ul className="space-y-1.5 text-[12px] leading-relaxed text-[#ecebe4]">
            {plan.questionsToAsk.map((q, i) => <li key={i} className="flex gap-2"><span className="text-[#8d8d93]" aria-hidden="true">?</span><span className="min-w-0 break-words">{q}</span></li>)}
          </ul>
        </div>
      )}
      <p className="text-[11px] leading-relaxed text-[#8d8d93]">{plan.caveat}</p>
    </section>
  );
}
