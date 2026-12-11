/* Run: npx tsx scripts/recruiter-sanity.ts
 * Synthetic JDs only. Scores are computed, never targeted; assertions are structural plus a negative-control gap. */
import { analyze } from '../src/lib/recruiter/match';
import { SKILLS } from '../src/lib/recruiter/taxonomy';
import type { AnalyzeInput } from '../src/lib/recruiter/types';

type Kind = 'ai' | 'any' | 'control';
const cases: { name: string; kind: Kind; input: AnalyzeInput }[] = [
  { name: 'Data Scientist (MNC, mid)', kind: 'ai', input: { mode: 'jd', text: `Data Scientist - Retail Analytics
Globex Corporation is a global consumer-goods company. As a Data Scientist you will turn data into decisions for pricing and promotions.

What you'll do:
- Build demand forecasting and promotion-effectiveness models
- Design and analyze A/B tests and quasi-experiments; apply causal inference (difference-in-differences, propensity scores)
- Communicate findings to business stakeholders and executives

Minimum qualifications:
- 3+ years of experience in data science or advanced analytics
- Proficiency in Python and SQL; pandas, scikit-learn, XGBoost
- Strong foundation in statistics, hypothesis testing and experimentation
- Experience with time series forecasting (ARIMA, Prophet)
- Master's degree in a quantitative field

Preferred qualifications:
- Experience with Snowflake or Databricks
- Tableau or Power BI
- Exposure to LLMs or NLP` } },
  { name: 'Senior Data Scientist (MNC)', kind: 'ai', input: { mode: 'jd', text: `Senior Data Scientist, Marketplace Experimentation
Initech is hiring a Senior Data Scientist to lead experimentation and measurement.
Requirements:
- 6+ years of experience applying statistics and machine learning to product problems
- Expert in causal inference, A/B testing, experiment design, sequential testing and variance reduction (CUPED)
- Python, SQL, Spark; experience with Bayesian methods and uplift modeling
- Mentor junior data scientists and set technical direction
- Excellent stakeholder communication
Nice to have: Airflow, dbt, Looker, experimentation platforms, PhD in statistics or economics` } },
  { name: 'ML Engineer (startup)', kind: 'ai', input: { mode: 'jd', text: `Machine Learning Engineer
Series B startup (fast-paced, 0-to-1). You will own ML systems end to end.
You have:
- 3+ years building and deploying ML models to production
- Python, PyTorch, scikit-learn, XGBoost
- Docker, Kubernetes, CI/CD, FastAPI model serving
- AWS (SageMaker, S3, EC2) and MLflow for experiment tracking
- Real-time and batch inference, monitoring and drift detection
Bonus: Kafka, feature stores (Feast), Triton, Ray` } },
  { name: 'Senior ML Engineer (MNC)', kind: 'ai', input: { mode: 'jd', text: `Senior Machine Learning Engineer - Recommendations
Requirements:
- 6+ years of experience in machine learning engineering
- Deep learning with PyTorch or TensorFlow; ranking and recommender systems; embeddings
- Distributed training, GPU/CUDA optimization, low-latency model serving (Triton, TorchServe)
- Feature stores, Kafka, Flink streaming pipelines
- System design for ML at scale; mentor engineers
- AWS or GCP, Kubernetes, Terraform
Preferred: C++ or Go, Spark, A/B testing` } },
  { name: 'AI / LLM Engineer (startup)', kind: 'ai', input: { mode: 'jd', text: `AI Engineer - LLM Applications
We are building AI-native products. You will ship LLM features.
Requirements:
- 2+ years of experience building with LLMs: prompt engineering, RAG, function calling, structured outputs
- Vector databases (Pinecone, pgvector, FAISS), embeddings, reranking
- Agent frameworks: LangChain, LangGraph, LlamaIndex, CrewAI
- Python, FastAPI, async; evaluation (LLM-as-judge, RAG evaluation)
- Fine-tuning (LoRA/QLoRA) a plus
Nice to have: AWS Bedrock, guardrails, LLM observability (LangSmith, Langfuse), vLLM, TypeScript` } },
  { name: 'Senior GenAI Engineer (MNC)', kind: 'ai', input: { mode: 'jd', text: `Senior Generative AI Engineer
Requirements:
- 5+ years software or ML engineering; 2+ years with LLMs in production
- Design agentic workflows and multi-agent systems; tool calling; Model Context Protocol
- RAG at scale: chunking, hybrid search, reranking, vector search
- Evaluation harnesses, guardrails, responsible AI, prompt injection defenses
- Azure OpenAI or AWS Bedrock; Kubernetes; CI/CD; Terraform
- Text-to-SQL experience a plus` } },
  { name: 'MLOps Engineer (MNC)', kind: 'ai', input: { mode: 'jd', text: `MLOps Engineer
Requirements:
- 4+ years in MLOps, ML platform or DevOps
- Docker, Kubernetes, Helm; Terraform; CI/CD (Jenkins, GitHub Actions)
- MLflow or Kubeflow, model registry, automated retraining pipelines (Airflow)
- Monitoring and drift detection (Prometheus, Grafana, Evidently)
- AWS or GCP or Azure; Python; Linux
Nice to have: Feast, Ray, Triton, Go` } },
  { name: 'Staff ML Engineer (MNC)', kind: 'ai', input: { mode: 'jd', text: `Staff Machine Learning Engineer
Requirements:
- 9+ years of experience; track record of technical leadership across teams
- Design large-scale ML platforms: training, serving, feature stores, experimentation
- Distributed training (FSDP, DeepSpeed), GPU/CUDA, inference optimization, vLLM, quantization
- Kubernetes, Terraform, Kafka, Spark
- Mentor senior engineers; own roadmap; excellent system design
Preferred: PhD or publications at NeurIPS/ICML` } },
  { name: 'Data Engineer (MNC)', kind: 'any', input: { mode: 'jd', text: `Data Engineer
Requirements:
- 4+ years building data pipelines
- SQL and Python; Spark/PySpark; Airflow; dbt
- Snowflake, Databricks, or BigQuery; data modeling and dimensional warehousing
- Kafka or Kinesis streaming; Delta Lake or Iceberg lakehouse
- Data quality (Great Expectations), CI/CD, Terraform, AWS (S3, Glue, Redshift)
Preferred: Flink, Scala` } },
  { name: 'Analytics Engineer (startup)', kind: 'any', input: { mode: 'jd', text: `Analytics Engineer
Own our analytics layer.
Requirements:
- 2+ years with dbt, SQL and a cloud warehouse (Snowflake or BigQuery)
- Dimensional data modeling, data testing, documentation
- Looker or Tableau; Git and CI/CD
- Work closely with stakeholders to define metrics and a semantic layer
Nice to have: Airflow, Python, Fivetran` } },
  { name: 'BI / Data Analyst (MNC)', kind: 'any', input: { mode: 'jd', text: `Business Intelligence Analyst
Requirements:
- 2+ years of experience in analytics or BI
- Advanced SQL, Excel; Tableau or Power BI dashboards and KPIs
- Strong stakeholder communication and data storytelling
- Reporting automation; ETL basics; Snowflake a plus
Preferred: Python, A/B testing, retail or telecom domain experience` } },
  { name: 'Applied Scientist (MNC)', kind: 'ai', input: { mode: 'jd', text: `Applied Scientist, NLP
Requirements:
- 3+ years applied research experience; MS or PhD in CS, statistics or related
- NLP, transformers, BERT, fine-tuning LLMs, embeddings, text classification
- PyTorch, Hugging Face, distributed training on GPUs
- Publications at top venues (ACL, EMNLP, NeurIPS) preferred
- Design and run experiments; evaluation methodology; A/B testing
Nice to have: reinforcement learning, RLHF, Spark, AWS` } },
  { name: 'Frontend Developer (control)', kind: 'control', input: { mode: 'jd', text: `Senior Frontend Developer
We are hiring a front-end developer to build responsive web apps.
Requirements:
- 5+ years of experience with React, TypeScript and JavaScript
- Expert HTML5, CSS3, Tailwind and responsive design
- Next.js, Redux, GraphQL, Webpack/Vite and web performance (Core Web Vitals)
- Unit testing with Jest and Cypress; accessibility (WCAG)
Nice to have: Vue, Angular, Figma, design systems, Storybook` } },
  { name: 'Skills-only list', kind: 'ai', input: { mode: 'skills', text: 'Python, SQL, XGBoost, causal inference, Snowflake, RAG, LLM agents, MLflow, Tableau, Kubernetes, Rust' } },
];

const fail: string[] = [];
const rows: string[][] = [];
const totals: Record<string, number> = {};
for (const c of cases) {
  const r = analyze(c.input);
  const cnt = (l: string) => r.requirements.filter((x) => x.level === l).length;
  totals[c.name] = r.score.total;
  const gaps = [...r.requirements].filter((x) => x.level !== 'strong' && x.req.kind === 'must').sort((a, b) => b.req.weight - a.req.weight).slice(0, 3).map((x) => x.req.label);
  rows.push([c.name, r.role.family, String(r.score.total), r.score.band, `${cnt('strong')}/${cnt('partial')}/${cnt('gap')}`, r.score.rolePrior.applied ? `+${r.score.rolePrior.boost}` : '-', gaps.join('; ')]);
  if (r.score.total > 100 || r.score.total < 0) fail.push(`${c.name}: total out of range`);
  if (Math.abs(r.score.breakdown.reduce((n, b) => n + b.weight, 0) - 1) > 1e-9) fail.push(`${c.name}: weights != 1`);
  if (r.agents.length < 8) fail.push(`${c.name}: agents ${r.agents.length}`);
  if (r.categories.some((k) => !k.asked && k.coverage !== 0)) fail.push(`${c.name}: coverage for unasked category`);
  if (r.categories.some((k) => k.capability < 0 || k.capability > 1)) fail.push(`${c.name}: capability range`);
  // honesty: every strong must have literal evidence
  for (const m of r.requirements) if (m.level === 'strong' && m.evidence.length < 1) fail.push(`${c.name}: strong without evidence (${m.req.id})`);
}
for (const t of ['hi there', '!!! ??? ;;; ....', '']) {
  const e = analyze({ mode: 'jd', text: t });
  if (e.requirements.length || e.score.total !== 0) fail.push(`empty/garbage not handled: "${t}"`);
}

const w = [32, 15, 5, 11, 9, 6];
const head = ['Case', 'Family', 'Score', 'Band', 'S/P/G', 'Prior', 'Top 3 must-have non-strong'];
console.log('\n' + head.map((h, i) => h.padEnd(w[i] ?? 0)).join(' '));
for (const r of rows) console.log(r.map((h, i) => h.padEnd(w[i] ?? 0)).join(' '));
console.log(`\nTaxonomy size: ${SKILLS.length}`);
const demo = analyze(cases[2].input);
console.log('Capability (ML Eng JD):', demo.categories.map((k) => `${k.id} cap ${k.capability} ${k.asked ? 'asked' : 'not asked'}`).join(' | '));

const fe = totals['Frontend Developer (control)'];
for (const c of cases) if (c.kind === 'ai' && c.name !== 'Skills-only list' && !(totals[c.name] >= fe + 10)) fail.push(`${c.name} (${totals[c.name]}) not clearly above frontend (${fe})`);
if (SKILLS.length < 320) fail.push('taxonomy < 320');
if (fail.length) { console.error('\nFAIL:\n- ' + fail.join('\n- ')); process.exit(1); }
console.log('\nAll assertions passed.');
