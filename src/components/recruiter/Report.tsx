'use client';
import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import type { MatchResult, ReqMatch, ValuePlan as VPlan } from '@/lib/recruiter/types';
import { profile } from '@/lib/content';
import Gauge, { bandColor } from './charts/Gauge';
import Radar from './charts/Radar';
import Donut, { LEVEL_COLOR } from './charts/Donut';
import AiSummary, { type AiResult } from './AiSummary';
import ValuePlan from './ValuePlan';
import { buildValuePlan } from '@/lib/recruiter/value';
import { Breakdown, CategoryBars } from './charts/Bars';

const BAND_LABEL: Record<string, string> = { exceptional: 'Exceptional', strong: 'Strong', good: 'Good', partial: 'Partial', weak: 'Weak' };
const LEVEL_ICON = { strong: '✓', partial: '◐', gap: '✕' } as const;
const LEVEL_TEXT = { strong: 'Strong', partial: 'Partial', gap: 'Gap' } as const;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const pc = (x: number) => `${Math.round(x <= 1 ? x * 100 : x)}%`;

const card = 'border border-[#26262a] bg-[#131315] p-4 sm:p-5 min-w-0';
const h3 = 'mb-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#8d8d93]';
const btn = 'inline-flex min-h-[44px] items-center justify-center rounded-sm border border-[#26262a] px-3.5 font-mono text-[12px] text-[#ecebe4] hover:border-[#d6ff3f] hover:text-[#d6ff3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ff3f]';

function LevelBadge({ level }: { level: ReqMatch['level'] }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] font-bold" style={{ color: LEVEL_COLOR[level], borderColor: `${LEVEL_COLOR[level]}66` }}>
      <span aria-hidden="true">{LEVEL_ICON[level]}</span>{LEVEL_TEXT[level]}
    </span>
  );
}

export function reportText(r: MatchResult, vp?: VPlan | null, ai?: string | null): string {
  const L: string[] = [];
  L.push(`RECRUITER MATCH REPORT: ${profile.name}`);
  L.push(`Role: ${r.input.title ?? r.role.label} (${r.role.label}, ${pct(r.role.confidence)} confidence)`);
  L.push(`Fit score: ${r.score.total}/100 (${BAND_LABEL[r.score.band]})${r.score.rolePrior.applied ? ` incl. role prior +${r.score.rolePrior.boost}` : ''}`);
  L.push(r.score.verdict, '');
  if (ai) L.push('AI summary (written from this report):', ai, '');
  L.push('Score breakdown:');
  r.score.breakdown.forEach((b) => L.push(`- ${b.label}: weight ${pc(b.weight)}, value ${pc(b.value)}, +${b.contribution.toFixed(1)}`));
  L.push('', 'Requirements:');
  r.requirements.forEach((q) => L.push(`- [${q.req.kind}] ${q.req.label}: ${q.level.toUpperCase()} (${pct(q.score)}). ${q.note}`));
  const sec = (t: string, a: string[]) => { if (a.length) { L.push('', `${t}:`); a.forEach((x) => L.push(`- ${x}`)); } };
  sec('Strengths', r.strengths); sec('Gaps', r.gaps); sec('Talking points', r.talkingPoints);
  sec('Recommended projects', r.recommendedProjects.map((p) => `${p.title}: ${p.why} (/projects/${p.slug})`));
  if (vp) {
    L.push('', `VALUE PLAN: ${vp.headline}`, 'Priorities:');
    vp.priorities.forEach((p) => L.push(`- ${p.need} [${p.fit}]: ${p.proof}${p.slug ? ` (/projects/${p.slug})` : ''}`));
    L.push('', 'First 90 days:');
    vp.firstNinety.forEach((x) => L.push(`- ${x.when}: ${x.title}. ${x.detail}${x.basedOn.length ? ` [${x.basedOn.join(', ')}]` : ''}`));
    sec('Work he could own', vp.workHeCouldOwn.map((w) => `${w.title}: ${w.why}`));
    sec('Strengths he brings', vp.ramp.strengths); sec('What he would learn fast', vp.ramp.learnFast);
    sec('Questions to ask the hiring team', vp.questionsToAsk);
    L.push('', vp.caveat);
  }
  L.push('', r.disclaimer);
  return L.join('\n');
}

export default function Report({ result: r, reduced, onAskCopilot, onReset }: { result: MatchResult; reduced: boolean; onAskCopilot: () => void; onReset: () => void }) {
  const [filter, setFilter] = useState<'all' | 'strong' | 'partial' | 'gap'>('all');
  const [sort, setSort] = useState<'weight' | 'score'>('weight');
  const [openRow, setOpenRow] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [priorTip, setPriorTip] = useState(false);

  const [ai, setAi] = useState<AiResult | null>(null);
  const plan = useMemo(() => { try { return buildValuePlan(r); } catch (e) { console.error('value plan failed', e); return null; } }, [r]);
  const counts = useMemo(() => ({
    strong: r.requirements.filter((q) => q.level === 'strong').length,
    partial: r.requirements.filter((q) => q.level === 'partial').length,
    gap: r.requirements.filter((q) => q.level === 'gap').length,
  }), [r]);

  const rows = (kind: 'must' | 'nice') =>
    r.requirements
      .filter((q) => q.req.kind === kind && (filter === 'all' || q.level === filter))
      .sort((a, b) => (sort === 'score' ? a.score - b.score : b.req.weight - a.req.weight));

  const copy = async () => {
    try { await navigator.clipboard.writeText(reportText(r, plan, ai?.summary)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt('Copy report', reportText(r, plan, ai?.summary)); }
  };
  const download = () => {
    const blob = new Blob([JSON.stringify({ ...r, valuePlan: plan }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'recruiter-match-report.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(`${r.role.label} role: ${r.score.total}/100 fit with Yash`)}&body=${encodeURIComponent(`Hi Yash,\n\nI scored a ${r.input.title ?? r.role.label} role on your site: ${r.score.total}/100 (${BAND_LABEL[r.score.band]}).\n\nI would like to talk about it.\n`)}`;

  const empty = r.requirements.length === 0;
  const color = bandColor(r.score.band);

  const matrix = (kind: 'must' | 'nice', title: string) => {
    const list = rows(kind);
    const total = r.requirements.filter((q) => q.req.kind === kind).length;
    if (!total) return null;
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[12px]">
          <caption className="mb-2 text-left font-mono text-[11px] uppercase tracking-wide text-[#ecebe4]">{title} ({list.length}/{total})</caption>
          <thead className="text-[#8d8d93]">
            <tr>
              <th scope="col" className="py-1.5 pr-2 font-normal">Requirement</th>
              <th scope="col" className="hidden py-1.5 pr-2 font-normal sm:table-cell">Category</th>
              <th scope="col" className="py-1.5 pr-2 font-normal">Match</th>
              <th scope="col" className="py-1.5 pr-2 font-normal">Score</th>
              <th scope="col" className="py-1.5 font-normal"><span className="sr-only">Details</span></th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={5} className="py-3 text-[#8d8d93]">No rows match this filter.</td></tr>}
            {list.map((q) => {
              const id = `${q.req.kind}-${q.req.id}`;
              const open = openRow.has(id);
              return (
                <Fragment key={id}>
                  <tr className="border-t border-[#26262a] align-top">
                    <th scope="row" className="py-2 pr-2 font-normal text-[#ecebe4]">
                      <div>{q.req.label}</div>
                      <div className="mt-0.5 max-w-[22ch] sm:max-w-[34ch] text-[11px] font-normal leading-snug text-[#8d8d93] break-words">{q.note}</div>
                    </th>
                    <td className="hidden py-2 pr-2 sm:table-cell"><span className="rounded-sm border border-[#26262a] px-1.5 py-0.5 text-[10px] text-[#8d8d93]">{q.req.category}</span></td>
                    <td className="py-2 pr-2"><LevelBadge level={q.level} /></td>
                    <td className="py-2 pr-2">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-10 bg-[#26262a] sm:w-16" aria-hidden="true"><div className="h-full" style={{ width: pct(q.score), background: LEVEL_COLOR[q.level] }} /></div>
                        <span className="tabular-nums text-[#8d8d93]">{pct(q.score)}</span>
                      </div>
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={`ev-${id}`}
                        aria-label={`${open ? 'Hide' : 'Show'} evidence for ${q.req.label}`}
                        onClick={() => setOpenRow((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; })}
                        className="min-h-[36px] min-w-[36px] text-[#8d8d93] hover:text-[#d6ff3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]"
                      >{open ? '−' : '+'}</button>
                    </td>
                  </tr>
                  {open && (
                    <tr id={`ev-${id}`}>
                      <td colSpan={5} className="pb-3">
                        <div className="space-y-2 border-l border-[#26262a] pl-3">
                          <p className="text-[11px] text-[#8d8d93]">JD said: <q>{q.req.sourceText}</q></p>
                          {q.evidence.length === 0 && <p className="text-[11px] text-[#ff6b5e]">No supporting evidence found in the résumé or projects.</p>}
                          {q.evidence.map((e) => (
                            <div key={e.chunkId} className="text-[11px] leading-relaxed">
                              {e.href ? (
                                <Link href={e.href} className="text-[#d6ff3f] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">{e.source}</Link>
                              ) : <span className="text-[#ecebe4]">{e.source}</span>}
                              <span className="ml-2 tabular-nums text-[#8d8d93]">relevance {pct(e.score)}</span>
                              <p className="mt-0.5 break-words text-[#8d8d93]">{e.text.length > 280 ? `${e.text.slice(0, 280)}…` : e.text}</p>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const list = (items: string[], empty: string) =>
    items.length ? (
      <ul className="space-y-2 text-[13px] leading-relaxed text-[#ecebe4]">
        {items.map((s, i) => <li key={i} className="flex gap-2"><span className="text-[#8d8d93]" aria-hidden="true">›</span><span className="min-w-0 break-words">{s}</span></li>)}
      </ul>
    ) : <p className="text-[12px] text-[#8d8d93]">{empty}</p>;

  return (
    <div id="rm-print" className="space-y-4">
      <style>{`@media print{body *{visibility:hidden}#rm-print,#rm-print *{visibility:visible}#rm-print{position:absolute;left:0;top:0;width:100%;filter:invert(1) hue-rotate(180deg)}.rm-dialog{position:static!important;overflow:visible!important;height:auto!important}.rm-noprint{display:none!important}}`}</style>

      {empty && (
        <div role="status" className="border border-[#f0c14a]/50 bg-[#f0c14a]/5 p-4 text-[13px] leading-relaxed text-[#ecebe4]">
          <p className="font-bold">No recognizable skills or requirements were found in that text.</p>
          <p className="mt-1 text-[#8d8d93]">The score below is not meaningful. Paste a complete job description (responsibilities and requirements), or switch to the Skills tab and list the tools the role needs.</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* a. hero */}
        <section aria-labelledby="rm-hero" className={`${card} lg:col-span-2`}>
          <h3 id="rm-hero" className={h3}>Fit summary</h3>
          <div className="grid gap-5 sm:grid-cols-[minmax(0,260px)_1fr] sm:items-center">
            <div>
              <Gauge value={r.score.total} band={r.score.band} reduced={reduced} />
              <p className="mt-1 text-center font-mono text-[15px] font-bold uppercase tracking-widest" style={{ color }}>{BAND_LABEL[r.score.band]}</p>
            </div>
            <div className="min-w-0 space-y-3">
              <p className="text-[15px] leading-relaxed text-[#ecebe4]">{r.score.verdict}</p>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-sm border border-[#26262a] px-2 py-1 text-[#ecebe4]">Role: {r.role.label}</span>
                <span className="rounded-sm border border-[#26262a] px-2 py-1 text-[#8d8d93]">confidence {pct(r.role.confidence)}</span>
                {r.score.rolePrior.applied && (
                  <span className="relative">
                    <button
                      type="button"
                      aria-describedby="rm-prior-tip"
                      aria-expanded={priorTip}
                      onClick={() => setPriorTip((v) => !v)}
                      onMouseEnter={() => setPriorTip(true)}
                      onMouseLeave={() => setPriorTip(false)}
                      onFocus={() => setPriorTip(true)}
                      onBlur={() => setPriorTip(false)}
                      className="min-h-[28px] rounded-sm border border-[#d6ff3f]/60 px-2 py-1 text-[#d6ff3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]"
                    >Role prior +{r.score.rolePrior.boost} ⓘ</button>
                    <span id="rm-prior-tip" role="tooltip" className={`absolute left-0 top-full z-10 mt-1 w-64 max-w-[80vw] border border-[#26262a] bg-[#0b0b0c] p-2 text-[11px] leading-relaxed text-[#ecebe4] shadow-lg ${priorTip ? 'block' : 'hidden'}`}>
                      {r.score.rolePrior.reason} This bonus is shown separately and is already included in the total.
                    </span>
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[#8d8d93]">
                Experience: Yash {r.seniority.yearsYash} yrs vs {r.seniority.yearsRequired == null ? 'no stated minimum' : `${r.seniority.yearsRequired}+ required`}
                {r.seniority.level ? ` (${r.seniority.level})` : ''}
              </p>
              {r.input.title && <p className="text-[11px] text-[#8d8d93]">Input: {r.input.title} · {r.input.mode} · {r.input.chars.toLocaleString()} chars</p>}
            </div>
          </div>
        </section>

        {plan && <div className="lg:col-span-2"><ValuePlan plan={plan} /></div>}

        <div className="empty:hidden lg:col-span-2"><AiSummary result={r} plan={plan} value={ai} onValue={setAi} /></div>

        {/* b. breakdown */}
        <section aria-labelledby="rm-bd" className={card}>
          <h3 id="rm-bd" className={h3}>Score breakdown</h3>
          <Breakdown score={r.score} />
        </section>

        {/* e. donut */}
        <section aria-labelledby="rm-donut" className={card}>
          <h3 id="rm-donut" className={h3}>Requirement coverage</h3>
          <Donut {...counts} />
          <p className="mt-3 text-[11px] text-[#8d8d93]">Counts of extracted requirements by match level.</p>
        </section>

        {/* c. radar */}
        <section aria-labelledby="rm-radar" className={`${card} lg:col-span-2`}>
          <h3 id="rm-radar" className={h3}>Yash capability vs JD demand</h3>
          <div className="grid gap-5 md:grid-cols-[minmax(0,340px)_1fr] md:items-center">
            <div>
              <Radar cats={r.categories} />
              <p className="mt-1 text-center text-[11px] text-[#8d8d93]"><span className="text-[#d6ff3f]">■</span> Yash capability · <span className="text-[#8d8d93]">▨</span> JD demand (where asked)</p>
            </div>
            <div className="min-w-0 space-y-4">
              <CategoryBars cats={r.categories} />
              <table className="sr-only">
                <caption>Category demand and coverage</caption>
                <thead><tr><th scope="col">Category</th><th scope="col">JD demand</th><th scope="col">Yash capability</th></tr></thead>
                <tbody>{r.categories.map((c) => <tr key={c.id}><th scope="row">{c.label}</th><td>{c.asked ? pct(c.demand) : 'not asked by this JD'}</td><td>{pct(c.capability)}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        </section>

        {/* d. matrix */}
        <section aria-labelledby="rm-mx" className={`${card} lg:col-span-2`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 id="rm-mx" className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#8d8d93]">Requirement match matrix</h3>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter requirements">
              {(['all', 'strong', 'partial', 'gap'] as const).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`min-h-[36px] rounded-sm border px-2.5 font-mono text-[11px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f] ${filter === f ? 'border-[#d6ff3f] text-[#d6ff3f]' : 'border-[#26262a] text-[#8d8d93] hover:text-[#ecebe4]'}`}>
                  {f === 'all' ? 'All' : LEVEL_TEXT[f]}
                </button>
              ))}
              <button type="button" onClick={() => setSort((s) => (s === 'weight' ? 'score' : 'weight'))} className="min-h-[36px] rounded-sm border border-[#26262a] px-2.5 font-mono text-[11px] text-[#8d8d93] hover:text-[#ecebe4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">
                Sort: {sort === 'weight' ? 'JD weight' : 'weakest first'}
              </button>
            </div>
          </div>
          {empty ? <p className="text-[12px] text-[#8d8d93]">No requirements extracted.</p> : <div className="space-y-6">{matrix('must', 'Must have')}{matrix('nice', 'Nice to have')}</div>}
        </section>

        {/* f */}
        <section aria-labelledby="rm-st" className={card}><h3 id="rm-st" className={h3}>Strengths</h3>{list(r.strengths, 'No strong matches found.')}</section>
        <section aria-labelledby="rm-gp" className={card}><h3 id="rm-gp" className={h3}>Gaps (honest view)</h3>{list(r.gaps, 'No notable gaps found.')}</section>
        <section aria-labelledby="rm-tp" className={card}><h3 id="rm-tp" className={h3}>Interview talking points</h3>{list(r.talkingPoints, 'None generated.')}</section>
        <section aria-labelledby="rm-rp" className={card}>
          <h3 id="rm-rp" className={h3}>Recommended projects</h3>
          {r.recommendedProjects.length ? (
            <ul className="space-y-3">
              {r.recommendedProjects.map((p) => (
                <li key={p.slug} className="text-[13px]">
                  <Link href={`/projects/${p.slug}`} className="text-[#d6ff3f] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">{p.title}</Link>
                  <p className="mt-0.5 break-words text-[12px] text-[#8d8d93]">{p.why}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-[12px] text-[#8d8d93]">No project is a clear match.</p>}
        </section>
      </div>

      {/* g actions */}
      <section aria-labelledby="rm-act" className={`${card} rm-noprint`}>
        <h3 id="rm-act" className={h3}>Actions</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={copy} className={btn}>{copied ? 'Copied' : 'Copy report as text'}</button>
          <button type="button" onClick={download} className={btn}>Download JSON</button>
          <button type="button" onClick={() => window.print()} className={btn}>Print / save PDF</button>
          <a href="/schedule" className={btn}>Book a call</a>
          <a href={mailto} className={btn}>Email Yash</a>
          <button type="button" onClick={onAskCopilot} className={btn}>Ask the copilot about this role</button>
          <button type="button" onClick={onReset} className={btn}>Analyze another</button>
        </div>
        <span className="sr-only" aria-live="polite">{copied ? 'Report copied to clipboard' : ''}</span>
      </section>

      {/* h */}
      <details className={`${card} text-[12px]`}>
        <summary className="cursor-pointer font-mono uppercase tracking-[0.14em] text-[#8d8d93] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">How scoring works</summary>
        <ul className="mt-3 space-y-1.5 text-[#ecebe4]">
          {r.score.breakdown.map((b) => <li key={b.key}><span className="tabular-nums text-[#d6ff3f]">{pc(b.weight)}</span> {b.label}</li>)}
          {r.score.rolePrior.applied && <li><span className="tabular-nums text-[#d6ff3f]">+{r.score.rolePrior.boost}</span> Role prior: {r.score.rolePrior.reason}</li>}
        </ul>
        <p className="mt-3 leading-relaxed text-[#8d8d93]">Each JD requirement is matched against Yash&apos;s résumé and project corpus by retrieval. Must-have items count more than nice-to-haves. The result is a heuristic, deterministic estimate and runs entirely in your browser.</p>
      </details>
      <p className="border-t border-[#26262a] pt-3 text-[11px] leading-relaxed text-[#8d8d93]">{r.disclaimer}</p>
    </div>
  );
}
