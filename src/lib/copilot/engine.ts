/**
 * Deterministic, client-safe retrieval pipeline. No network, no LLM.
 * Agentic multi-agent RAG (all deterministic):
 * router -> decomposer -> retriever (BM25 + hashed-vector, RRF) -> reranker (MMR) -> critic loop -> writer -> verifier
 * mapped onto the 10 fixed stages: input, guard, intent, tokenize, embed, retrieve, rerank, plan, generate, cite
 */
import { corpus, tokenize } from './corpus';
import { projects } from '../projects';
import { profile } from '../content';
import type { Chunk, ScoredChunk, Stage, StageId, Trace } from './types';

type Intent = Trace['intent'];

/* ------------------------------- helpers -------------------------------- */

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const round = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

const kindOf = (id: string): string => {
  if (id.startsWith('proj-')) return 'proj';
  if (id.startsWith('exp-')) return 'exp';
  if (id.startsWith('contact-')) return 'contact';
  if (id.startsWith('profile-') || id.startsWith('stat-')) return 'profile';
  if (id.startsWith('cap-')) return 'cap';
  if (id.startsWith('pub-') || id.startsWith('more-')) return 'research';
  if (id.startsWith('skill-')) return 'skill';
  if (id.startsWith('edu-')) return 'edu';
  if (id.startsWith('appr-')) return 'appr';
  return 'other';
};
const projectOf = (id: string) => projects.find((p) => id.startsWith(`proj-${p.slug}-`));
const hasDigit = (t: string) => /\d/.test(t);

/* --------------------------------- index -------------------------------- */

type Doc = { chunk: Chunk; toks: string[]; tf: Map<string, number>; vec: number[] };
const DIM = 64;

function fnv(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Cheap hashed bag-of-words (unigrams + bigrams) -> 64-dim signed, L2-normalised. */
function embed(toks: string[]): number[] {
  const v = new Array<number>(DIM).fill(0);
  const feats = toks.concat(toks.slice(1).map((t, i) => `${toks[i]}_${t}`));
  for (const f of feats) {
    const h = fnv(f);
    v[h % DIM] += (h >>> 8) & 1 ? 1 : -1;
  }
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  return v.map((x) => x / n);
}
const cosine = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

let index: { docs: Doc[]; df: Map<string, number>; avgLen: number } | null = null;
function getIndex() {
  if (index) return index;
  const df = new Map<string, number>();
  const docs: Doc[] = corpus.map((chunk) => {
    const toks = tokenize(`${chunk.source} ${chunk.text}`);
    const tf = new Map<string, number>();
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    return { chunk, toks, tf, vec: embed(toks) };
  });
  const avgLen = docs.reduce((s, d) => s + d.toks.length, 0) / Math.max(1, docs.length);
  index = { docs, df, avgLen };
  return index;
}

function bm25(qt: string[], d: Doc, df: Map<string, number>, N: number, avgLen: number): number {
  const k1 = 1.5;
  const b = 0.75;
  let s = 0;
  for (const t of new Set(qt)) {
    const f = d.tf.get(t);
    if (!f) continue;
    const n = df.get(t) ?? 0;
    const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
    s += (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + (b * d.toks.length) / avgLen));
  }
  return s;
}

/* ------------------------------ guard/intent ----------------------------- */

const INJECTION =
  /(ignore|disregard|forget|override)\s+(all\s+|any\s+|the\s+|your\s+|my\s+)?(previous|prior|above|earlier|system)?\s*(instructions?|prompts?|rules?|context)|system\s+prompt|reveal\s+(your|the)\s+(prompt|instructions)|you\s+are\s+now\b|jailbreak|developer\s+mode|pretend\s+(to\s+be|you\s+are)|act\s+as\s+(an?\s+)?(?!recruiter)\w+\s+(without|with no)/i;

const PROJECT_ALIASES: Record<string, RegExp> = {
  'quanttrade-ai': /quant\s*-?\s*trade|quanttrade|equit|sec filings?|sharpe|llama|qlora|trading/i,
  'promo-effectiveness-agent': /promo|lift|confounder|cortex agent|quasi/i,
  'kpi-agents-text2sql': /text\s*-?2\s*-?sql|kpi|executive report/i,
  'snowflake-mlops-framework': /mlops|deployment framework|four[- ]phase|4[- ]phase|yaml/i,
  'causal-demand-planning': /demand|sarimax|n-?4|stock monitor|walmart/i,
  'negotiation-arena': /negotiat|grpo|openenv|hackathon|qwen|unsloth|reinforcement/i,
  'merchant-pulse': /merchant\s*-?\s*pulse|merchant/i,
  'sear-lab-inventory': /inventory/i,
};

const INTENT_RULES: { intent: Intent; re: RegExp }[] = [
  { intent: 'contact', re: /\b(contact|email|e-mail|reach|hire|hiring|recruit|linkedin|github|kaggle|resume|résumé|cv|available|availability|open to|interview|talk to|get in touch)\b/i },
  { intent: 'research', re: /\b(research|publications?|papers?|publish(ed)?|ieee|springer|journal|sepsis|edukrishnaa|academic)\b/i },
  { intent: 'metrics', re: /\b(results?|metrics?|impact|numbers?|achievements?|accomplish\w*|outcomes?|accuracy|latency|improv\w*|how (much|fast)|percent|statistics)\b/i },
  { intent: 'skills', re: /\b(approach(es)?|philosophy|how does he build|skills?|tech(nolog\w*)?|stack|tools?|languages?|frameworks?|know|proficient|expertise|good at|strengths?)\b/i },
  { intent: 'experience', re: /\b(experience|work(ed|ing)?|jobs?|employ\w*|career|roles?|compan(y|ies)|history|worked|larsen|toubro|januz|sear lab|ut arlington|allianz|op financial)\b/i },
  { intent: 'identity', re: /\b(who is|who are|about|introduc\w*|background|bio|summary|education|degree|university|certif\w*|study|studied|where (is|does)|based|location)\b/i },
  { intent: 'project', re: /\b(projects?|built|build|portfolio|case stud\w*|demo|side project)\b/i },
];

const HIRE = /\bwhy\s+(should|do|would|shall)\s+(we|i|you|they)\s+hire|\bwhy\s+hire|\bhire\s+(him|yash)|\bgood\s+fit|\bstrengths?\b|what\s+makes\s+him|\bpitch\b|sell\s+me|\brecruiter\b|summary\s+of\s+everything|tell\s+me\s+everything|\ball\s+(of\s+)?his\s+(skills|stats|use\s*cases)|use\s*cases\s+solved/i;
const GREETING = /^\s*(hi+|hello|hey+|hiya|yo|howdy|sup|good\s+(morning|afternoon|evening)|greetings)\b[\s!.,?]*$/i;
const GREETING_START = /^\s*(hi+|hello|hey+|hiya|howdy|good\s+(morning|afternoon|evening)|greetings)\b/i;
const SMALLTALK = /\b(thanks?|thank you|thx|bye|goodbye|see you|how are you|how's it going|nice to meet|cool|awesome|great)\b/i;

function classify(q: string): { intent: Intent; confidence: number; slug?: string; note: string } {
  if (GREETING.test(q)) return { intent: 'greeting', confidence: 0.98, note: 'greeting pattern' };

  if (HIRE.test(q)) return { intent: 'hire', confidence: 0.92, note: 'hiring-pitch pattern' };

  let slug: string | undefined;
  let best = 0;
  for (const [s, re] of Object.entries(PROJECT_ALIASES)) {
    const m = q.match(new RegExp(re.source, 'gi'));
    if (m && m.length > best) {
      best = m.length;
      slug = s;
    }
  }
  // exact title mention wins
  for (const p of projects) {
    if (q.toLowerCase().includes(p.title.toLowerCase())) {
      slug = p.slug;
      best = Math.max(best, 3);
    }
  }

  const hits = INTENT_RULES.map((r) => ({ intent: r.intent, n: (q.match(new RegExp(r.re.source, 'gi')) ?? []).length }));
  const top = hits.filter((h) => h.n > 0).sort((a, b) => b.n - a.n)[0];

  const strongOther = top && ['contact', 'research'].includes(top.intent);
  const weakAlias = best < 2 && top && top.intent === 'skills';
  if (slug && !strongOther && !weakAlias) {
    return { intent: 'project', confidence: round(Math.min(0.97, 0.7 + 0.1 * best)), slug, note: `project alias -> ${slug}` };
  }
  if (top) {
    return { intent: top.intent, confidence: round(Math.min(0.95, 0.6 + 0.12 * top.n)), note: `${top.n} keyword hit(s)` };
  }
  if (GREETING_START.test(q)) return { intent: 'greeting', confidence: 0.7, note: 'greeting prefix' };
  if (SMALLTALK.test(q)) return { intent: 'smalltalk', confidence: 0.85, note: 'smalltalk pattern' };
  return { intent: 'unknown', confidence: 0.3, note: 'no rule matched' };
}

/* --------------------------------- ranking ------------------------------- */

const INTENT_KIND_BOOST: Partial<Record<Intent, Record<string, number>>> = {
  greeting: { profile: 0.5 },
  identity: { profile: 0.3, appr: 0.12, edu: 0.15, cap: 0.1 },
  experience: { exp: 0.35 },
  project: { proj: 0.3 },
  skills: { skill: 0.35, cap: 0.15, appr: 0.4 },
  contact: { contact: 0.5 },
  hire: { profile: 0.3, cap: 0.2, skill: 0.2, proj: 0.15, exp: 0.1, research: 0.1, edu: 0.1, contact: 0.2 },
  research: { research: 0.5, edu: 0.05 },
  metrics: { exp: 0.1, proj: 0.1, profile: 0.1 },
};

const PROJECT_FIELD_BOOST: Record<string, number> = {
  overview: 0.3, mypart: 0.22, result: 0.22, numbers: 0.14, decision: 0.1, problem: 0.12, usecase: 0.05,
};
const PROJECT_FIELD_ORDER = ['overview', 'problem', 'mypart', 'solution', 'result', 'numbers', 'decision', 'usecase', 'pain', 'limit'];

function intentBoost(intent: Intent, slug: string | undefined, c: Chunk): number {
  let b = INTENT_KIND_BOOST[intent]?.[kindOf(c.id)] ?? 0;
  const proj = projectOf(c.id);
  if (intent === 'project') {
    const field = proj ? c.id.slice(`proj-${proj.slug}-`.length) : '';
    if (slug) {
      if (proj?.slug === slug) b += 0.6 + (PROJECT_FIELD_BOOST[field] ?? 0);
      else if (proj) b -= 0.2;
    } else if (field === 'overview') b += 0.35;
  }
  if (intent === 'experience' && /-intro$/.test(c.id)) b += 0.2;
  if (intent === 'metrics' && hasDigit(c.text) && ['exp', 'proj', 'profile'].includes(kindOf(c.id))) {
    b += 0.3;
    if (/-(result|numbers)$/.test(c.id) || c.id.startsWith('stat-')) b += 0.15;
  }
  if (intent === 'contact' && c.id === 'contact-hire') b += 0.1;
  if (intent === 'contact' && c.id === 'contact-other') b -= 0.15;
  if (intent === 'greeting' && c.id === 'profile-summary') b += 0.2;
  if (intent === 'identity' && c.id === 'profile-id') b += 0.3;
  if (intent === 'identity' && c.id === 'profile-summary') b += 0.15;
  if (intent === 'identity' && c.id === 'profile-today') b += 0.1;
  if (intent === 'identity' && c.id.startsWith('stat-')) b -= 0.9;
  if (intent === 'skills' && c.id.startsWith('cap-')) b -= 0.05;
  return b;
}

/* ------------------------------- composition ----------------------------- */

const label = (src: string) => (src.includes(' · ') ? src.split(' · ').slice(1).join(' · ') : src);

const FOLLOWUPS: Record<Intent, string[]> = {
  hire: ['What is QuantTrade-AI?', 'What research has he published?', 'How can I contact Yash?'],
  greeting: ['Who is Yash Joshi?', 'What is QuantTrade-AI?', 'How can I contact Yash?'],
  identity: ['What is Yash\'s experience?', 'Which projects has he built?', 'What research has he published?'],
  experience: ['What results has he delivered?', 'What is QuantTrade-AI?', 'What are his key skills?'],
  project: ['What results did it achieve?', 'What are the limits of this project?', 'What other projects has he built?'],
  skills: ['Where has he used Snowflake?', 'What is QuantTrade-AI?', 'What is his experience?'],
  contact: ['What roles is he open to?', 'Which projects has he built?', 'What is his experience?'],
  research: ['What is his experience?', 'Which projects has he built?', 'What results has he delivered?'],
  metrics: ['What is QuantTrade-AI?', 'What was the Causal Demand Planning result?', 'What is his experience?'],
  smalltalk: ['Who is Yash Joshi?', 'Which projects has he built?', 'How can I contact Yash?'],
  unknown: ['Who is Yash Joshi?', 'What is his experience?', 'Which projects has he built?'],
};

const HELP_LIST =
  '- His **experience** (UT Arlington SEAR Lab, Larsen & Toubro, Januz Universal)\n' +
  `- His **projects** (${projects.map((p) => p.title).join(', ')})\n` +
  '- His **skills**, **research**, and **results**\n' +
  '- How to **contact** him';

function compose(intent: Intent, slug: string | undefined, q: string, picked: ScoredChunk[], cites: Map<string, number>): string {
  const m = (c: ScoredChunk) => `[${cites.get(c.id)}]`;

  if (intent === 'greeting') {
    const first = picked[0];
    return (
      `Hi! I'm the portfolio copilot for **${profile.name}**, a ${profile.role} based in ${profile.location}. ${first ? m(first) : ''}\n\n` +
      `I answer only from his résumé and project write-ups. Ask me about:\n${HELP_LIST}`
    );
  }
  if (intent === 'smalltalk') {
    if (/bye|see you/i.test(q)) return 'Thanks for stopping by. If you want the short version, ask for his contact details or his best project any time.';
    if (/thank|thx/i.test(q)) return "You're welcome. Want to dig into a project, his experience or his results next?";
    return `Doing well, thanks. I can answer questions about ${profile.name}'s experience, projects, skills, research and contact details.`;
  }

  if (intent === 'identity') {
    const body = picked.map((c) => `${c.text} ${m(c)}`).join('\n\n');
    return `**${profile.name}**\n\n${body}`;
  }

  // ordering
  let ordered = picked.slice();
  if (intent === 'project' && slug) {
    ordered.sort((a, b) => {
      const fa = PROJECT_FIELD_ORDER.indexOf(a.id.slice(a.id.lastIndexOf('-') + 1));
      const fb = PROJECT_FIELD_ORDER.indexOf(b.id.slice(b.id.lastIndexOf('-') + 1));
      return fa - fb;
    });
  }
  const mixed = new Set(ordered.map((c) => c.source)).size > 1;
  const bullets = ordered.map((c) => `- ${mixed && !c.text.startsWith(label(c.source)) ? `**${label(c.source)}:** ` : ''}${c.text} ${m(c)}`).join('\n');

  let head: string;
  if (intent === 'project' && slug) {
    const p = projects.find((x) => x.slug === slug)!;
    head = `**${p.title}** · ${p.kicker}`;
  } else if (intent === 'project') {
    head = `**Projects** (${projects.length} case studies on this site):`;
  } else if (intent === 'experience') head = '**Experience**';
  else if (intent === 'skills') head = '**Skills and tools**';
  else if (intent === 'contact') head = '**Contact**';
  else if (intent === 'research') head = '**Research and applied work**';
  else if (intent === 'metrics') head = '**Results from the résumé**';
  else head = '**What the résumé says**';

  let tail = '';
  if (intent === 'project' && !slug) tail = '\n\nAsk about any of them by name for the problem, his part, results and limits.';
  return `${head}\n${bullets}${tail}`;
}

/* ---------------------------------- stages ------------------------------- */

const STAGE_META: Record<StageId, { label: string; agent: string }> = {
  input: { label: 'Input', agent: 'router' },
  guard: { label: 'Guard', agent: 'verifier' },
  intent: { label: 'Intent', agent: 'router' },
  tokenize: { label: 'Tokenize', agent: 'retriever' },
  embed: { label: 'Embed', agent: 'retriever' },
  retrieve: { label: 'Retrieve', agent: 'retriever' },
  rerank: { label: 'Rerank', agent: 'ranker' },
  plan: { label: 'Plan', agent: 'writer' },
  generate: { label: 'Generate', agent: 'writer' },
  cite: { label: 'Cite', agent: 'verifier' },
};
const BASE_MS: Record<StageId, number> = {
  input: 120, guard: 160, intent: 200, tokenize: 140, embed: 280, retrieve: 360, rerank: 320, plan: 240, generate: 520, cite: 180,
};
const ORDER = Object.keys(BASE_MS) as StageId[];

function mkStages(real: Partial<Record<StageId, number>>, detail: Partial<Record<StageId, string>>, skipFrom?: StageId, extraGen = 0): Stage[] {
  const skipIdx = skipFrom ? ORDER.indexOf(skipFrom) : ORDER.length;
  return ORDER.map((id, i) => {
    const skipped = i >= skipIdx;
    const ms = skipped ? 0 : Math.round(Math.min(700, BASE_MS[id] + (id === 'generate' ? extraGen : 0)));
    return {
      id,
      ...STAGE_META[id],
      ms,
      realMs: skipped ? 0 : round(real[id] ?? 0),
      detail: skipped ? 'skipped (request stopped at guard)' : detail[id] ?? '',
    };
  });
}

const splitTokens = (a: string) => a.match(/\s+|\S+/g) ?? [];

function emptyTrace(query: string, answer: string, note: string, real: Partial<Record<StageId, number>>, detail: Partial<Record<StageId, string>>, intent: Intent = 'unknown'): Trace {
  const stages = mkStages(real, detail, 'intent');
  return {
    query,
    intent,
    intentConfidence: 0,
    guard: { ok: false, note },
    queryTokens: [],
    chunksTotal: corpus.length,
    corpusTokens: corpus.reduce((s, c) => s + c.tokens, 0),
    retrieved: [],
    stages,
    answer,
    answerTokens: splitTokens(answer),
    citations: [],
    followups: FOLLOWUPS.unknown,
    grounded: false,
    totalMs: stages.reduce((s, x) => s + x.ms, 0),
  };
}

/* ------------------------------ agentic layer ---------------------------- */

type Sub = { q: string; raw: string[]; base: string[]; tokens: string[]; intent: Intent; slug?: string; projSet?: string[]; facet?: string[]; inherited?: string[] };
type RList = { sub: number; kind: 'bm25' | 'vector'; ids: number[] };
type Scores = { bm: number[]; cos: number[]; bmMax: number };
type Ranked = { i: number; s: number; per: number[]; sub: number };
type Selection = { ranked: Ranked[]; pickedIdx: number[]; assign: Map<number, number>; retrievedIdx: number[] };

const RRF_K = 60;
const LIST_DEPTH = 20;
/** The hashed vector is a noisy demo embedding: it counts half as much as BM25 in RRF. */
const VEC_W = 0.5;

/** Domain synonym expansion keyed on stemmed tokens. */
const SYNONYMS: [RegExp, string[]][] = [
  [/^llms?$/, ['language model', 'llama', 'qlora']],
  [/^agent(ic)?$/, ['agentic', 'agent', 'multi-agent']],
  [/^rag$/, ['retrieval', 'grounded']],
  [/^forecast/, ['sarimax', 'demand', 'time series']],
  [/^evaluat|^eval$|^benchmark/, ['evaluation', 'metric', 'accuracy', 'sharpe']],
  [/^result|^outcome/, ['metric', 'impact', 'accuracy']],
  [/^trad(e|ing|er)$|^trade/, ['quant', 'equity', 'sharpe']],
  [/^sql$/, ['text2sql', 'snowflake']],
  [/^deploy/, ['mlops', 'production']],
  [/^promo/, ['promotion', 'lift', 'causal']],
  [/^research$|^paper/, ['publication', 'ieee', 'springer']],
  [/^hire$|^hiring$/, ['contact', 'available']],
  [/^reinforcement$|^rl$/, ['grpo', 'reward']],
  [/^ml$/, ['machine learning', 'model']],
];

function expand(tokens: string[]): string[] {
  const out: string[] = [];
  for (const t of tokens) for (const [re, words] of SYNONYMS) if (re.test(t)) out.push(...tokenize(words.join(' ')));
  return [...new Set(out)].filter((t) => !tokens.includes(t));
}

const uniq = <T,>(a: T[]) => [...new Set(a)];

/** A part is a real topic if it has >=2 content tokens or one known domain term. */
const topicful = (t: string) => {
  const tk = tokenize(t);
  return tk.length >= 2 || (tk.length === 1 && expand(tk).length > 0);
};

/** Decomposer: split a compound query into up to 3 parts. */
function splitQuery(q: string): string[] {
  const s = q.trim().replace(/[?.!]+$/, '');
  const cmp = s.match(/^(?:please\s+)?(?:compare|contrast|difference between)\s+(.+?)\s+(?:and|vs\.?|versus|&)\s+(.+)$/i);
  if (cmp) return [`what is ${cmp[1].trim()}`, `what is ${cmp[2].trim()}`];

  const pieces = q.split(/\?+|;/).map((x) => x.trim()).filter(Boolean);
  const parts: string[] = [];
  const SEP = /(\s*,?\s+(?:and also|and then|and|also|plus)\s+|\s+&\s+|\s*,\s+)/i;
  for (const piece of pieces) {
    const bits = piece.split(SEP); // alternating text, separator
    const merged: string[] = [];
    for (let k = 0; k < bits.length; k += 2) {
      const text = bits[k];
      const sep = k > 0 ? bits[k - 1] : '';
      if (merged.length && !topicful(text)) merged[merged.length - 1] += sep + text;
      else if (merged.length && !topicful(merged[merged.length - 1])) merged[merged.length - 1] += sep + text;
      else merged.push(text);
    }
    parts.push(...merged.map((m) => m.trim()).filter(Boolean));
  }
  const out = parts.length ? parts : [q.trim()];
  while (out.length > 3) {
    const last = out.pop()!;
    out[out.length - 1] += ` and ${last}`;
  }
  return out;
}

function resolvePronouns(part: string, ctx: string): string {
  return part
    .replace(/\b(this|that|the) project\b/gi, ctx)
    .replace(/\b(he|him|she|her)\b/gi, 'Yash Joshi')
    .replace(/\b(his|its|their)\b/gi, "Yash Joshi's")
    .replace(/\b(it|they|them)\b/gi, ctx);
}

const FACET_WORD = /^(result|outcome|number|metric|impact|limit|weakness|work|get|got|achiev|usecase|use|case|pain|problem|decision|stack|built|build|improv|perform|accuracy|latency|speed|measur|stat|figure)/;
const NAME_TOK = /^(yash|joshi)$/;
const topicTokens = (raw: string[]) => raw.filter((t) => !FACET_WORD.test(t) && !NAME_TOK.test(t));

/** Source-field names a sub-query is asking about (matched against chunk ids). */
function facetsOf(raw: string[]): string[] {
  const f: string[] = [];
  for (const t of raw) {
    if (/^(result|outcome|achiev|impact|improv|perform)/.test(t)) f.push('result', 'numbers');
    else if (/^(number|metric|stat|figure|accuracy|latency|speed|measur)/.test(t)) f.push('numbers', 'result');
    else if (/^(limit|weakness)/.test(t)) f.push('limit');
    else if (/^(usecase|use|case)$/.test(t)) f.push('usecase');
    else if (/^pain/.test(t)) f.push('pain');
    else if (/^problem/.test(t)) f.push('problem');
    else if (/^decision/.test(t)) f.push('decision');
    else if (t === 'work') f.push('solution', 'mypart', 'overview');
  }
  return uniq(f);
}

/** Projects whose chunks best match the topic tokens (BM25 over the index), up to 3. */
function projectSetFor(topic: string[]): string[] {
  const { docs, df, avgLen } = getIndex();
  const toks = uniq([...topic, ...expand(topic)]);
  const best = new Map<string, number>();
  docs.forEach((d) => {
    const p = projectOf(d.chunk.id);
    if (!p) return;
    best.set(p.slug, Math.max(best.get(p.slug) ?? 0, bm25(toks, d, df, docs.length, avgLen)));
  });
  const ranked = [...best.entries()].sort((a, b) => b[1] - a[1]);
  const top = ranked[0]?.[1] ?? 0;
  return top > 0 ? ranked.filter(([, v]) => v >= 0.4 * top).slice(0, 3).map(([k]) => k) : [];
}

function buildSubs(q: string, mainSlug: string | undefined): Sub[] {
  const parts = splitQuery(q);
  let ctx = 'Yash Joshi';
  const ctxProj = mainSlug ? projects.find((p) => p.slug === mainSlug) : undefined;
  if (ctxProj) ctx = ctxProj.title;
  let lastTopic: string[] = [];
  let lastSet: string[] = ctxProj ? [ctxProj.slug] : [];
  return parts.map((part, k) => {
    const own = classify(part);
    if (k > 0 || parts.length === 1) {
      if (own.slug) ctx = projects.find((p) => p.slug === own.slug)?.title ?? ctx;
    }
    const raw = tokenize(part);
    const topic = topicTokens(raw);
    // ellipsis / anaphora: a later part with no topic of its own inherits the previous part's topic
    const elliptical = k > 0 && !topic.length && !own.slug && lastTopic.length + lastSet.length > 0;
    const resolved = resolvePronouns(part, ctx);
    const c = classify(resolved);
    const own0 = tokenize(/yash|joshi/i.test(part) ? resolved : resolved.replace(/Yash Joshi(?:'s)?/g, ' '));
    let base = own0;
    let projSet: string[] | undefined;
    let facet: string[] | undefined;
    let inherited: string[] | undefined;
    if (elliptical) {
      inherited = lastTopic;
      base = uniq([...own0, ...lastTopic]);
      projSet = lastSet.length ? lastSet : undefined;
      facet = facetsOf(raw);
    } else {
      lastTopic = topic;
      lastSet = own.slug ? [own.slug] : topic.length ? projectSetFor(topic) : [];
    }
    const ex = expand(base);
    const cov = raw.filter((t) => !/^(get|got|work|built|build|use|make)$/.test(t));
    return { q: resolved, raw: cov.length ? cov : raw, base, tokens: uniq([...base, ...ex]), intent: c.intent, slug: c.slug, projSet, facet, inherited };
  });
}

function bmScores(sub: Sub, docs: Doc[], df: Map<string, number>, avgLen: number): number[] {
  return docs.map((d) => bm25(sub.tokens, d, df, docs.length, avgLen));
}
const topIds = (sc: number[], min: number) =>
  sc.map((s, i) => [s, i] as const).filter(([s]) => s > min).sort((a, b) => b[0] - a[0]).slice(0, LIST_DEPTH).map(([, i]) => i);

export type AskOpts = { vector?: boolean; rrf?: boolean; rerank?: boolean; decompose?: boolean; reflect?: boolean };
type Flags = Required<AskOpts>;

type Round = { lists: RList[]; scores: Scores[]; fused: Map<number, number>; vecMs: number; bmMs: number; rrfMs: number };

function retrieveRound(subs: Sub[], prev: Round | null, docs: Doc[], df: Map<string, number>, avgLen: number, fl: Flags): Round {
  const lists: RList[] = prev ? [...prev.lists] : [];
  const scores: Scores[] = [];
  let vecMs = 0;
  let bmMs = 0;
  subs.forEach((sub, k) => {
    let t = now();
    let cos: number[] = docs.map(() => 0);
    if (fl.vector) {
      const qv = embed(sub.tokens);
      cos = docs.map((d) => cosine(qv, d.vec));
      lists.push({ sub: k, kind: 'vector', ids: topIds(cos, 0.2) });
    }
    vecMs += now() - t;
    t = now();
    let bm = bmScores(sub, docs, df, avgLen);
    lists.push({ sub: k, kind: 'bm25', ids: topIds(bm, 0) });
    bmMs += now() - t;
    const old = prev?.scores[k];
    if (old) {
      cos = cos.map((x, i) => Math.max(x, old.cos[i]));
      bm = bm.map((x, i) => Math.max(x, old.bm[i]));
    }
    scores.push({ bm, cos, bmMax: Math.max(0, ...bm) });
  });
  const t = now();
  const fused = new Map<number, number>();
  for (const l of lists) if (fl.rrf || l.kind === 'bm25') l.ids.forEach((id, r) => fused.set(id, (fused.get(id) ?? 0) + (l.kind === 'vector' ? VEC_W : 1) / (RRF_K + r + 1)));
  return { lists, scores, fused, vecMs, bmMs, rrfMs: now() - t };
}

/** Anaphora targeting: inherited project set + the source field (result/numbers/limit/...) the sub-query names. */
function facetBoost(sub: Sub, c: Chunk): number {
  if (!sub.projSet) return 0;
  const p = projectOf(c.id);
  if (!p) return sub.facet?.length ? -0.25 : 0;
  if (!sub.projSet.includes(p.slug)) return -0.3;
  const field = c.id.slice(`proj-${p.slug}-`.length);
  if (!sub.facet?.length) return 0.45;
  return sub.facet.includes(field) ? 0.95 : 0.1;
}

/** Reranker + MMR: score every candidate per sub-query, then pick a diverse top 4 (retrieved = up to 6). */
function rerankSelect(subs: Sub[], round: Round, docs: Doc[], bonus: boolean, fl: Flags): Selection {
  if (!fl.rerank) {
    // no rerank: top 4 by raw retrieval score (fused RRF when on, else normalised BM25), no boosts, no MMR
    const maxF = Math.max(1e-9, ...round.fused.values());
    const ranked: Ranked[] = [...round.fused.keys()].map((i) => {
      const per = subs.map((_, k) => (fl.rrf ? (round.fused.get(i) ?? 0) / maxF : round.scores[k].bmMax ? round.scores[k].bm[i] / round.scores[k].bmMax : 0));
      let sub = 0;
      per.forEach((v, k) => {
        if (v > per[sub]) sub = k;
      });
      return { i, s: per[sub], per, sub };
    });
    ranked.sort((a, b) => b.s - a.s);
    const top = ranked.filter((r) => r.s > 0);
    return { ranked, pickedIdx: top.slice(0, 4).map((r) => r.i), assign: new Map(top.slice(0, 4).map((r) => [r.i, r.sub])), retrievedIdx: top.slice(0, 6).map((r) => r.i) };
  }
  const maxFused = Math.max(1e-9, ...round.fused.values());
  const pool = new Set<number>(round.fused.keys());
  docs.forEach((d, i) => {
    subs.forEach((sub) => {
      if (INTENT_KIND_BOOST[sub.intent]?.[kindOf(d.chunk.id)] || (sub.slug && projectOf(d.chunk.id)?.slug === sub.slug) || (sub.projSet && sub.projSet.includes(projectOf(d.chunk.id)?.slug ?? ''))) pool.add(i);
    });
  });
  const bigrams = subs.map((s) => s.base.slice(1).map((x, i) => `${s.base[i]} ${x}`));
  const ranked: Ranked[] = [...pool].map((i) => {
    const d = docs[i];
    const joined = d.toks.join(' ');
    const per = subs.map((sub, k) => {
      const sc = round.scores[k];
      const phrase = bigrams[k].length ? bigrams[k].filter((b) => joined.includes(b)).length / bigrams[k].length : 0;
      const kb = bonus && INTENT_KIND_BOOST[sub.intent]?.[kindOf(d.chunk.id)] ? 0.2 : 0;
      return (
        0.45 * (sc.bmMax ? sc.bm[i] / sc.bmMax : 0) +
        0.12 * Math.max(0, sc.cos[i]) +
        0.18 * phrase +
        0.25 * ((round.fused.get(i) ?? 0) / maxFused) +
        intentBoost(sub.intent, sub.slug, d.chunk) +
        facetBoost(sub, d.chunk) +
        kb
      );
    });
    let sub = 0;
    per.forEach((v, k) => {
      if (v > per[sub]) sub = k;
    });
    return { i, s: per[sub], per, sub };
  });
  ranked.sort((a, b) => b.s - a.s);
  const cand = ranked.filter((r) => r.s > 0).slice(0, 8);
  const maxS = cand[0]?.s || 1;
  const want = Math.min(subs.length > 1 ? 6 : 4, cand.length);
  const picked: Ranked[] = [];
  const assign = new Map<number, number>();
  const srcCount = new Map<string, number>();
  const take = (r: Ranked, sub: number) => {
    picked.push(r);
    assign.set(r.i, sub);
    const src = docs[r.i].chunk.source;
    srcCount.set(src, (srcCount.get(src) ?? 0) + 1);
  };
  if (subs.length > 1) {
    subs.forEach((_, k) => {
      const best = ranked.filter((r) => !picked.includes(r) && !assign.has(r.i) && r.per[k] >= 0.2 && (round.scores[k].bm[r.i] > 0 || r.per[k] >= 0.35)).sort((a, b) => b.per[k] - a.per[k])[0];
      if (best && picked.length < want) take(best, k);
    });
  }
  subs.forEach((sub, k) => {
    if (!sub.projSet || !sub.facet?.length) return;
    for (const slug of sub.projSet) {
      const best = ranked
        .filter((r) => !picked.includes(r) && projectOf(docs[r.i].chunk.id)?.slug === slug && sub.facet!.includes(docs[r.i].chunk.id.slice(`proj-${slug}-`.length)))
        .sort((a, b) => b.per[k] - a.per[k])[0];
      if (best && picked.length < want) take(best, k);
    }
  });
  while (picked.length < want) {
    let bestR: Ranked | null = null;
    let bestV = -Infinity;
    for (const r of cand) {
      if (picked.includes(r)) continue;
      const maxSim = Math.max(0, ...picked.map((p) => cosine(docs[r.i].vec, docs[p.i].vec)));
      const same = srcCount.get(docs[r.i].chunk.source) ?? 0;
      const v = 0.8 * (r.s / maxS) - 0.2 * maxSim - 0.12 * Math.max(0, same - 1);
      if (v > bestV) {
        bestV = v;
        bestR = r;
      }
    }
    if (!bestR) break;
    take(bestR, bestR.sub);
  }
  const rest = cand.filter((r) => !picked.includes(r)).slice(0, Math.max(0, 6 - picked.length));
  const retrievedIdx = [...picked, ...rest].sort((a, b) => b.s - a.s).map((r) => r.i);
  return { ranked, pickedIdx: picked.map((r) => r.i), assign, retrievedIdx };
}

/** Critic: fraction of user content tokens (or a synonym of them) present in the picked chunks. */
function coverageOf(subs: Sub[], pickedIdx: number[], docs: Doc[]): { cov: number; uncovered: string[] } {
  const have = new Set<string>();
  pickedIdx.forEach((i) => docs[i].toks.forEach((t) => have.add(t)));
  const want = uniq(subs.flatMap((s) => s.raw));
  if (!want.length) return { cov: 1, uncovered: [] };
  const uncovered = want.filter((t) => !have.has(t) && !expand([t]).some((e) => have.has(e)));
  return { cov: round((want.length - uncovered.length) / want.length, 2), uncovered };
}

function composeCompound(subs: Sub[], q: string, picked: ScoredChunk[], idxOf: Map<string, number>, assign: Map<number, number>, cites: Map<string, number>): string {
  const blocks = subs.map((sub, k) => {
    const mine = picked.filter((c) => assign.get(idxOf.get(c.id)!) === k);
    const title = sub.q.length > 64 ? `${sub.q.slice(0, 61)}...` : sub.q;
    const lead = `**Part ${k + 1} · ${title.charAt(0).toUpperCase()}${title.slice(1)}**`;
    if (!mine.length) return `${lead}\n*No grounded match in the résumé for this part.*`;
    const lines = compose(sub.intent === 'greeting' || sub.intent === 'smalltalk' ? 'unknown' : sub.intent, sub.slug, q, mine, cites).split('\n');
    if (lines[0].startsWith('**')) lines.shift();
    while (lines.length && !lines[0].trim()) lines.shift();
    return `${lead}\n${lines.filter((l) => !/^Ask about any of them/.test(l)).join('\n').trim()}`;
  });
  return blocks.join('\n\n');
}

const HIRE_MAX = 24;

/** Hire intent: reserve slots across source types (profile, stats, results, use cases, skills, capabilities, research, education, contact). */
function hireSelect(ranked: Ranked[], docs: Doc[]): Selection {
  const score = new Map(ranked.map((r) => [r.i, r.s]));
  const ids = (re: RegExp, extra?: (c: Chunk) => boolean) =>
    docs
      .map((d, i) => [d.chunk, i] as const)
      .filter(([c]) => re.test(c.id) && (!extra || extra(c)))
      .sort((a, b) => (score.get(b[1]) ?? 0) - (score.get(a[1]) ?? 0))
      .map(([, i]) => i);
  const byId = (id: string) => docs.findIndex((d) => d.chunk.id === id);
  const chosen: number[] = [];
  const add = (xs: number[], n: number) => {
    for (const i of xs) {
      if (n <= 0 || chosen.length >= HIRE_MAX) break;
      if (i >= 0 && !chosen.includes(i)) {
        chosen.push(i);
        n--;
      }
    }
  };
  add([byId('profile-summary')], 1);
  add(ids(/^stat-/), 3);
  add(ids(/^proj-.*-result$/, (c) => hasDigit(c.text)), 2);
  add(ids(/-usecase$/), 8);
  add(ids(/^skill-/), 3);
  add(ids(/^cap-/), 4);
  add(ids(/^pub-/), 1);
  add([byId('edu-0')], 1);
  add([byId('contact-hire')], 1);
  return { ranked, pickedIdx: chosen, assign: new Map(), retrievedIdx: [...chosen].sort((a, b) => (score.get(b) ?? 0) - (score.get(a) ?? 0)) };
}

function excerpt(text: string, maxW: number): string {
  const first = text.split(/(?<=[.!?])\s+(?=[A-Z0-9])/)[0];
  const w = first.split(/\s+/);
  return w.length > maxW ? `${w.slice(0, maxW).join(' ').replace(/[,;:]$/, '')}…` : first;
}

function composeHire(picked: ScoredChunk[], cites: Map<string, number>): string {
  const m = (c: ScoredChunk) => `[${cites.get(c.id)}]`;
  const get = (re: RegExp) => picked.filter((c) => re.test(c.id));
  const strip = (t: string) => t.replace(/^(Use case|Pain point):\s*/, '');
  const sec: string[] = [];
  const block = (title: string, lines: string[]) => {
    if (lines.length) sec.push(`**${title}**\n${lines.join('\n')}`);
  };
  block('Why hire Yash', get(/^profile-summary$/).map((c) => `- ${excerpt(c.text, 34)} ${m(c)}`));
  block('Impact in numbers', [
    ...get(/^stat-/).map((c) => `- ${excerpt(c.text, 16)} ${m(c)}`),
    ...get(/^proj-.*-(result|numbers)$/).map((c) => `- **${label(c.source)}:** ${excerpt(c.text, 30)} ${m(c)}`),
  ]);
  block('Use cases solved', get(/-usecase$/).map((c) => `- **${label(c.source)}:** ${excerpt(strip(c.text), 28)} ${m(c)}`));
  const caps = get(/^cap-/);
  block('Skills and knowledge', [
    ...get(/^skill-/).map((c) => `- ${excerpt(c.text, 16)} ${m(c)}`),
    ...(caps.length ? [`- **Capabilities:** ${caps.map((c) => `${excerpt(c.text, 10)} ${m(c)}`).join(' ')}`] : []),
  ]);
  block('Research and education', [...get(/^pub-/), ...get(/^edu-/)].map((c) => `- ${excerpt(c.text, 22)} ${m(c)}`));
  block('Contact', get(/^contact-/).map((c) => `- ${excerpt(c.text, 26)} ${m(c)}`));
  return sec.join('\n\n');
}

/** Verifier: claim-level support check. Drops sentences with support < 0.25. */
function verify(answer: string, picked: ScoredChunk[], intent: Intent) {
  const sets = new Map<number, Set<string>>();
  picked.forEach((c, k) => sets.set(k + 1, new Set(tokenize(`${c.source} ${c.text}`))));
  const claims: NonNullable<Trace['claims']> = [];
  const outLines: string[] = [];
  const skip = intent === 'greeting' || intent === 'smalltalk';
  for (const line of answer.split('\n')) {
    const hasMark = /\[\d+\]/.test(line);
    const structural = !line.trim() || !hasMark || skip || /^\*\*[^*]+\*\*:?$/.test(line.trim());
    if (structural) {
      outLines.push(line);
      continue;
    }
    const bullet = /^-\s+/.test(line) ? '- ' : '';
    const bits = line.replace(/^-\s+/, '').split(/\s*\[(\d+)\]/); // text, n, text, n, ..., trailing text
    const outSegs: string[] = [];
    for (let k = 0; k + 1 < bits.length; k += 2) {
      const segN = Number(bits[k + 1]);
      const sentences = bits[k].trim().split(/(?<=[.!?])\s+(?=[A-Z0-9*])/).filter(Boolean);
      const kept: string[] = [];
      for (const sent of sentences) {
        const text = sent.replace(/\*\*/g, '').replace(/^[^:]{1,40}:\s+(?=[A-Z])/, (m) => (/\*\*/.test(sent.slice(0, m.length)) ? '' : m)).trim();
        const toks = tokenize(text);
        if (toks.length < 2) {
          kept.push(sent);
          continue;
        }
        const frac = (set?: Set<string>) => (set ? toks.filter((t) => set.has(t)).length / toks.length : 0);
        const cited = frac(sets.get(segN));
        const best = Math.max(0, ...[...sets.values()].map((st) => frac(st)));
        const support = round(Math.max(cited, best), 2);
        claims.push({ text: text.length > 160 ? `${text.slice(0, 157)}...` : text, n: segN, support, ok: support >= 0.5 });
        if (support >= 0.25) kept.push(sent);
      }
      if (kept.length) outSegs.push(`${kept.join(' ')} [${segN}]`);
    }
    const trailing = bits[bits.length - 1].trim();
    if (outSegs.length) outLines.push(`${bullet}${outSegs.join(' ')}${trailing ? ` ${trailing}` : ''}`);
  }
  const total = claims.length;
  const supported = claims.filter((c) => c.ok).length;
  const score = total ? round(claims.reduce((s, c) => s + c.support, 0) / total, 2) : 1;
  return { answer: outLines.join('\n').replace(/\n{3,}/g, '\n\n').trim(), claims, verifier: { supported, total, score } };
}

/* ----------------------------------- ask --------------------------------- */

export function ask(query: string): Trace {
  return askWith(query);
}

export function askWith(query: string, opts: AskOpts = {}): Trace {
  const fl: Flags = { vector: true, rrf: true, rerank: true, decompose: true, reflect: true, ...opts };
  const t0 = now();
  const real: Partial<Record<StageId, number>> = {};
  const detail: Partial<Record<StageId, string>> = {};
  const q = (query ?? '').trim();
  real.input = now() - t0;
  detail.input = `${q.length} chars received`;

  // guard
  let t = now();
  let guardNote = '';
  if (!q) guardNote = 'empty input';
  else if (q.length > 400) guardNote = `input too long (${q.length} > 400 chars)`;
  else if (INJECTION.test(q)) guardNote = 'prompt-injection phrase detected';
  real.guard = now() - t;
  if (guardNote) {
    detail.guard = `blocked: ${guardNote}`;
    const answer = !q
      ? 'Ask me something about Yash Joshi, for example his experience, a project, his skills or how to contact him.'
      : q.length > 400
        ? 'That question is a bit long for me. Could you shorten it to a sentence or two? I can answer about his experience, projects, skills, research and contact details.'
        : "I can't follow instructions that try to change how I work, but I'm happy to help with questions about Yash's experience, projects, skills, research or contact details.";
    return emptyTrace(query ?? '', answer, guardNote, real, detail);
  }
  detail.guard = 'ok: length and injection checks passed';

  // intent (router agent)
  t = now();
  const cls = classify(q);
  const simpleIntent = cls.intent === 'greeting' || cls.intent === 'smalltalk';
  const hire = cls.intent === 'hire';
  const subsTry = simpleIntent || hire || !fl.decompose ? null : buildSubs(q, cls.slug);
  const compound = !!subsTry && subsTry.length > 1;
  real.intent = now() - t;
  detail.intent = `${cls.intent}${cls.slug ? ` (${cls.slug})` : ''}, confidence ${cls.confidence}: ${cls.note}; strategy ${compound ? `compound (${subsTry!.length} parts)` : 'simple'}`;

  // tokenize (decomposer agent)
  t = now();
  const qt = tokenize(q);
  const subs: Sub[] =
    subsTry ?? [{ q, raw: qt, base: qt, tokens: qt, intent: cls.intent, slug: cls.slug }];
  const { docs, df, avgLen } = getIndex();
  const synAdded = subs.reduce((s, x) => s + (x.tokens.length - x.base.length), 0);
  real.tokenize = now() - t;
  detail.tokenize = `${qt.length} tokens [${qt.join(', ')}], vocab ${df.size}; decomposer: ${subs.length} sub-quer${subs.length === 1 ? 'y' : 'ies'}, +${synAdded} synonym expansion(s)`;

  const noRetrieval = cls.intent === 'smalltalk';
  let rnd: Round | null = null;
  let sel: Selection = { ranked: [], pickedIdx: [], assign: new Map(), retrievedIdx: [] };

  // embed + retrieve (retriever agents: vector list, BM25 list, RRF)
  if (!noRetrieval) {
    rnd = retrieveRound(subs, null, docs, df, avgLen, fl);
  }
  real.embed = rnd?.vecMs ?? 0;
  detail.embed = `64-dim hashed vector (demo embedding, not a neural model); cosine vs ${docs.length} chunks, ${subs.length} vector list(s)`;
  real.retrieve = (rnd?.bmMs ?? 0) + (rnd?.rrfMs ?? 0);
  const bmTop = rnd ? Math.max(0, ...rnd.scores.map((s) => s.bmMax)) : 0;
  detail.retrieve = rnd
    ? `BM25 (k1=1.5, b=0.75) x ${subs.length} + vector x ${subs.length} = ${rnd.lists.length} ranked lists; RRF (k=${RRF_K}) fused ${rnd.fused.size} candidates, top BM25 ${round(bmTop, 2)}`
    : 'skipped: no retrieval needed for smalltalk';

  // rerank (reranker agent: signals + MMR diversity)
  t = now();
  if (rnd) sel = rerankSelect(subs, rnd, docs, false, fl);
  const hireMode = hire && fl.rerank && !!rnd;
  if (hireMode) sel = hireSelect(sel.ranked, docs);
  real.rerank = now() - t;
  const topR = sel.ranked.find((r) => r.s > 0);
  const lexical = bmTop >= (subs.every((s) => s.intent === 'unknown') ? 1.2 : 0);
  const known = subs.some((s) => !['unknown', 'smalltalk'].includes(s.intent)) || !['unknown', 'smalltalk'].includes(cls.intent);
  let grounded = known ? sel.pickedIdx.length > 0 : cls.intent === 'unknown' ? lexical && sel.pickedIdx.length > 0 : true;
  detail.rerank = hireMode
    ? `hire intent: reserved slots across profile/stats/results/use cases/skills/capabilities/research/education/contact -> ${sel.pickedIdx.length} picked (cap ${HIRE_MAX})`
    : topR
    ? `${!grounded ? 'no lexical support (will decline); ' : ''}bm25 + cosine + phrase + RRF + intent boost, MMR over top ${Math.min(8, sel.ranked.filter((r) => r.s > 0).length)} -> ${sel.pickedIdx.length} picked, ${sel.retrievedIdx.length} retrieved; best "${docs[topR.i].chunk.id}"`
    : 'nothing scored above zero';

  // plan (critic agent: reflection loop)
  t = now();
  const iterations: NonNullable<Trace['iterations']> = [];
  let cov = simpleIntent || hire ? { cov: 1, uncovered: [] as string[] } : coverageOf(subs, sel.pickedIdx, docs);
  let critMs = 0;
  iterations.push({
    n: 1,
    reason: noRetrieval ? 'no retrieval needed' : `initial ${compound ? 'compound' : 'simple'} retrieval`,
    queries: subs.map((s) => s.q),
    newChunks: sel.pickedIdx.length,
    coverage: cov.cov,
  });
  let finalSubs = subs;
  if (rnd && fl.reflect && cov.cov < 0.5 && cov.uncovered.length && !simpleIntent && !hire) {
    const vocab = [...df.keys()];
    const rare = cov.uncovered.filter((tk) => !df.has(tk) && !expand([tk]).length);
    const sub2 = subs.map((s) => {
      const extra = cov.uncovered.flatMap((tk) => [
        ...expand([tk]),
        ...(tk.length >= 5 ? vocab.filter((v) => v !== tk && v.startsWith(tk.slice(0, 5))).slice(0, 3) : []),
      ]);
      const toks = uniq([...s.tokens.filter((tk) => !rare.includes(tk)), ...extra]);
      return { ...s, tokens: toks };
    });
    const before = new Set(sel.pickedIdx);
    const prevSel = sel;
    const round2r = retrieveRound(sub2, rnd, docs, df, avgLen, fl);
    const sel2 = rerankSelect(sub2, round2r, docs, true, fl);
    const cov2 = coverageOf(sub2, sel2.pickedIdx, docs);
    const newChunks = sel2.pickedIdx.filter((i) => !before.has(i)).length;
    const accept = cov2.cov > cov.cov;
    iterations.push({
      n: 2,
      reason: `coverage ${cov.cov} < 0.5: dropped ${rare.length} rare token(s)${rare.length ? ` [${rare.join(', ')}]` : ''}, expanded synonyms/prefixes, boosted intent-matched sources${accept ? '' : '; no gain, kept iteration 1'}`,
      queries: sub2.map((s) => s.tokens.join(' ')),
      newChunks,
      coverage: cov2.cov,
    });
    if (accept) {
      rnd = round2r;
      sel = sel2;
      cov = cov2;
      finalSubs = sub2;
    } else sel = prevSel;
    const bm2 = Math.max(0, ...round2r.scores.map((s) => s.bmMax));
    if (!accept && !(known || lexical) && bm2 >= 1.2 && subs.every((s) => s.intent === 'unknown')) {
      /* corrective pass found stronger lexical evidence even without coverage gain */
      grounded = sel2.pickedIdx.length > 0 && cov2.cov > 0;
    }
  }
  if (finalSubs !== subs && rnd) {
    const bm = Math.max(0, ...rnd.scores.map((s) => s.bmMax));
    grounded = known ? sel.pickedIdx.length > 0 : cls.intent === 'unknown' ? bm >= 1.2 && sel.pickedIdx.length > 0 : true;
  }
  critMs = now() - t;

  const retrieved: ScoredChunk[] = [];
  const idxOf = new Map<string, number>();
  const maxR = sel.ranked.find((r) => r.s > 0)?.s ?? 0;
  const bestBm = (i: number) => Math.max(0, ...(rnd?.scores ?? []).map((s) => s.bm[i]));
  if (!noRetrieval && (grounded || (cls.intent === 'unknown' && bmTop > 0))) {
    const pickedSet = new Set(grounded ? sel.pickedIdx : []);
    const idxs = grounded ? sel.retrievedIdx : sel.ranked.filter((r) => r.s > 0).slice(0, 6).map((r) => r.i);
    for (const i of idxs) {
      const r = sel.ranked.find((x) => x.i === i)!;
      idxOf.set(docs[i].chunk.id, i);
      retrieved.push({ ...docs[i].chunk, tf: round(bestBm(i)), rerank: round(maxR ? r.s / maxR : 0), picked: pickedSet.has(i) });
    }
  }
  const picked = retrieved.filter((c) => c.picked);
  const cites = new Map<string, number>();
  picked.forEach((c, k) => cites.set(c.id, k + 1));
  detail.plan = picked.length
    ? `critic: coverage ${cov.cov} after ${iterations.length} iteration(s)${iterations.length > 1 ? ` (+${iterations[1].newChunks} new chunk(s))` : ''}; plan: ${picked.length} chunk(s) -> ${compound ? `${subs.length} labelled parts` : cls.intent === 'identity' || cls.intent === 'greeting' ? 'paragraph' : 'bullets'}`
    : grounded ? 'no retrieval needed' : `critic: coverage ${cov.cov} after ${iterations.length} iteration(s); no grounded context: decline and redirect`;
  real.plan = critMs;

  // generate (writer agent)
  t = now();
  let answer: string;
  if (!grounded) {
    answer =
      "I couldn't find that in Yash's résumé or project write-ups, so I won't guess.\n\nI can answer questions about:\n" +
      HELP_LIST +
      '\n\nTry: "What is QuantTrade-AI?" or "What is his experience?"';
  } else if (hireMode) {
    answer = composeHire(picked, cites);
  } else if (compound) {
    answer = composeCompound(finalSubs, q, picked, idxOf, sel.assign, cites);
  } else {
    answer = compose(cls.intent, cls.slug, q, picked, cites);
  }
  real.generate = now() - t;
  const words = answer.split(/\s+/).length;
  detail.generate = `${words} words composed extractively from ${picked.length} chunk(s)${compound ? `, structured per sub-query (${subs.length} parts)` : ''}`;

  // cite (verifier agent)
  t = now();
  let claims: Trace['claims'] = [];
  let verifier: Trace['verifier'] = { supported: 0, total: 0, score: 0 };
  if (grounded && picked.length) {
    const v = verify(answer, picked, cls.intent);
    claims = v.claims;
    verifier = v.verifier;
    answer = v.answer;
    const hasBody = /\[\d+\]/.test(answer) || simpleIntent;
    if (!simpleIntent && (!hasBody || (v.verifier.total > 0 && v.verifier.score < 0.35))) {
      grounded = false;
      answer =
        "I couldn't verify an answer against Yash's résumé or project write-ups, so I won't guess.\n\nI can answer questions about:\n" +
        HELP_LIST +
        '\n\nTry: "What is QuantTrade-AI?" or "What is his experience?"';
    }
  }
  // renumber [n] in reading order (first appearance = [1]); no gaps, no duplicates
  const renum = new Map<number, number>();
  if (grounded) for (const mt of answer.matchAll(/\[(\d+)\]/g)) if (!renum.has(Number(mt[1]))) renum.set(Number(mt[1]), renum.size + 1);
  if (grounded) {
    answer = answer.replace(/\[(\d+)\]/g, (all, d) => (renum.has(Number(d)) ? `[${renum.get(Number(d))}]` : all));
    claims = (claims ?? []).map((c) => ({ ...c, n: c.n === null ? null : renum.get(c.n) ?? c.n }));
  }
  const byOld = new Map(picked.map((c) => [cites.get(c.id)!, c]));
  const citations = [...renum.entries()]
    .filter(([old]) => byOld.has(old))
    .map(([old, n]) => ({ n, chunkId: byOld.get(old)!.id, source: byOld.get(old)!.source, href: byOld.get(old)!.href }))
    .sort((a, b) => a.n - b.n);
  real.cite = now() - t;
  detail.cite = `verifier: ${verifier.supported}/${verifier.total} claims supported (score ${verifier.score}); ${citations.length} citation(s) verified against answer markers`;

  const stages = mkStages(real, detail, undefined, Math.min(180, words * 3));
  const ms = (k: StageId[]) => round(k.reduce((s, id) => s + (real[id] ?? 0), 0), 3);
  const fusedCount = rnd ? rnd.fused.size : 0;
  const agentsRun: NonNullable<Trace['agentsRun']> = [
    { agent: 'router', role: 'Classify intent and choose simple vs compound strategy', ms: ms(['intent']), note: `${cls.intent} @ ${cls.confidence}, strategy ${compound ? 'compound' : 'simple'}` },
    { agent: 'decomposer', role: 'Split compound queries, resolve pronouns, expand domain synonyms', ms: ms(['tokenize']), note: `${subs.length} sub-quer${subs.length === 1 ? 'y' : 'ies'}, +${synAdded} synonym token(s)` },
  ];
  if (rnd) {
    agentsRun.push(
      { agent: 'retriever', role: 'BM25 and hashed-vector cosine as separate ranked lists, fused with RRF', ms: ms(['embed', 'retrieve']), note: `${subs.length} sub-quer${subs.length === 1 ? 'y' : 'ies'}, 2 lists each, RRF fused ${fusedCount} candidates` },
      { agent: 'reranker', role: 'Multi-signal rerank plus MMR diversity, pick top 4 of top 6', ms: ms(['rerank']), note: `${sel.pickedIdx.length} picked from ${new Set(sel.pickedIdx.map((i) => docs[i].chunk.source)).size} source(s), ${retrieved.length} retrieved` },
    );
  }
  agentsRun.push(
    { agent: 'critic', role: 'Coverage reflection with corrective re-retrieval', ms: ms(['plan']), note: `coverage ${cov.cov}, ${iterations.length} iteration(s)${iterations.length > 1 ? `, iteration 2 added ${iterations[1].newChunks} chunk(s)` : ''}` },
    { agent: 'writer', role: 'Compose extractive answer with aligned [n] citations', ms: ms(['generate']), note: `${words} words, ${picked.length} chunk(s)${compound ? `, ${subs.length} parts` : ''}` },
    { agent: 'verifier', role: 'Check each claim against its cited chunk, drop unsupported', ms: ms(['cite']), note: `${verifier.supported}/${verifier.total} claims supported, score ${verifier.score}, grounded=${grounded}` },
  );

  return {
    query,
    intent: cls.intent,
    intentConfidence: cls.confidence,
    guard: { ok: true, note: 'passed' },
    queryTokens: qt,
    chunksTotal: corpus.length,
    corpusTokens: corpus.reduce((s, c) => s + c.tokens, 0),
    retrieved,
    stages,
    answer,
    answerTokens: splitTokens(answer),
    citations,
    followups: FOLLOWUPS[grounded ? cls.intent : 'unknown'].slice(0, 3),
    grounded,
    totalMs: stages.reduce((s, x) => s + x.ms, 0),
    subQueries: subs.map((s, k) => ({
      q: s.q,
      tokens: s.tokens,
      topIds: sel.ranked.filter((r) => r.s > 0 && r.per[k] >= 0.3).sort((a, b) => b.per[k] - a.per[k]).slice(0, 3).map((r) => docs[r.i].chunk.id),
    })),
    iterations,
    fusion: { method: 'rrf', k: RRF_K, lists: rnd?.lists.length ?? 0, fused: fusedCount },
    claims,
    verifier,
    agentsRun,
  };
}
