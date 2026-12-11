/* Run: npx tsx scripts/value-sanity.ts */
import { analyze } from '../src/lib/recruiter/match';
import { buildValuePlan, matchToTrace } from '../src/lib/recruiter/value';
import { corpus } from '../src/lib/copilot/corpus';
import type { AnalyzeInput } from '../src/lib/recruiter/types';

const cases: { name: string; text: string }[] = [
  {
    name: 'Data Scientist',
    text: `Senior Data Scientist
Acme Retail is hiring a Data Scientist to drive pricing and promotion decisions.
Responsibilities:
- Build forecasting and causal inference models for demand planning and promotions
- Design and analyze A/B tests and quasi-experiments
- Partner with stakeholders and present insights in Tableau dashboards
Requirements:
- 5+ years of experience in data science or applied statistics
- Strong Python and SQL; experience with scikit-learn, XGBoost and time series forecasting
- Experience with Snowflake or Databricks
Nice to have:
- Experience with LLMs or NLP
- Familiarity with MLflow and Airflow`,
  },
  {
    name: 'ML Engineer',
    text: `Machine Learning Engineer
We need an ML engineer to productionize deep learning models.
Required qualifications:
- 4+ years building ML systems in production
- Python, PyTorch or TensorFlow, Docker, Kubernetes
- CI/CD, MLflow, model monitoring and drift detection
- Experience with AWS (SageMaker) and FastAPI model serving
Preferred:
- Spark, Airflow, feature stores
- Kubeflow`,
  },
  {
    name: 'AI/LLM Engineer',
    text: `AI Engineer, LLM Applications
You will build generative AI products: RAG pipelines, agentic workflows and LLM evaluation.
You have:
- Hands-on experience with LLMs, prompt engineering, RAG and vector databases (Pinecone, FAISS)
- LangChain or LlamaIndex, fine-tuning with LoRA/QLoRA
- Python, FastAPI, evaluation frameworks (LLM-as-judge)
- 3+ years of experience
Bonus: AWS Bedrock, Text2SQL, reinforcement learning`,
  },
  {
    name: 'Data Engineer',
    text: `Data Engineer
Build ETL/ELT pipelines on Snowflake and Databricks.
Must have:
- 4+ years of experience; SQL, Python, Spark (PySpark)
- Airflow, dbt, data warehousing and dimensional modeling
- Kafka or Kinesis streaming; AWS (S3, Glue, Redshift)
Preferred: Terraform, data quality frameworks (Great Expectations)`,
  },
];

const nums = (s: string) => (s.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((x) => x.replace(/,$/, ''));
const corpusText = corpus.map((c) => `${c.source} ${c.text}`).join(' ');
const corpusNums = new Set(nums(corpusText));
let fails = 0;
const fail = (m: string) => {
  fails++;
  console.log('  FAIL:', m);
};

for (const c of cases) {
  const input: AnalyzeInput = { mode: 'jd', text: c.text };
  const r = analyze(input);
  const plan = buildValuePlan(r);
  console.log(`\n=== ${c.name} ===`);
  console.log('headline:', plan.headline);
  console.log('priorities:');
  for (const p of plan.priorities) console.log(`  [${p.fit}] ${p.need}: ${p.proof}${p.slug ? ` (${p.slug})` : ''}`);
  console.log('first 90:');
  for (const f of plan.firstNinety) console.log(`  ${f.when}: ${f.title} | basedOn: ${f.basedOn.join(', ')}`);
  console.log('own:', plan.workHeCouldOwn.map((w) => w.title).join(' | '));
  console.log('learnFast:', plan.ramp.learnFast.length, 'strengths:', plan.ramp.strengths.length);

  if (plan.priorities.length < 3) fail('fewer than 3 priorities');
  if (plan.firstNinety.length < 3 || plan.firstNinety.length > 5) fail('firstNinety count');
  if (plan.workHeCouldOwn.length < 3 || plan.workHeCouldOwn.length > 5) fail('work count');
  if (plan.questionsToAsk.length < 4 || plan.questionsToAsk.length > 6) fail('question count');

  const t = matchToTrace(r, `How can Yash help with the ${r.role.label} role?`);
  const ns = t.citations.map((x) => x.n);
  if (!ns.every((n, i) => n === i + 1)) fail(`citations not contiguous: ${ns.join(',')}`);
  const used = [...t.answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  for (const n of used) if (!ns.includes(n)) fail(`[${n}] missing from citations`);
  // reading order: first appearances ascending
  const firsts: number[] = [];
  for (const n of used) if (!firsts.includes(n)) firsts.push(n);
  if (!firsts.every((n, i) => n === i + 1)) fail(`citations not in reading order: ${firsts.join(',')}`);
  for (const n of ns) if (!used.includes(n)) fail(`citation ${n} unused in answer`);
  if (t.stages.length !== 10) fail('stages != 10');
  if (/<[a-z/][^>]*>/i.test(t.answer)) fail('HTML in answer');

  // numbers: must appear in corpus, JD, or be derived counts / result scores
  const nS = r.requirements.filter((m) => m.level === 'strong').length;
  const nP = r.requirements.filter((m) => m.level === 'partial').length;
  const nG = r.requirements.filter((m) => m.level === 'gap').length;
  const derived = new Set<string>([
    '30', '60', '90', '0', '100',
    String(r.score.total), String(r.score.rolePrior.boost), String(nS), String(nP), String(nG), String(r.requirements.length),
    String(r.seniority.yearsYash), ...(r.seniority.yearsRequired != null ? [String(r.seniority.yearsRequired)] : []),
    ...nums(r.score.verdict), ...nums(r.score.rolePrior.reason),
    ...t.citations.map((x) => String(x.n)),
  ]);
  const jd = new Set(nums(c.text));
  const body = t.answer.replace(/\[\d+\]/g, '');
  const bad = [...new Set(nums(body))].filter((n) => !corpusNums.has(n) && !jd.has(n) && !derived.has(n));
  // note texts echo JD / evidence: include result-embedded numbers
  const resNums = new Set(nums(JSON.stringify({ g: r.gaps, rq: r.requirements.map((m) => m.note) })));
  const bad2 = bad.filter((n) => !resNums.has(n));
  if (bad2.length) fail(`unsupported numbers in answer: ${bad2.join(', ')}`);

  // gaps never claimed as strong
  for (const m of r.requirements.filter((x) => x.level === 'gap')) {
    const line = t.answer.split('\n').find((l) => l.includes(`${m.req.label} (`)) ?? '';
    if (/\((strong|partial)\)/.test(line)) fail(`gap ${m.req.label} shown as ${line}`);
    const pr = plan.priorities.find((p) => p.need === m.req.label);
    if (pr && pr.fit !== 'gap') fail(`gap ${m.req.label} fit=${pr.fit}`);
    if (plan.ramp.strengths.some((s) => s.startsWith(`${m.req.label}:`))) fail(`gap ${m.req.label} in strengths`);
    if (plan.firstNinety.some((f) => f.basedOn.includes(m.req.label))) fail(`gap ${m.req.label} in basedOn`);
  }
  console.log(`trace: ${t.citations.length} citations, ${t.claims?.length} claims, verifier ${JSON.stringify(t.verifier)}, ${t.retrieved.length} retrieved, ${t.answer.length} chars`);
}

console.log(fails ? `\n${fails} FAILURE(S)` : '\nALL OK');
process.exit(fails ? 1 : 0);
