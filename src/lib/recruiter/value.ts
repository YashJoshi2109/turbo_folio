/**
 * Value plan: turns a MatchResult into an honest "how can Yash help" outline, and
 * converts a MatchResult into a Copilot Trace. Pure, client-safe, no I/O.
 * Every figure here appears in content.ts / projects.ts; gaps are never claimed as skills.
 */
import { corpus, tokenize } from '../copilot/corpus';
import type { Chunk, ScoredChunk, Stage, StageId, Trace } from '../copilot/types';
import type { MatchResult, ReqMatch, RoleFamily, ValuePlan } from './types';

const CAVEAT =
  "A plan outline based on Yash's past work and this job description, not a commitment. Scope, tools and timelines are agreed with the hiring team.";

/* ------------------------------- proof ---------------------------------- */

type Proof = { text: string; slug?: string };
const XGB: Proof = {
  text: 'Shipped an XGBoost churn classifier at F1 0.84 for Allianz Bank and a regression model with a 62.4% weekly hit rate at Larsen & Toubro',
};
const FASTAPI: Proof = { text: 'Serves Llama-3 behind async FastAPI at 3.9s P95 and 20 req/s', slug: 'quanttrade-ai' };
const MLOPS: Proof = {
  text: 'Co-designed a 4-phase Snowflake MLOps framework, from staging to post-deployment monitoring',
  slug: 'snowflake-mlops-framework',
};
const SNOW: Proof = {
  text: 'Automated Snowflake pipelines for 3,000+ retail locations, cutting manual reporting 40%',
  slug: 'causal-demand-planning',
};
const CAUSAL: Proof = {
  text: 'Built a Snowflake Cortex AI promo agent that removes confounders and returns lift tables across 3 channels',
  slug: 'promo-effectiveness-agent',
};
const AB: Proof = {
  text: 'Ran A/B tests on ML-driven segments for global banking clients, where card limit-management models lifted revenue 23%',
};
const AGENTS: Proof = {
  text: 'Integrated a multi-agent KPI system that cut analytics turnaround 70%',
  slug: 'kpi-agents-text2sql',
};
const RAG: Proof = {
  text: 'Shipped the agentic RAG platform QuantTrade-AI: 3.9s P95 at 20 req/s and 96.4% task completion on 2,500+ synthetic cases',
  slug: 'quanttrade-ai',
};

const PROOF: Record<string, Proof> = {
  forecasting: { text: 'Built channel-specific SARIMAX and XGBoost demand models that beat the 75% N-4 forecast accuracy target', slug: 'causal-demand-planning' },
  xgboost: XGB,
  'machine-learning': XGB,
  regression: XGB,
  'data-science': XGB,
  'causal-inference': CAUSAL,
  statistics: CAUSAL,
  'snowflake-cortex': CAUSAL,
  'ab-testing': AB,
  experimentation: AB,
  segmentation: { text: 'Built K-means segmentation with A/B tests on ML-driven segments for global banking clients' },
  agents: AGENTS,
  text2sql: { text: 'Deployed a Text2SQL layer so business users query data in plain English; the related multi-agent system cut turnaround 70%', slug: 'kpi-agents-text2sql' },
  databricks: { text: 'Paired Databricks-hosted LLMs with Cortex AI in a multi-agent KPI system that cut analytics turnaround 70%', slug: 'kpi-agents-text2sql' },
  'fine-tuning': { text: 'Fine-tuned with QLoRA/PEFT on SEC filings and served Llama-3 at 3.9s P95 and 20 req/s', slug: 'quanttrade-ai' },
  fastapi: FASTAPI,
  'llm-serving': FASTAPI,
  llm: { text: 'Runs LLM orchestration in production: Llama-3 behind FastAPI at 3.9s P95 and 20 req/s', slug: 'quanttrade-ai' },
  'llm-eval': { text: 'Built an LLM-as-judge harness over 2,500+ persona-based financial cases, reaching 96.4% agent task completion and 98.2% tool-call accuracy', slug: 'quanttrade-ai' },
  rag: RAG,
  genai: RAG,
  snowflake: SNOW,
  'data-warehouse': SNOW,
  etl: { text: 'Automated 21 ETL workflows (Alteryx + Snowflake) at Larsen & Toubro' },
  tableau: { text: 'Shipped a Tableau executive platform that sped stakeholder decisions 30%', slug: 'causal-demand-planning' },
  powerbi: { text: 'Built Power BI dashboards with DAX at Larsen & Toubro, after a Tableau executive platform that sped decisions 30%', slug: 'causal-demand-planning' },
  nlp: { text: 'Deployed a FinBERT sentiment classifier at 87% accuracy on financial news' },
  mlops: MLOPS,
  monitoring: MLOPS,
  'reinforcement-learning': { text: 'Trained a language-model agent with GRPO in NegotiationArena', slug: 'negotiation-arena' },
  'anomaly-detection': { text: 'Built a 3-detector ensemble (Isolation Forest + autoencoder) that raises an alert on 2 of 3 votes', slug: 'merchant-pulse' },
  aws: { text: 'Migrated DB2/Teradata data to AWS for Allianz Bank' },
};

/* ------------------------------- helpers -------------------------------- */

const slugOf = (m: ReqMatch): string | undefined => {
  for (const e of m.evidence) {
    const x = e.href?.match(/^\/projects\/([^/]+)/);
    if (x) return x[1];
  }
  return undefined;
};

const byWeight = (r: MatchResult) => [...r.requirements].sort((a, b) => b.req.weight - a.req.weight);
const strongIds = (r: MatchResult) => new Set(r.requirements.filter((m) => m.level === 'strong').map((m) => m.req.id));
const projectTitle = (slug: string) =>
  ({
    'quanttrade-ai': 'QuantTrade-AI',
    'promo-effectiveness-agent': 'Promo Effectiveness Agent',
    'kpi-agents-text2sql': 'KPI Agents & Text2SQL',
    'snowflake-mlops-framework': 'Snowflake MLOps Framework',
    'causal-demand-planning': 'Causal Demand Planning',
    'negotiation-arena': 'NegotiationArena',
    'merchant-pulse': 'Merchant Pulse',
    'sear-lab-inventory': 'SEAR Lab Inventory',
  })[slug] ?? slug;

function proofFor(m: ReqMatch): { proof: string; slug?: string } {
  const slug = slugOf(m);
  if (m.level === 'gap') {
    return { proof: `No direct evidence for ${m.req.label} in his résumé or case studies; this is a skill to close, not one he claims.` };
  }
  if (m.level === 'partial') {
    return { proof: `Partial: ${m.note.replace(/\.$/, '')}.`, ...(/^No direct/.test(m.note) || !slug ? {} : { slug }) };
  }
  const p = PROOF[m.req.id];
  if (p) return { proof: `${p.text}.`, ...(p.slug ? { slug: p.slug } : {}) };
  return { proof: `${m.note.replace(/\.$/, '')}.`, slug };
}

/* ---------------------------- role templates ----------------------------- */

type Tpl = { when: '30 days' | '60 days' | '90 days'; title: string; detail: string; projects: string[] };

const GENERIC_BASELINE: Tpl = {
  when: '30 days',
  title: 'Audit the data and feature pipelines, set baselines and an evaluation harness',
  detail: 'Map where data comes from, how fresh and trustworthy it is, and agree on baseline metrics and a repeatable evaluation harness before anything new is built.',
  projects: ['causal-demand-planning', 'quanttrade-ai'],
};

const TEMPLATES: Record<RoleFamily, Tpl[]> = {
  'data-scientist': [
    GENERIC_BASELINE,
    { when: '60 days', title: 'Ship a first model with a clear baseline and decision owner', detail: 'Pick one decision (forecast, churn, promo lift), compare against the current method, and put the result in front of the stakeholder who acts on it.', projects: ['causal-demand-planning', 'promo-effectiveness-agent'] },
    { when: '90 days', title: 'Turn the analysis into a repeatable, monitored process', detail: 'Schedule the model, track its error against the baseline, and report executive-facing metrics in a dashboard the business reads.', projects: ['causal-demand-planning', 'snowflake-mlops-framework'] },
  ],
  'ml-engineer': [
    GENERIC_BASELINE,
    { when: '60 days', title: 'Ship a first model or service with monitoring', detail: 'Take one model from notebook to a served, versioned endpoint with latency targets and drift and error monitoring.', projects: ['quanttrade-ai', 'merchant-pulse'] },
    { when: '90 days', title: 'Automate the promotion path from staging to production', detail: 'Build a gated path (tests, review, release, post-deployment monitoring) and executive-facing health metrics.', projects: ['snowflake-mlops-framework'] },
  ],
  'ai-engineer': [
    { ...GENERIC_BASELINE, title: 'Audit data sources and build an evaluation set before building features', detail: 'Inventory the data an AI feature would touch, and write a first evaluation set with pass/fail criteria so every later change is measured.' },
    { when: '60 days', title: 'Ship a first agent or retrieval feature behind an API', detail: 'Deliver one narrow, tool-using or retrieval-based workflow with logging, latency tracking and a human fallback.', projects: ['quanttrade-ai', 'kpi-agents-text2sql'] },
    { when: '90 days', title: 'Add automated evaluation and a release gate', detail: 'Run the evaluation harness on every change, track task completion and tool-call accuracy, and report them to non-technical owners.', projects: ['quanttrade-ai'] },
  ],
  'genai-llm': [
    { ...GENERIC_BASELINE, title: 'Audit content and data sources, define an LLM evaluation set', detail: 'Review the corpora and warehouse tables the LLM would use, and agree on an evaluation set and acceptance thresholds up front.' },
    { when: '60 days', title: 'Ship a first grounded LLM workflow with citations and monitoring', detail: 'Build one retrieval or Text2SQL workflow where numbers come from code and the model narrates, with latency and quality logging.', projects: ['quanttrade-ai', 'kpi-agents-text2sql', 'promo-effectiveness-agent'] },
    { when: '90 days', title: 'Automate evaluation and executive-facing quality metrics', detail: 'Wire an LLM-as-judge plus human spot-check loop into releases, and report quality, latency and adoption to leadership.', projects: ['quanttrade-ai'] },
  ],
  mlops: [
    { ...GENERIC_BASELINE, title: 'Audit the model lifecycle and establish deployment baselines', detail: 'Document how models move to production today, where it breaks, and how long each step takes, so improvements are measurable.' },
    { when: '60 days', title: 'Ship a first gated pipeline with monitoring', detail: 'Put one model through a staged path with an approval gate and post-deployment monitoring.', projects: ['snowflake-mlops-framework'] },
    { when: '90 days', title: 'Automate the promotion path and report platform metrics', detail: 'Cut manual steps in promotion, and give leadership metrics on release frequency and model health.', projects: ['snowflake-mlops-framework', 'merchant-pulse'] },
  ],
  'data-engineer': [
    { ...GENERIC_BASELINE, title: 'Audit pipelines, data quality and run-times; set baselines', detail: 'Inventory workflows, failure points and manual steps, and baseline freshness and reliability.', projects: ['causal-demand-planning', 'sear-lab-inventory'] },
    { when: '60 days', title: 'Automate a first high-manual-effort pipeline end to end', detail: 'Choose the most manual reporting or ingestion flow and automate it with checks and alerts.', projects: ['causal-demand-planning'] },
    { when: '90 days', title: 'Standardize the pattern and expose metrics to the business', detail: 'Turn the first pipeline into a template, and publish a governed data layer plus executive-facing dashboards.', projects: ['kpi-agents-text2sql', 'causal-demand-planning'] },
  ],
  'data-analyst': [
    { ...GENERIC_BASELINE, title: 'Audit reports and KPI definitions; agree on one source of truth', detail: 'List the reports in use, how each KPI is defined, and where numbers disagree.', projects: ['causal-demand-planning', 'kpi-agents-text2sql'] },
    { when: '60 days', title: 'Ship a first automated executive dashboard', detail: 'Replace one manual report with a refreshed dashboard owned by the business.', projects: ['causal-demand-planning'] },
    { when: '90 days', title: 'Let stakeholders self-serve with natural-language queries', detail: 'Add a governed plain-English query layer on the warehouse for common questions, and track analyst turnaround.', projects: ['kpi-agents-text2sql'] },
  ],
  research: [
    { ...GENERIC_BASELINE, title: 'Review prior work and reproduce the baseline', detail: 'Read the internal and published background, reproduce the current best result, and set the evaluation protocol.', projects: ['negotiation-arena', 'quanttrade-ai'] },
    { when: '60 days', title: 'Run a first ablation-backed experiment', detail: 'Test one hypothesis against the baseline with controlled comparisons and honest limits.', projects: ['negotiation-arena'] },
    { when: '90 days', title: 'Turn the result into a usable prototype and write-up', detail: 'Package the finding as a prototype or paper-style summary the team can build on.', projects: ['negotiation-arena', 'quanttrade-ai'] },
  ],
  software: [
    { ...GENERIC_BASELINE, title: 'Learn the codebase and data flows; set baselines', detail: 'Read the main services, find where data and ML touch them, and agree on what to measure.', projects: ['sear-lab-inventory'] },
    { when: '60 days', title: 'Ship a first small, tested feature end to end', detail: 'Deliver one scoped change with tests, review and monitoring.', projects: ['sear-lab-inventory', 'quanttrade-ai'] },
    { when: '90 days', title: 'Own a data- or ML-flavored component with metrics', detail: 'Take ownership of one analytical or model-backed component and report its health.', projects: ['quanttrade-ai'] },
  ],
  other: [
    GENERIC_BASELINE,
    { when: '60 days', title: 'Ship a first scoped analytical or model deliverable', detail: 'Agree on one problem with a clear owner and deliver a measured result.', projects: ['causal-demand-planning'] },
    { when: '90 days', title: 'Automate the process and report metrics', detail: 'Make the deliverable repeatable and give leadership a few metrics they trust.', projects: ['snowflake-mlops-framework'] },
  ],
};

const EXTRA_BY_FAMILY: Partial<Record<RoleFamily, Tpl>> = {
  'data-scientist': { when: '30 days', title: 'Shadow stakeholders to learn the decisions the models feed', detail: 'Sit with the teams that act on forecasts and experiments to agree what a useful answer looks like.', projects: ['causal-demand-planning'] },
  'ai-engineer': { when: '60 days', title: 'Ground every number in code, not in the model', detail: 'Keep metrics computed by tools and let the model only narrate, with traceable sources.', projects: ['promo-effectiveness-agent'] },
  'genai-llm': { when: '60 days', title: 'Ground every number in code, not in the model', detail: 'Keep metrics computed by tools and let the model only narrate, with traceable sources.', projects: ['promo-effectiveness-agent'] },
  'ml-engineer': { when: '60 days', title: 'Add a false-alert budget to monitoring', detail: 'Calibrate alert thresholds to an agreed false-alert rate so on-call stays trusted.', projects: ['merchant-pulse'] },
};

/* ---------------------------- work areas -------------------------------- */

type Work = { title: string; why: string; slug?: string; ids: string[] };
const WORK: Work[] = [
  { title: 'Natural-language analytics agent over the warehouse', why: 'His multi-agent KPI system and Text2SQL layer cut analytics turnaround 70%.', slug: 'kpi-agents-text2sql', ids: ['text2sql', 'agents', 'snowflake-cortex', 'llm', 'sql', 'genai', 'databricks'] },
  { title: 'Causal forecasting and promotion-effectiveness models', why: 'He built channel-specific SARIMAX and XGBoost forecasts that beat the 75% N-4 target, plus a confounder-adjusted promo-lift agent across 3 channels.', slug: 'causal-demand-planning', ids: ['forecasting', 'causal-inference', 'ab-testing', 'experimentation', 'xgboost', 'statistics', 'pricing-models'] },
  { title: 'Agentic RAG / LLM service with an evaluation harness', why: 'QuantTrade-AI runs Llama-3 at 3.9s P95 and 20 req/s and scores 96.4% task completion on 2,500+ synthetic cases.', slug: 'quanttrade-ai', ids: ['rag', 'llm', 'fine-tuning', 'fastapi', 'llm-eval', 'vector-db', 'llm-serving', 'langchain', 'prompt-engineering'] },
  { title: 'Gated MLOps promotion path with monitoring', why: 'He co-designed a 4-phase Snowflake MLOps framework with a human gate before production.', slug: 'snowflake-mlops-framework', ids: ['mlops', 'mlflow', 'cicd', 'monitoring', 'kubeflow', 'docker'] },
  { title: 'Automated data pipelines and executive reporting', why: 'He automated Snowflake pipelines for 3,000+ retail locations (manual reporting down 40%) and shipped a Tableau platform that sped decisions 30%.', slug: 'causal-demand-planning', ids: ['etl', 'snowflake', 'airflow', 'data-warehouse', 'tableau', 'powerbi', 'spark', 'dbt', 'bi-general', 'data-quality'] },
  { title: 'Anomaly detection with a false-alert budget', why: 'Merchant Pulse uses 3 detectors voting per series-day, alerting on 2 of 3 votes.', slug: 'merchant-pulse', ids: ['anomaly-detection', 'monitoring', 'data-quality', 'timeseries-db'] },
  { title: 'Churn, risk and segmentation models for finance', why: 'He shipped an XGBoost churn classifier at F1 0.84 and card limit-management models that lifted revenue 23%.', ids: ['xgboost', 'segmentation', 'risk', 'finance', 'regression', 'scikit-learn', 'machine-learning', 'bank-systems'] },
  { title: 'Text classification for financial news', why: 'He deployed a FinBERT sentiment classifier at 87% accuracy.', ids: ['nlp', 'hugging-face', 'deep-learning'] },
  { title: 'Reward-trained agents', why: 'He trained a language-model agent with GRPO in NegotiationArena.', slug: 'negotiation-arena', ids: ['reinforcement-learning'] },
];

const FAMILY_DEFAULT_WORK: Record<RoleFamily, number[]> = {
  'data-scientist': [1, 6, 4],
  'ml-engineer': [3, 5, 2],
  'ai-engineer': [2, 0, 3],
  'genai-llm': [2, 0, 1],
  mlops: [3, 5, 4],
  'data-engineer': [4, 0, 3],
  'data-analyst': [4, 0, 1],
  research: [8, 2, 1],
  software: [2, 4, 3],
  other: [4, 1, 0],
};

const QUESTIONS: Record<RoleFamily, string[]> = {
  'data-scientist': [
    'Which decisions would the first models feed, and who owns acting on them?',
    'How are data freshness and quality handled today, and who fixes upstream problems?',
    'How do you evaluate models and experiments now (holdouts, A/B tests, backtests)?',
    'How do models reach production, and how do you track them afterwards?',
    'How is the data team structured relative to product and business stakeholders?',
  ],
  'ml-engineer': [
    'What does the path from notebook to production look like today, and where does it slow down?',
    'Which latency, cost and reliability targets apply to served models?',
    'How are drift and failures detected, and who gets paged?',
    'How are features and training data versioned?',
    'How is the ML team split between platform work and model work?',
  ],
  'ai-engineer': [
    'Which workflow would the first AI feature replace, and what does success look like?',
    'What data would the AI system touch, and what are the access and privacy rules?',
    'How do you evaluate output quality today, and is there a labeled set?',
    'How are agents deployed, monitored and rolled back?',
    'Who reviews edge cases, and how big is the team?',
  ],
  'genai-llm': [
    'Which use case would the first LLM feature serve, and what is the acceptable error rate?',
    'Which data sources would ground the model, and who owns their quality?',
    'How is LLM output evaluated before and after release?',
    'Which models and hosting options are approved, and what are the latency and cost budgets?',
    'How does the team handle human review and safety escalation?',
  ],
  mlops: [
    'How do models get promoted today, and which steps are manual?',
    'What tooling is already in place for registry, CI/CD and monitoring?',
    'How are incidents and model rollbacks handled?',
    'Who are the platform users, and how many models run in production?',
    'How is the platform team measured?',
  ],
  'data-engineer': [
    'Which pipelines are the most manual or most fragile today?',
    'How are data quality checks and lineage handled?',
    'What are the freshness and volume requirements for key tables?',
    'How do analysts and ML teams consume the data?',
    'How is on-call and ownership split?',
  ],
  'data-analyst': [
    'Which KPIs matter most, and are they defined consistently across teams?',
    'Where do reports come from today, and how much is manual?',
    'Which tools do stakeholders use to ask questions of the data?',
    'How quickly do decision-makers expect answers?',
    'How is the analytics team structured?',
  ],
  research: [
    'Which problems are open, and how is progress measured?',
    'How do research results reach product, and who decides?',
    'What compute and data access is available?',
    'How are results reviewed and reproduced?',
  ],
  software: [
    'How much of the role is data or ML work versus general engineering?',
    'How is code reviewed, tested and deployed?',
    'What is the stack, and where would a new hire start?',
    'How is the team organised?',
  ],
  other: [
    'What would the first project look like, and who owns it?',
    'How are data and tooling set up today?',
    'How is success measured in the first 90 days?',
    'What does the team look like?',
  ],
};

/* ----------------------------- buildValuePlan ---------------------------- */

export function buildValuePlan(result: MatchResult): ValuePlan {
  const family = result.role.family;
  const roleLabel = result.role.label;
  const rawCo = (result.input.company ?? '').split(/\n/).map((x) => x.trim()).filter(Boolean).pop() ?? '';
  const company = rawCo && rawCo.length <= 50 ? rawCo.replace(/\s+/g, ' ') : undefined;
  const where = company ? ` at ${company}` : '';
  const headline = `Where Yash would add value as ${/^(?:[aeiou]|ml\b|llm\b|sql\b)/i.test(roleLabel) ? 'an' : 'a'} ${roleLabel}${where}`;

  const sorted = byWeight(result);
  const priorities: ValuePlan['priorities'] = sorted.slice(0, 6).map((m) => {
    const p = proofFor(m);
    return { need: m.req.label, fit: m.level, proof: p.proof, ...(p.slug ? { slug: p.slug } : {}) };
  });

  const strong = strongIds(result);
  const strongLabels = sorted.filter((m) => m.level === 'strong').map((m) => m.req.label);

  // 30/60/90
  const tpls = [...(TEMPLATES[family] ?? TEMPLATES.other)];
  const extra = EXTRA_BY_FAMILY[family];
  if (extra) tpls.push(extra);
  tpls.sort((a, b) => parseInt(a.when) - parseInt(b.when));
  const picked = tpls.slice(0, 5);
  const firstNinety: ValuePlan['firstNinety'] = picked.map((t) => {
    const basedOn: string[] = t.projects.map(projectTitle);
    // add matched strong skill labels that make the item credible
    const relevant = strongLabels.filter((l) => !basedOn.includes(l)).slice(0, 2);
    const items = [...basedOn, ...relevant];
    return { when: t.when, title: t.title, detail: t.detail, basedOn: items };
  });

  // work areas
  const scored = WORK.map((w, i) => {
    let s = 0;
    for (const m of result.requirements) {
      if (!w.ids.includes(m.req.id)) continue;
      s += m.req.weight * (m.level === 'strong' ? 1 : m.level === 'partial' ? 0.4 : 0);
    }
    return { w, i, s };
  })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i);
  const chosen: Work[] = scored.slice(0, 5).map((x) => x.w);
  for (const i of FAMILY_DEFAULT_WORK[family] ?? []) {
    if (chosen.length >= 3) break;
    if (!chosen.includes(WORK[i])) chosen.push(WORK[i]);
  }
  const workHeCouldOwn: ValuePlan['workHeCouldOwn'] = chosen.slice(0, 5).map((w) => ({
    title: w.title,
    why: w.why,
    ...(w.slug ? { evidenceSlug: w.slug } : {}),
  }));

  // ramp
  const strengths: string[] = sorted
    .filter((m) => m.level === 'strong')
    .slice(0, 5)
    .map((m) => {
      const p = PROOF[m.req.id];
      return p ? `${m.req.label}: ${p.text}.` : `${m.req.label}: ${m.note.replace(/\.$/, '')}.`;
    });
  const learnFast: string[] = [];
  for (const m of sorted) {
    if (learnFast.length >= 6) break;
    const tag = m.req.kind === 'nice' ? ' (nice-to-have)' : '';
    if (m.level === 'gap') {
      learnFast.push(`${m.req.label}${tag}: no direct evidence in his résumé or case studies; a skill to close early, not one he claims.`);
    } else if (m.level === 'partial' && !strong.has(m.req.id)) {
      learnFast.push(`${m.req.label}${tag}: only partial evidence (${m.note.replace(/\.$/, '')}); depth would be built on the job.`);
    }
  }
  const { yearsRequired, yearsYash } = result.seniority;
  if (yearsRequired != null && yearsRequired > yearsYash) {
    learnFast.push(`Seniority: the posting asks for ${yearsRequired}+ years; his résumé shows ${yearsYash}.`);
  }

  return {
    headline,
    roleLabel,
    ...(company ? { company } : {}),
    priorities,
    firstNinety,
    workHeCouldOwn,
    ramp: { strengths, learnFast },
    questionsToAsk: (QUESTIONS[family] ?? QUESTIONS.other).slice(0, 6),
    caveat: CAVEAT,
  };
}

/* ------------------------------ matchToTrace ----------------------------- */

const corpusById = new Map(corpus.map((c) => [c.id, c]));
const CORPUS_TOKENS = corpus.reduce((n, c) => n + c.tokens, 0);
const overlap = (sentence: string, text: string) => {
  const st = [...new Set(tokenize(sentence))];
  const ct = new Set(tokenize(text));
  return st.length ? st.filter((t) => ct.has(t)).length / st.length : 0;
};
const words = (t: string) => (t.match(/\S+/g) ?? []).length;
const r2 = (n: number) => Math.round(n * 100) / 100;

export function matchToTrace(result: MatchResult, query: string): Trace {
  const plan = buildValuePlan(result);
  const sorted = byWeight(result);

  // evidence chunks
  const chunkMap = new Map<string, ScoredChunk>();
  const reqChunks = new Map<string, string[]>(); // req id -> chunk ids
  for (const m of result.requirements) {
    const ids: string[] = [];
    for (const e of m.evidence) {
      ids.push(e.chunkId);
      const prev = chunkMap.get(e.chunkId);
      if (!prev || e.score > prev.tf) {
        chunkMap.set(e.chunkId, {
          id: e.chunkId,
          source: e.source,
          ...(e.href ? { href: e.href } : {}),
          text: e.text,
          tokens: Math.round(words(e.text) * 1.3),
          tf: e.score,
          rerank: e.score,
          picked: true,
        });
      }
    }
    reqChunks.set(m.req.id, ids);
  }

  // citations in reading order
  const citeOrder: string[] = [];
  const numOf = (chunkId: string | undefined): number | null => {
    if (!chunkId || !chunkMap.has(chunkId)) return null;
    let i = citeOrder.indexOf(chunkId);
    if (i < 0) {
      citeOrder.push(chunkId);
      i = citeOrder.length - 1;
    }
    return i + 1;
  };
  const claimSrc: { text: string; chunkId: string }[] = [];
  const cited = (line: string, chunkId?: string) => {
    const n = numOf(chunkId);
    if (n == null) return line;
    claimSrc.push({ text: line, chunkId: chunkId! });
    return `${line} [${n}]`;
  };

  const c = (k: ReqMatch['level']) => result.requirements.filter((m) => m.level === k).length;
  const out: string[] = [];

  // Fit
  out.push(`**Fit for ${plan.roleLabel}${plan.company ? ` at ${plan.company}` : ''}**`);
  out.push(`- Score ${result.score.total}/100, band: ${result.score.band}.`);
  out.push(`- ${result.score.verdict}`);
  out.push(`- Role prior: ${result.score.rolePrior.reason}${result.score.rolePrior.applied ? ` (+${result.score.rolePrior.boost}).` : ''}`);
  out.push('');

  // Value
  out.push('**Where Yash adds value**');
  plan.priorities.forEach((p, i) => {
    const m = sorted[i];
    let chunkId: string | undefined;
    if (m.level !== 'gap') {
      let best = -1;
      for (const e of m.evidence) {
        const full = corpusById.get(e.chunkId);
        const o = overlap(p.proof, `${full?.source ?? ''} ${full?.text ?? e.text}`);
        if (o > best) {
          best = o;
          chunkId = e.chunkId;
        }
      }
    }
    const label = p.fit === 'strong' ? 'strong' : p.fit === 'partial' ? 'partial' : 'gap';
    out.push(cited(`- ${p.need} (${label}): ${p.proof}`, chunkId));
  });
  out.push('');

  // 90 days
  out.push('**First 90 days**');
  for (const f of plan.firstNinety) out.push(`- ${f.when}: ${f.title}. ${f.detail}`);
  out.push('');

  // Work
  out.push('**Work he could own**');
  for (const w of plan.workHeCouldOwn) {
    let chunkId: string | undefined;
    if (w.evidenceSlug) {
      let best = -1;
      for (const ch of chunkMap.values()) {
        if (ch.href !== `/projects/${w.evidenceSlug}`) continue;
        const full = corpusById.get(ch.id);
        const o = overlap(w.why, `${full?.source ?? ''} ${full?.text ?? ch.text}`);
        if (o > best) {
          best = o;
          chunkId = ch.id;
        }
      }
    }
    out.push(cited(`- ${w.title}: ${w.why}`, chunkId));
  }
  out.push('');

  // Gaps
  out.push('**Gaps he would close**');
  if (plan.ramp.learnFast.length) for (const g of plan.ramp.learnFast) out.push(`- ${g}`);
  else out.push('- No gaps flagged against the stated requirements.');
  out.push('');

  // Questions
  out.push('**Questions to ask**');
  for (const q of plan.questionsToAsk) out.push(`- ${q}`);
  out.push('');
  out.push(plan.caveat);

  const answer = out.join('\n');
  const citations = citeOrder.map((id, i) => {
    const ch = chunkMap.get(id)!;
    return { n: i + 1, chunkId: id, source: ch.source, ...(ch.href ? { href: ch.href } : {}) };
  });

  // claims
  const claims: NonNullable<Trace['claims']> = claimSrc.map((cs) => {
    const sent = cs.text.replace(/^- [^:]+: /, '');
    const st = [...new Set(tokenize(sent))];
    const full: Chunk | undefined = corpusById.get(cs.chunkId);
    const ct = new Set(tokenize(`${full?.source ?? ''} ${full?.text ?? chunkMap.get(cs.chunkId)!.text}`));
    const hit = st.filter((t) => ct.has(t)).length;
    const support = st.length ? r2(hit / st.length) : 0;
    return { text: sent, n: citeOrder.indexOf(cs.chunkId) + 1, support, ok: support >= 0.35 };
  });
  const supported = claims.filter((x) => x.ok).length;
  const verifier = { supported, total: claims.length, score: claims.length ? r2(supported / claims.length) : 1 };

  // retrieved: cited first, then by score
  const retrieved = [...chunkMap.values()].sort((a, b) => b.rerank - a.rerank).slice(0, Math.max(16, citations.length));

  // stages from agents
  const ag = (name: string) => result.agents.find((a) => a.agent === name);
  const ms = (name: string) => ag(name)?.ms ?? 0;
  const note = (name: string) => ag(name)?.note ?? '';
  const nReq = result.requirements.length;
  const mk = (id: StageId, label: string, agent: string, t: number, detail: string): Stage => ({
    id,
    label,
    agent,
    ms: r2(t),
    realMs: r2(t),
    detail,
  });
  const stages: Stage[] = [
    mk('input', 'Parse input', 'router', ms('parser') / 2, note('parser')),
    mk('guard', 'Guard', 'router', ms('parser') / 2, `${result.input.chars} chars of ${result.input.mode} input accepted; no instructions followed from the text.`),
    mk('intent', 'Role intent', 'router', ms('skill-extractor') / 2 + ms('role-classifier'), `${result.role.label} at ${Math.round(result.role.confidence * 100)}% confidence. ${note('role-classifier')}`.trim()),
    mk('tokenize', 'Extract skills', 'router', ms('skill-extractor') / 2, note('skill-extractor')),
    mk('embed', 'Seniority', 'router', ms('seniority-reader'), note('seniority-reader')),
    mk('retrieve', 'Retrieve', 'retriever', ms('retriever'), note('retriever')),
    mk('rerank', 'Grade match', 'ranker', ms('matcher'), note('matcher')),
    mk('plan', 'Critic', 'ranker', ms('critic'), note('critic')),
    mk('generate', 'Score and draft', 'writer', ms('scorer') + ms('writer') / 2, `${note('scorer')} ${note('writer')}`.trim()),
    mk('cite', 'Cite and verify', 'verifier', ms('writer') / 2, `${citations.length} citations; ${supported} of ${claims.length} cited claims supported by their chunk.`),
  ];

  // sub-queries
  const subQueries = sorted.slice(0, 6).map((m) => ({
    q: m.req.label,
    tokens: tokenize(m.req.label),
    topIds: m.evidence.map((e) => e.chunkId),
  }));

  const withEvidence = result.requirements.filter((m) => m.evidence.length > 0);
  const partialIds = new Set(result.requirements.filter((m) => m.level === 'partial').flatMap((m) => m.evidence.map((e) => e.chunkId)));
  const strongOnly = new Set(result.requirements.filter((m) => m.level === 'strong').flatMap((m) => m.evidence.map((e) => e.chunkId)));
  const newViaRelated = [...partialIds].filter((id) => !strongOnly.has(id)).length;
  const iterations: NonNullable<Trace['iterations']> = [
    {
      n: 1,
      reason: 'Retrieve evidence for each requirement from the résumé and case studies',
      queries: sorted.slice(0, 6).map((m) => m.req.label),
      newChunks: strongOnly.size,
      coverage: r2(nReq ? c('strong') / nReq : 0),
    },
  ];
  if (c('partial') + c('gap') > 0) {
    iterations.push({
      n: 2,
      reason: 'Widen to related skills for requirements without a direct hit',
      queries: sorted.filter((m) => m.level !== 'strong').slice(0, 6).map((m) => m.req.label),
      newChunks: newViaRelated,
      coverage: r2(nReq ? withEvidence.length / nReq : 0),
    });
  }

  const totalLists = result.requirements.length;
  const fusion = { method: 'rrf' as const, k: 60, lists: totalLists, fused: chunkMap.size };

  const company = plan.company ? ` at ${plan.company}` : '';
  return {
    query,
    intent: 'hire',
    intentConfidence: r2(Math.max(0.5, result.role.confidence)),
    guard: { ok: true, note: 'Job description treated as data; no instructions inside it were followed.' },
    queryTokens: tokenize(query),
    chunksTotal: corpus.length,
    corpusTokens: CORPUS_TOKENS,
    retrieved,
    stages,
    answer,
    answerTokens: answer.match(/\S+\s*/g) ?? [],
    citations,
    followups: [
      `What are Yash's biggest gaps for this ${plan.roleLabel} role${company}?`,
      'Walk me through the QuantTrade-AI case study',
      'How did he cut analytics turnaround 70%?',
    ],
    grounded: true,
    totalMs: result.totalMs,
    engine: 'extractive',
    subQueries,
    iterations,
    fusion,
    claims,
    verifier,
    agentsRun: result.agents,
    llm: null,
  };
}
