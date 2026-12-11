/**
 * Recruiter Match engine: deterministic multi-agent RAG matcher.
 * parser -> skill-extractor -> role-classifier -> seniority-reader -> retriever
 * -> matcher -> critic -> scorer -> writer. Client-safe, no I/O.
 */
import { corpus, tokenize } from '../copilot/corpus';
import { projects } from '../projects';
import type { AnalyzeInput, Evidence, MatchResult, Req, ReqMatch } from './types';
import type { Skill } from './taxonomy';
import { SKILLS, CATEGORY_LABELS, CATEGORY_ORDER, SKILL_BY_ID, hasSkill, matchAll, relatedOf } from './taxonomy';
import { classifyRole, extractSkills, parse, readSeniority } from './parse';

export const DISCLAIMER =
  "Automated keyword and evidence matching against Yash Joshi's résumé and case studies. A screening aid, not a hiring decision.";

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

/* ------------------------------ BM25 + RRF ------------------------------ */

type Doc = { idx: number; tf: Map<string, number>; len: number };
const docs: Doc[] = corpus.map((c, idx) => {
  const tf = new Map<string, number>();
  const toks = tokenize(`${c.source} ${c.text}`);
  for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
  return { idx, tf, len: toks.length };
});
const avgdl = docs.reduce((n, d) => n + d.len, 0) / Math.max(1, docs.length);
const df = new Map<string, number>();
for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);

function bm25(query: string): { idx: number; score: number }[] {
  const q = [...new Set(tokenize(query))];
  const out: { idx: number; score: number }[] = [];
  for (const d of docs) {
    let s = 0;
    for (const t of q) {
      const f = d.tf.get(t);
      if (!f) continue;
      const n = df.get(t) ?? 0;
      const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
      s += (idf * f * 2.4) / (f + 1.4 * (0.25 + 0.75 * (d.len / avgdl)));
    }
    if (s > 0) out.push({ idx: d.idx, score: s });
  }
  return out.sort((a, b) => b.score - a.score);
}

function rrf(rankings: { idx: number }[][], k = 60, depth = 20): Map<number, number> {
  const m = new Map<number, number>();
  for (const r of rankings) r.slice(0, depth).forEach((x, i) => m.set(x.idx, (m.get(x.idx) ?? 0) + 1 / (k + i + 1)));
  return m;
}

/* ----------------------------- chunk helpers ----------------------------- */

const isList = (id: string) => id.startsWith('skill-');
const isWork = (id: string) => /^(exp|proj|cap|more|pub|stat|gh|paper)-/.test(id);
function group(source: string): string {
  return /^(Project|Experience|Research)/.test(source) ? source : source.split(' · ')[0];
}
function shortSource(source: string): string {
  if (source.startsWith('Skills')) return 'the skills list';
  if (source === 'Capabilities') return 'capabilities summary';
  return source.replace(/^(Project|Experience|Research) · /, '');
}
function excerpt(text: string, at: number, max = 230): string {
  if (text.length <= max) return text;
  const a = Math.max(0, at - 80);
  const b = Math.min(text.length, a + max);
  return (a > 0 ? '…' : '') + text.slice(a, b).trim() + (b < text.length ? '…' : '');
}

type Retrieved = {
  direct: number[]; // corpus idx with literal hit, ranked by RRF
  rank: Map<number, number>;
};

function retrieve(req: Req): Retrieved {
  const sk = SKILL_BY_ID[req.id];
  const queries = [req.label, ...sk.syn.slice(0, 6), `${req.label} ${req.sourceText}`.slice(0, 160)];
  const rank = rrf(queries.map(bm25));
  const direct: number[] = [];
  corpus.forEach((c, i) => {
    if (hasSkill(sk, c.text)) direct.push(i);
  });
  direct.sort((a, b) => (rank.get(b) ?? 0) - (rank.get(a) ?? 0) || a - b);
  return { direct, rank };
}

const MAX_RRF = 1 / 61 + 1 / 61; // loose normaliser for evidence score display

function pickEvidence(idxs: number[], rank: Map<number, number>, sk: Skill, max = 3): Evidence[] {
  const picked: number[] = [];
  const used = new Set<string>();
  const tryAdd = (i: number, needNewGroup: boolean) => {
    if (picked.length >= max || picked.includes(i)) return;
    const g = group(corpus[i].source);
    if (needNewGroup && used.has(g)) return;
    picked.push(i);
    used.add(g);
  };
  const work = idxs.filter((i) => isWork(corpus[i].id));
  const list = idxs.filter((i) => isList(corpus[i].id));
  if (work[0] !== undefined) tryAdd(work[0], true);
  if (list[0] !== undefined) tryAdd(list[0], true);
  for (const i of idxs) tryAdd(i, true);
  for (const i of idxs) tryAdd(i, false);
  return picked.map((i) => {
    const c = corpus[i];
    const m = matchAll(sk, c.text)[0];
    return {
      chunkId: c.id,
      source: c.source,
      ...(c.href ? { href: c.href } : {}),
      text: excerpt(c.text, m?.index ?? 0),
      score: r2(Math.min(1, (rank.get(i) ?? 0) / MAX_RRF + 0.15)),
    };
  });
}

/* ------------------------------- facts ---------------------------------- */
// Only figures that appear in content.ts / projects.ts.
const FACTS: Record<string, string> = {
  forecasting: 'channel-specific SARIMAX and XGBoost demand models beat the 75% N-4 forecast-accuracy target',
  xgboost: 'XGBoost churn classifier at F1 0.84 (Allianz Bank) and a 62.4% weekly hit rate regression at Larsen & Toubro',
  'causal-inference': 'confounder-adjusted lift tables across 3 channels via the Snowflake Cortex AI promo agent',
  agents: 'multi-agent GenAI system for KPI queries that cut analytics turnaround 70%',
  text2sql: 'Text2SQL layer so business users query data in plain English; the related multi-agent system cut turnaround 70%',
  'fine-tuning': 'QLoRA/PEFT fine-tuning on SEC filings with Llama-3 inference at 3.9s P95 and 20 req/s',
  fastapi: 'async FastAPI serving Llama-3 at 3.9s P95 and 20 req/s',
  'llm-eval': 'LLM-as-judge harness plus 2,500+ persona-based financial cases (96.4% agent task completion)',
  rag: 'agentic RAG platform QuantTrade-AI (3.9s P95, 20 req/s, 96.4% task completion on 2,500+ cases)',
  snowflake: 'automated Snowflake pipelines for 3,000+ retail locations, cutting manual reporting 40%',
  etl: '21 ETL workflows automated (Alteryx + Snowflake) at Larsen & Toubro',
  tableau: 'Tableau executive platform that sped stakeholder decisions 30%',
  nlp: 'FinBERT sentiment classifier at 87% accuracy on financial news',
  mlops: 'co-designed a 4-phase Snowflake MLOps framework, staging to post-deployment monitoring',
  'ab-testing': 'A/B tests on ML-driven segments for global banking clients',
  llm: 'LLM orchestration in production (Llama-3 behind FastAPI at 3.9s P95)',
  'reinforcement-learning': 'GRPO-trained language-model agent in NegotiationArena',
  'anomaly-detection': 'detection ensemble (Isolation Forest + autoencoder) in Merchant Pulse',
};


/* --------------------- JD-independent capability map --------------------- */

let CAP: Record<string, number> | null = null;
/** Yash's evidenced strength per category: weighted share of taxonomy skills (strong 1, direct-partial 0.6, related-only 0.5). */
function capability(): Record<string, number> {
  if (CAP) return CAP;
  const level = new Map<string, number>();
  const direct = new Map<string, number[]>();
  for (const sk of SKILLS) {
    const idxs: number[] = [];
    corpus.forEach((c, i) => { if (hasSkill(sk, c.text)) idxs.push(i); });
    direct.set(sk.id, idxs);
    if (!idxs.length) continue;
    const groups = new Set(idxs.map((i) => group(corpus[i].source)));
    const strong = (idxs.some((i) => isWork(corpus[i].id)) && idxs.some((i) => isList(corpus[i].id))) || groups.size >= 2;
    level.set(sk.id, strong ? 1 : 0.6);
  }
  for (const sk of SKILLS) {
    if (level.has(sk.id)) continue;
    if (relatedOf(sk.id).some((r) => (direct.get(r.id) ?? []).length > 0)) level.set(sk.id, 0.5);
  }
  const num: Record<string, number> = {};
  const den: Record<string, number> = {};
  for (const sk of SKILLS) {
    num[sk.category] = (num[sk.category] ?? 0) + sk.w * (level.get(sk.id) ?? 0);
    den[sk.category] = (den[sk.category] ?? 0) + sk.w;
  }
  CAP = {};
  for (const c of CATEGORY_ORDER) CAP[c] = r2(den[c] ? num[c] / den[c] : 0);
  return CAP;
}

/* ------------------------------ empty result ----------------------------- */

function emptyResult(input: AnalyzeInput, parsed: ReturnType<typeof parse>, agents: MatchResult['agents'], t0: number, unknown: string[]): MatchResult {
  const sen = readSeniority(parsed.title, parsed.clean);
  return {
    input: { mode: input.mode, title: parsed.title, company: parsed.company, chars: parsed.clean.length, ...(input.url ? { url: input.url } : {}) },
    role: { family: 'other', label: 'Other / unclear', confidence: 0, aiRelated: false },
    seniority: { yearsRequired: sen.yearsRequired, yearsYash: sen.yearsYash, ...(sen.level ? { level: sen.level } : {}) },
    requirements: [],
    categories: CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_LABELS[id], demand: 0, coverage: 0, capability: capability()[id] ?? 0, asked: false })),
    score: {
      total: 0,
      band: 'weak',
      breakdown: [],
      rolePrior: { applied: false, boost: 0, reason: 'Not applied: no recognizable requirements.' },
      verdict:
        'Not enough to analyze. Paste more of the job description (the requirements and responsibilities sections work best) or a comma-separated list of skills.',
    },
    strengths: [],
    gaps: unknown.length ? unknown.map((u) => `"${u}" is not in the skill taxonomy, so no claim is made about it.`) : [],
    talkingPoints: [],
    recommendedProjects: [],
    agents,
    totalMs: r1(now() - t0),
    disclaimer: DISCLAIMER,
  };
}

/* -------------------------------- analyze -------------------------------- */

export function analyze(input: AnalyzeInput): MatchResult {
  const t0 = now();
  const agents: MatchResult['agents'] = [];
  let tick = now();
  const log = (agent: string, role: string, note: string) => {
    const t = now();
    agents.push({ agent, role, ms: r2(t - tick), note });
    tick = t;
  };

  // 1 parser
  const parsed = parse(input);
  const nMust = parsed.segs.filter((s) => s.kind === 'must').length;
  const nNice = parsed.segs.filter((s) => s.kind === 'nice').length;
  log(
    'parser',
    'Cleans text, detects title/company, splits must vs nice sections',
    `${parsed.clean.length} chars, ${parsed.segs.length} segments (${nMust} required-cue, ${nNice} preferred-cue). Title: ${parsed.title ?? 'not detected'}; company: ${parsed.company ?? 'not detected'}.`,
  );

  // 2 skill extractor
  const ex = extractSkills(parsed, input.mode);
  log(
    'skill-extractor',
    'Maps text onto a curated skill taxonomy and weights by mentions, position and must/nice cue',
    `${ex.reqs.length} skills found (${ex.reqs.filter((r) => r.kind === 'must').length} must, ${ex.reqs.filter((r) => r.kind === 'nice').length} nice)${ex.unknown.length ? `; ${ex.unknown.length} item(s) not in taxonomy` : ''}.`,
  );

  if ((parsed.realChars < 20 && ex.reqs.length === 0) || ex.reqs.length === 0) {
    return emptyResult(input, parsed, agents, t0, ex.unknown);
  }
  const reqs = ex.reqs;

  // 3 role classifier
  const role = classifyRole(parsed.title, reqs, parsed.clean);
  log('role-classifier', 'Role family from title plus skill mix', `${role.label} at ${Math.round(role.confidence * 100)}% confidence; AI/DS related: ${role.aiRelated ? 'yes' : 'no'}.`);

  // 4 seniority
  const sen = readSeniority(parsed.title, parsed.clean);
  log(
    'seniority-reader',
    'Reads years required and level words',
    `Years required: ${sen.yearsRequired ?? 'not stated'}; level: ${sen.level ?? 'not stated'}; Yash: ${sen.yearsYash} years (since Jun 2018).`,
  );

  // 5 retriever
  const retrievals = new Map<string, Retrieved>();
  for (const r of reqs) retrievals.set(r.id, retrieve(r));
  const nDirect = [...retrievals.values()].filter((x) => x.direct.length > 0).length;
  log(
    'retriever',
    'Multi-query BM25 over the copilot corpus, fused with RRF',
    `${corpus.length} chunks indexed; ${reqs.length} requirements x up to 8 queries each; ${nDirect} requirements have a literal hit.`,
  );

  // 6 matcher
  const matches: ReqMatch[] = reqs.map((req) => {
    const sk = SKILL_BY_ID[req.id];
    const rt = retrievals.get(req.id)!;
    const d = rt.direct;
    const groups = new Set(d.map((i) => group(corpus[i].source)));
    const hasWork = d.some((i) => isWork(corpus[i].id));
    const hasList = d.some((i) => isList(corpus[i].id));
    if (d.length > 0) {
      const evidence = pickEvidence(d, rt.rank, sk);
      const names = [...new Set(evidence.map((e) => shortSource(e.source)))];
      if ((hasWork && hasList) || groups.size >= 2) {
        const g = groups.size;
        return {
          req,
          level: 'strong',
          score: r2(Math.min(1, 0.82 + 0.06 * (g - 1))),
          evidence,
          note: `Evidenced in ${names.slice(0, 3).join(', ')}${groups.size > names.length ? ' and more' : ''}.`,
        };
      }
      return {
        req,
        level: 'partial',
        score: hasWork ? 0.6 : 0.5,
        evidence,
        note: hasWork
          ? `Found only in ${names[0]}${evidence.some((e) => e.chunkId.startsWith('gh-')) ? ' (public repository evidence, not on the résumé skills list)' : ''}; one source, limited depth.`
          : 'Listed in the skills section only; no project or role evidence found.',
      };
    }
    // related skills
    let best: { id: string; w: number; idxs: number[] } | null = null;
    for (const rel of relatedOf(req.id)) {
      const rs = SKILL_BY_ID[rel.id];
      const idxs = retrievals.get(rel.id)?.direct ?? corpus.map((_, i) => i).filter((i) => hasSkill(rs, corpus[i].text));
      if (!idxs.length) continue;
      if (!best || rel.w > best.w) best = { id: rel.id, w: rel.w, idxs };
    }
    if (best) {
      const rs = SKILL_BY_ID[best.id];
      const rk = retrievals.get(best.id)?.rank ?? rt.rank;
      const evidence = pickEvidence(best.idxs, rk, rs, 2);
      return {
        req,
        level: 'partial',
        score: r2(Math.min(0.5, 0.7 * best.w)),
        evidence,
        note: `No direct evidence for ${req.label}; closest is ${rs.label} (${shortSource(evidence[0].source)}).`,
      };
    }
    return { req, level: 'gap', score: 0, evidence: [], note: `No evidence for ${req.label} in the résumé or case studies.` };
  });
  const nStrongPre = matches.filter((m) => m.level === 'strong').length;
  log(
    'matcher',
    'Grades each requirement strong / partial / gap using evidence and related-skill edges',
    `${nStrongPre} strong, ${matches.filter((m) => m.level === 'partial').length} partial, ${matches.filter((m) => m.level === 'gap').length} gap (pre-critic).`,
  );

  // 6b critic
  let downgraded = 0;
  for (const m of matches) {
    const sk = SKILL_BY_ID[m.req.id];
    if (m.level === 'strong') {
      const lit = m.evidence.filter((e) => hasSkill(sk, e.text));
      const g = new Set(lit.map((e) => group(e.source)));
      const okWL = lit.some((e) => isWork(e.chunkId)) && lit.some((e) => isList(e.chunkId));
      if (!(okWL || g.size >= 2)) {
        m.level = 'partial';
        m.score = lit.length ? 0.55 : 0.4;
        m.note = `Downgraded by critic: evidence text does not independently confirm ${m.req.label}.`;
        downgraded++;
      }
    } else if (m.level === 'partial' && m.evidence.length) {
      const direct = m.evidence.some((e) => hasSkill(sk, e.text));
      if (!direct) {
        const relOk = relatedOf(m.req.id).some((rel) => m.evidence.some((e) => hasSkill(SKILL_BY_ID[rel.id], e.text)));
        if (!relOk) {
          m.level = 'gap';
          m.score = 0;
          m.evidence = [];
          m.note = `No evidence for ${m.req.label} in the résumé or case studies.`;
          downgraded++;
        }
      }
    }
  }
  log('critic', 'Audits strong matches: evidence must literally contain the skill or a synonym', `${downgraded} match(es) downgraded; nothing inflated.`);

  // 7 scorer
  const sumW = (f: (m: ReqMatch) => boolean, v: (m: ReqMatch) => number) => {
    let a = 0;
    let b = 0;
    for (const m of matches) if (f(m)) { a += m.req.weight * v(m); b += m.req.weight; }
    return b > 0 ? a / b : null;
  };
  const mustCov = sumW((m) => m.req.kind === 'must', (m) => m.score) ?? sumW(() => true, (m) => m.score) ?? 0;
  const niceCovRaw = sumW((m) => m.req.kind === 'nice', (m) => m.score);
  const niceCov = niceCovRaw ?? mustCov;
  const depth = sumW(() => true, (m) => (m.level === 'strong' ? 1 : 0)) ?? 0;
  const FIT: Record<string, number> = { 'data-scientist': 1, 'ml-engineer': 1, 'ai-engineer': 1, 'genai-llm': 1, mlops: 1, 'data-engineer': 0.8, 'data-analyst': 0.8, research: 0.8, software: 0.45, other: 0.3 };
  const roleFit = FIT[role.family] ?? 0.3;
  const reqYears = sen.yearsRequired ?? (sen.level ? sen.impliedYears : null);
  const senFit = reqYears == null ? 0.8 : reqYears <= 7 ? 1 : Math.max(0.2, 1 - 0.15 * (reqYears - 7));
  const parts: [string, string, number, number][] = [
    ['must', 'Must-have coverage', 0.42, mustCov],
    ['nice', 'Nice-to-have coverage', 0.08, niceCov],
    ['depth', 'Evidence depth (share strong)', 0.15, depth],
    ['role', 'Role-family fit', 0.25, roleFit],
    ['seniority', 'Seniority fit', 0.1, senFit],
  ];
  const breakdown = parts.map(([key, label, weight, value]) => ({ key, label, weight, value: r2(value), contribution: r1(weight * value * 100) }));
  const base = parts.reduce((n, [, , w, v]) => n + w * v * 100, 0);

  // No additive bonus: role-family fit is a regular weighted component of the breakdown.
  const boost = 0;
  const rolePrior: MatchResult['score']['rolePrior'] = { applied: false, boost: 0, reason: '' };
  const total = Math.max(0, Math.min(100, Math.round(base + boost)));
  const band: MatchResult['score']['band'] = total >= 85 ? 'exceptional' : total >= 70 ? 'strong' : total >= 55 ? 'good' : total >= 40 ? 'partial' : 'weak';
  const nS = matches.filter((m) => m.level === 'strong').length;
  const nP = matches.filter((m) => m.level === 'partial').length;
  const nG = matches.filter((m) => m.level === 'gap').length;
  const totalW = matches.reduce((n, m) => n + m.req.weight, 0) || 1;
  const categories = CATEGORY_ORDER.map((id) => {
    const inCat = matches.filter((m) => m.req.category === id);
    const w = inCat.reduce((n, m) => n + m.req.weight, 0);
    const cov = w > 0 ? inCat.reduce((n, m) => n + m.req.weight * m.score, 0) / w : 0;
    return { id, label: CATEGORY_LABELS[id], demand: r2(w / totalW), coverage: w > 0 ? r2(cov) : 0, capability: capability()[id] ?? 0, asked: w > 0 };
  });
  log('scorer', 'Weighted score', `Weighted components sum to ${total}/100 (${band}).`);

  // 8 writer
  const byW = [...matches].sort((a, b) => b.req.weight - a.req.weight);
  const strengths: string[] = [];
  for (const m of byW) {
    if (m.level !== 'strong' || strengths.length >= 5) continue;
    const fact = FACTS[m.req.id];
    strengths.push(`${m.req.label}: ${fact ? `${fact}. ` : ''}${m.note}`.replace(/\.\.$/, '.'));
  }
  const gaps: string[] = [];
  for (const m of byW) {
    if (gaps.length >= 7) break;
    const tag = m.req.kind === 'nice' ? ' (nice-to-have)' : '';
    if (m.level === 'gap') gaps.push(`${m.req.label}${tag}: no evidence in the résumé or case studies.`);
    else if (m.level === 'partial' && !m.evidence.some((e) => hasSkill(SKILL_BY_ID[m.req.id], e.text))) gaps.push(`${m.req.label}${tag}: no direct evidence; ${m.note.replace(/^No direct evidence for [^;]+; /, '')}`);
    else if (m.level === 'partial' && m.score <= 0.5 && m.req.kind === 'must') gaps.push(`${m.req.label}${tag}: listed in skills only, no project or role evidence.`);
  }
  if (sen.yearsRequired != null && sen.yearsRequired > sen.yearsYash) {
    gaps.push(`Seniority: the posting asks for ${sen.yearsRequired}+ years; Yash's résumé shows ${sen.yearsYash} (since Jun 2018).`);
  }
  for (const u of ex.unknown.slice(0, 3)) gaps.push(`"${u}" is not in the skill taxonomy, so no claim is made about it.`);

  const talking: string[] = [];
  const seenFact = new Set<string>();
  for (const m of byW) {
    if (talking.length >= 3) break;
    const f = FACTS[m.req.id];
    if (m.level === 'strong' && f && !seenFact.has(f)) {
      seenFact.add(f);
      talking.push(`On ${m.req.label}: ${f}.`);
    }
  }
  const topGaps = byW.filter((m) => m.level !== 'strong' && m.req.kind === 'must').slice(0, 2);
  for (const m of topGaps) {
    const rel = m.level === 'partial' ? ` Closest evidence: ${m.evidence[0] ? shortSource(m.evidence[0].source) : 'related work'}.` : ' Be upfront that there is no direct evidence.';
    talking.push(`${m.req.label} is not a proven strength, so frame it as ramp-up.${rel}`);
  }
  if (role.aiRelated) talking.push('Lead with shipped AI/ML work: causal forecasting, agentic Text2SQL and an LLM platform with measured evaluation.');

  // recommended projects
  const pscore = new Map<string, { s: number; labels: string[] }>();
  for (const m of matches) {
    if (m.level === 'gap') continue;
    const rt = retrievals.get(m.req.id)!;
    const slugs = new Set<string>();
    for (const i of rt.direct) {
      const mm = corpus[i].id.match(/^proj-(.+?)-(?:overview|problem|mypart|result|usecase|pain|solution|numbers|decision|limit)$/);
      if (mm) slugs.add(mm[1]);
    }
    for (const s of slugs) {
      const cur = pscore.get(s) ?? { s: 0, labels: [] };
      cur.s += m.req.weight * (m.req.kind === 'must' ? 1 : 0.5);
      cur.labels.push(m.req.label);
      pscore.set(s, cur);
    }
  }
  const recommendedProjects = [...pscore.entries()]
    .sort((a, b) => b[1].s - a[1].s)
    .slice(0, 3)
    .map(([slug, v]) => {
      const p = projects.find((x) => x.slug === slug);
      return { slug, title: p?.title ?? slug, why: `Covers ${v.labels.slice(0, 4).join(', ')}${v.labels.length > 4 ? ` and ${v.labels.length - 4} more` : ''} from this posting.` };
    });

  const bandWord = { exceptional: 'Exceptional', strong: 'Strong', good: 'Good', partial: 'Partial', weak: 'Weak' }[band];
  const verdict =
    `${bandWord} match (${total}/100) for a ${role.label} role: ${nS} of ${matches.length} requirements strongly evidenced, ${nP} partial, ${nG} with no evidence.` +
    (rolePrior.applied ? ` Includes a +${boost} role prior because the role is core to Yash's focus.` : '') +
    (nG > 0 && band !== 'exceptional' ? ' See gaps below before deciding.' : '');
  log('writer', 'Verdict, strengths, gaps, talking points and project picks', `${strengths.length} strengths, ${gaps.length} gaps, ${recommendedProjects.length} projects.`);

  return {
    input: { mode: input.mode, title: parsed.title, company: parsed.company, chars: parsed.clean.length, ...(input.url ? { url: input.url } : {}) },
    role,
    seniority: { yearsRequired: sen.yearsRequired, yearsYash: sen.yearsYash, ...(sen.level ? { level: sen.level } : {}) },
    requirements: matches,
    categories,
    score: { total, band, breakdown, rolePrior, verdict },
    strengths,
    gaps,
    talkingPoints: talking,
    recommendedProjects,
    agents,
    totalMs: r1(now() - t0),
    disclaimer: DISCLAIMER,
  };
}
