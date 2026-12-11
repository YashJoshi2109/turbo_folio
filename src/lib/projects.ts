/**
 * Case-study data. Figures come from Yash Joshi's résumé (Dec 2026) or, for merchant-pulse and sear-lab-inventory, from the public GitHub READMEs.
 * Framing text (problem / decision / limit) is derived from what the résumé states; do not
 * add numbers that are not in the résumé.
 */

export type Motif = 'quant' | 'agent' | 'sql' | 'pipeline' | 'forecast' | 'rl' | 'ledger';

export type Project = {
  slug: string;
  title: string;
  kicker: string;
  tagline: string;
  status: string;
  role: string;
  focus: string;
  stack: string[];
  accent: string;
  motif: Motif;
  /** "In 30 seconds" */
  problem: string;
  myPart: string;
  result: string;
  useCase: string;
  painPoint: string;
  solution: string[];
  numbers: { value: string; label: string }[];
  how: string[];
  flow: { label: string; kind: 'ai' | 'code' | 'human' | 'data' }[];
  decision: { title: string; body: string };
  limit: string;
  github?: string;
  demo?: string;
  paper?: string;
  /** Optional orchestration blueprint, authored from the case-study text. */
  blueprint?: Blueprint;
  /** Optional follow-ups, only where the `limit` text states them. */
  next?: string[];
};

export type NodeKind = 'ai' | 'code' | 'human' | 'data';
export type BlueprintNode = { id: string; lane: string; label: string; note: string; kind: NodeKind };
export type Blueprint = {
  lanes: string[];
  nodes: BlueprintNode[];
  edges: { from: string; to: string; label?: string }[];
  guardrails: string[];
  failures: string[];
};

export const projects: Project[] = [
  {
    slug: 'quanttrade-ai',
    title: 'QuantTrade-AI',
    kicker: 'GenAI · Fintech platform',
    tagline: 'An agentic research copilot for US equities, measured before it is trusted.',
    status: 'Feb 2026 – Present',
    role: 'Designed and built end to end',
    focus: 'Multi-agent LLM orchestration, agentic RAG, fine-tuning and evaluation',
    stack: ['AWS EC2', 'FastAPI', 'Llama-3', 'QLoRA / PEFT', 'PyTorch', 'XGBoost', 'LSTM', 'SHAP'],
    accent: '#d6ff3f',
    motif: 'quant',
    problem:
      'How do you give an LLM research agent grounded answers over SEC filings and market data across 12 exchanges, and show that it works before anyone relies on it?',
    myPart:
      'I designed an AI-first platform on AWS EC2: multi-agent LLM orchestration, agentic RAG, ML models and asynchronous FastAPI microservices. I built the QLoRA/PEFT fine-tuning pipeline on SEC filings and earnings-call transcripts, and the inference and evaluation layers around it.',
    result:
      '3.9s P95 latency at 20 requests per second on Llama-3 inference, a 1.36 backtested Sharpe ratio, and 96.4% agent task completion on 2,500+ synthetic financial cases.',
    useCase:
      'An analyst asks a question about a company. The system retrieves filings and transcripts in parallel, runs the prediction models, and answers with the sources and model explanations attached.',
    painPoint:
      'Equity research mixes structured market data, long filings and news. A single prompt to one LLM cannot be trusted on numbers, and nobody can tell whether a change made answers better or worse.',
    solution: [
      'Split the work across agents: retrieval, prediction and answer composition, orchestrated asynchronously.',
      'Run vector search in parallel with intelligent fallbacks so one slow source does not stall the answer.',
      'Fine-tune with QLoRA/PEFT on financial text, then benchmark RAG-only against RAG with the fine-tuned model.',
      'Score every change with an automated harness: LLM-as-judge, faithfulness and relevance.',
    ],
    numbers: [
      { value: '12', label: 'US exchanges covered' },
      { value: '3.9s', label: 'P95 latency' },
      { value: '20/s', label: 'Requests per second' },
      { value: '1.36', label: 'Backtested Sharpe ratio' },
      { value: '0.0999', label: 'Information coefficient' },
      { value: '2,500+', label: 'Synthetic persona cases' },
      { value: '96.4%', label: 'Agent task completion' },
      { value: '98.2%', label: 'Tool-call accuracy' },
      { value: '99.2%', label: 'Process reliability' },
    ],
    how: [
      'The prediction side is classical ML in production: XGBoost and LSTM models with automated feature engineering, nightly predictions, walk-forward validation, SHAP explanations and drift monitoring. The index selected the models on backtested Sharpe and information coefficient.',
      'The language side is agentic RAG over filings and earnings-call transcripts, served by Llama-3 behind async FastAPI with parallelised vector search and GPU inference support.',
      'Evaluation runs on a synthetic persona-based set of 2,500+ financial cases that scores task completion, tool-call accuracy and process reliability.',
    ],
    flow: [
      { label: 'Question', kind: 'human' },
      { label: 'Orchestrator agent', kind: 'ai' },
      { label: 'Parallel vector search', kind: 'data' },
      { label: 'XGBoost / LSTM signals', kind: 'code' },
      { label: 'Llama-3 answer', kind: 'ai' },
      { label: 'Judge + metrics', kind: 'code' },
    ],
    decision: {
      title: 'Keep numbers out of the language model',
      body: 'Forecasts come from validated XGBoost and LSTM models with SHAP explanations and drift monitoring, not from the LLM. The LLM retrieves, reasons and explains. That keeps the figures that matter auditable.',
    },
    limit:
      'The Sharpe ratio is backtested, not live trading, and the 2,500+ evaluation cases are synthetic personas, not real users. The LLM-as-judge harness is still being designed.',
    github: 'https://github.com/YashJoshi2109/QuantTrade-AI',
    demo: 'https://www.quanttrade.us',
  },
  {
    slug: 'promo-effectiveness-agent',
    title: 'Promo Effectiveness Agent',
    kicker: 'Agentic AI · Causal inference',
    tagline: 'Ask in plain English. Get a confounder-adjusted lift table.',
    status: 'Feb 2025 – Present · UT Arlington SEAR Lab',
    role: 'Data scientist, partnered with engineering',
    focus: 'Natural language in, statistical analysis out',
    stack: ['Snowflake Cortex AI', 'Python stored procedures', 'Quasi-experiments', 'SQL'],
    accent: '#60a5fa',
    motif: 'agent',
    problem:
      'How do you let business teams measure promotional lift without waiting days for an analyst, and without letting a language model do the statistics?',
    myPart:
      'With engineering I built a Snowflake Cortex AI agent. It turns natural-language inputs (device, promo type, dates) into an analysis by calling a statistical Python stored procedure, then returns structured lift tables with AI-generated takeaways.',
    result:
      'Multi-day analyst workflows became an on-demand conversational interface, covering three sales channels: Indirect, Web and Walmart.',
    useCase:
      'A product manager types the device, the promotion and the dates. The agent returns the sales lift with confounders removed, plus a short narrative of what it means.',
    painPoint:
      'Promotion analysis was a manual, multi-day workflow. Raw before-and-after comparisons are misleading because seasonality and other campaigns move sales at the same time.',
    solution: [
      'Take structured parameters from natural language: device, promo type, dates.',
      'Call a statistical Python stored procedure that decomposes sales and removes confounders.',
      'Return structured lift tables, not free text, for each channel.',
      'Add an AI-written narrative on top of the numbers.',
    ],
    numbers: [
      { value: '3', label: 'Sales channels analysed' },
      { value: 'Days → on demand', label: 'Analyst turnaround' },
    ],
    how: [
      'The agent only routes and narrates. The statistics live in a Python stored procedure inside Snowflake, so results are the same however a question is phrased.',
      'Outputs are structured tables first and prose second, which makes them checkable and easy to reuse in dashboards.',
    ],
    flow: [
      { label: 'Plain-English request', kind: 'human' },
      { label: 'Cortex AI agent', kind: 'ai' },
      { label: 'Python stored procedure', kind: 'code' },
      { label: 'Lift tables', kind: 'data' },
      { label: 'AI narrative', kind: 'ai' },
    ],
    decision: {
      title: 'The model narrates; code computes',
      body: 'The stored procedure does the causal decomposition. The language model never calculates lift, so wording cannot change the numbers.',
    },
    limit:
      'Lift comes from quasi-experimental analysis, so it is an estimate that depends on how well confounders are removed. It is not the result of a randomised test.',
  },
  {
    slug: 'kpi-agents-text2sql',
    title: 'KPI Agents & Text2SQL',
    kicker: 'Generative AI · Analytics',
    tagline: 'Executive reporting and data access without writing SQL.',
    status: 'Feb 2025 – Present · UT Arlington SEAR Lab',
    role: 'Built and integrated',
    focus: 'Natural-language KPI queries and automated executive reporting',
    stack: ['Databricks-hosted LLMs', 'Snowflake Cortex AI', 'Text2SQL', 'Multi-agent'],
    accent: '#a78bfa',
    motif: 'sql',
    problem:
      'How do business users get answers from activations, pricing, inventory and subscriber-lifecycle data without knowing SQL or waiting on an analyst?',
    myPart:
      'I deployed a Text2SQL layer on Snowflake Cortex AI over the full product data and analytics ecosystem, and built a multi-agent generative AI system with Databricks-hosted LLMs and Cortex AI for KPI questions and automated executive reporting.',
    result: 'Analytics turnaround time fell by 70%.',
    useCase:
      'A leader asks for a KPI in plain English and gets the answer, or the recurring executive report, without a ticket to the analytics team.',
    painPoint:
      'Every question needed an analyst and SQL knowledge. Reports were assembled by hand, so turnaround was slow and repeatable questions were answered repeatedly.',
    solution: [
      'A Text2SQL layer lets users query activations, pricing, inventory and subscriber lifecycle in plain English.',
      'Specialised agents handle KPI queries and reporting using LLMs hosted on Databricks and Cortex AI.',
      'Automated executive reporting replaces manual assembly.',
    ],
    numbers: [
      { value: '70%', label: 'Faster analytics turnaround' },
      { value: '4', label: 'Domains queryable in plain English' },
    ],
    how: [
      'Two platforms cooperate: Snowflake Cortex AI for data-adjacent language work and Databricks-hosted LLMs for orchestration, so each model runs close to the data it needs.',
      'The multi-agent split lets reporting and question answering share the same governed data layer.',
    ],
    flow: [
      { label: 'Business question', kind: 'human' },
      { label: 'Router agent', kind: 'ai' },
      { label: 'Text2SQL', kind: 'ai' },
      { label: 'Snowflake data', kind: 'data' },
      { label: 'Executive report', kind: 'code' },
    ],
    decision: {
      title: 'One governed data layer, many agents',
      body: 'Agents query the same Snowflake ecosystem the business already trusts. Nothing is copied into a side store, so access rules and definitions stay in one place.',
    },
    limit:
      'The 70% figure is turnaround time for analytics requests. It does not measure answer correctness, which still depends on schema documentation and review.',
  },
  {
    slug: 'snowflake-mlops-framework',
    title: 'Snowflake MLOps Framework',
    kicker: 'MLOps · Platform',
    tagline: 'Four phases from staging to monitored production.',
    status: 'Feb 2025 – Present · UT Arlington SEAR Lab',
    role: 'Co-designed with the platform team',
    focus: 'Governed model deployment across the analytics lifecycle',
    stack: ['Snowflake', 'YAML configuration', 'Model monitoring', 'CI/CD'],
    accent: '#fbbf24',
    motif: 'pipeline',
    problem:
      'How do data scientists ship models to production on a shared analytics platform without bypassing IT review or losing sight of the model afterwards?',
    myPart:
      'I co-designed a four-phase deployment framework with the platform team, covering staging, YAML generation, IT-reviewed production promotion and post-deployment monitoring.',
    result:
      'A single governed path from staging to monitored production across the analytics platform lifecycle.',
    useCase:
      'A model is promoted by generating its YAML definition, passing IT review, and then being watched in production, instead of being copied across by hand.',
    painPoint:
      'Ad hoc deployments are inconsistent, hard to review and easy to forget once live.',
    solution: [
      'Phase 1: stage the model and its dependencies.',
      'Phase 2: generate the YAML deployment definition.',
      'Phase 3: promote to production after IT review.',
      'Phase 4: monitor after deployment.',
    ],
    numbers: [{ value: '4', label: 'Deployment phases' }],
    how: [
      'YAML generation turns a staged model into a reviewable artifact, so reviewers read a definition rather than reverse-engineering a notebook.',
      'Monitoring is part of the framework, not an afterthought: promotion is not the end of the lifecycle.',
    ],
    flow: [
      { label: 'Staging', kind: 'code' },
      { label: 'YAML generation', kind: 'code' },
      { label: 'IT review', kind: 'human' },
      { label: 'Production', kind: 'data' },
      { label: 'Monitoring', kind: 'code' },
    ],
    decision: {
      title: 'A human gate before production',
      body: 'Promotion needs IT review. Automation prepares everything, but a person approves what reaches production.',
    },
    limit:
      'This is a deployment process, not a performance claim. It does not by itself say how accurate any deployed model is.',
  },
  {
    slug: 'causal-demand-planning',
    title: 'Causal Demand Planning',
    kicker: 'Forecasting · Data engineering',
    tagline: 'Channel-specific forecasts that beat the accuracy target.',
    status: 'Feb 2025 – Present · UT Arlington SEAR Lab',
    role: 'Built models, pipelines and dashboards',
    focus: 'Demand forecasting, stock monitoring and executive analytics',
    stack: ['SARIMAX', 'XGBoost', 'Snowflake', 'Tableau', 'LOD calculations'],
    accent: '#34d399',
    motif: 'forecast',
    problem:
      'How do you plan demand across three very different sales channels, and see stock availability across thousands of stores without manual reporting?',
    myPart:
      'I built an integrated causal AI demand-planning system with channel-specific SARIMAX and XGBoost models, automated end-to-end Snowflake pipelines for 3,000+ retail locations, and an executive analytics platform in Tableau on Snowflake.',
    result:
      'Forecasts exceeded the 75% N-4 accuracy target, manual reporting dropped 40%, and stakeholder decisions sped up 30%.',
    useCase:
      'Planners get channel-level demand forecasts and near-real-time stock availability for 3,000+ locations in one place.',
    painPoint:
      'Indirect, Web and Walmart behave differently, so one model fits none of them. Stock reports were assembled manually.',
    solution: [
      'Model each channel on its own with SARIMAX or XGBoost.',
      'Automate the Snowflake pipelines for 3,000+ locations for near-real-time monitoring.',
      'Surface everything in an executive Tableau platform using LOD calculations.',
    ],
    numbers: [
      { value: '>75%', label: 'N-4 forecast accuracy (target exceeded)' },
      { value: '3,000+', label: 'Retail locations monitored' },
      { value: '40%', label: 'Less manual reporting' },
      { value: '30%', label: 'Faster stakeholder decisions' },
    ],
    how: [
      'Channel-specific modelling respects that each channel has its own seasonality and drivers.',
      'The pipelines and dashboard turn the forecasts into something decision-makers actually open.',
    ],
    flow: [
      { label: 'Channel data', kind: 'data' },
      { label: 'SARIMAX / XGBoost', kind: 'code' },
      { label: 'Snowflake pipelines', kind: 'code' },
      { label: 'Tableau', kind: 'data' },
      { label: 'Planner decision', kind: 'human' },
    ],
    decision: {
      title: 'One model per channel',
      body: 'Instead of forcing a single global model, each channel gets the model that suits its behaviour, with accuracy judged against the same N-4 target.',
    },
    limit:
      'The résumé reports that the 75% N-4 target was exceeded, not an exact accuracy figure per channel.',
  },
  {
    slug: 'negotiation-arena',
    title: 'NegotiationArena',
    kicker: 'Reinforcement learning · Hackathon',
    tagline: 'Train a small model to negotiate salary, equity and start date.',
    status: 'OpenEnv Hackathon · Demo live',
    role: 'Built the environment, training and demo',
    focus: 'RL environment with a GRPO-trained language-model agent',
    stack: ['OpenEnv', 'Qwen2.5-1.5B (4-bit)', 'Unsloth', 'TRL (GRPO)', 'Gradio', 'Plotly'],
    accent: '#f472b6',
    motif: 'rl',
    problem:
      'Can a small open model learn to negotiate multi-term offers when it is rewarded for good deals made quickly?',
    myPart:
      'I built an OpenEnv reinforcement-learning environment for salary, equity and start-date negotiation with a rule-based Challenger for training, trained a Qwen2.5-1.5B (4-bit) agent with GRPO via Unsloth, and shipped a Gradio demo on Hugging Face Spaces.',
    result:
      'A working trained-versus-baseline comparison and an interactive negotiation demo you can try.',
    useCase: 'Try the demo, negotiate against the trained agent, and compare it with the baseline.',
    painPoint:
      'Negotiation has several terms and a counterpart who pushes back, so single-turn prompting does not reveal whether an agent can bargain.',
    solution: [
      'Model the negotiation as an OpenEnv environment with a rule-based Challenger.',
      'Reward deal quality and speed together.',
      'Train with GRPO on a 4-bit Qwen2.5-1.5B using Unsloth.',
      'Evaluate the trained agent against a baseline and expose it in a Gradio app.',
    ],
    numbers: [
      { value: '3', label: 'Terms negotiated: salary, equity, start date' },
      { value: '1.5B', label: 'Parameter model, 4-bit' },
    ],
    how: [
      'The reward combines deal quality and speed, which pushes the agent to close good deals rather than stall.',
      'A preference-shift hook changes what the counterpart values mid-training, so the agent cannot memorise one fixed opponent.',
    ],
    flow: [
      { label: 'OpenEnv environment', kind: 'code' },
      { label: 'Rule-based Challenger', kind: 'code' },
      { label: 'Qwen2.5 agent', kind: 'ai' },
      { label: 'GRPO reward', kind: 'data' },
      { label: 'Gradio demo', kind: 'human' },
    ],
    decision: {
      title: 'Small model, real reward signal',
      body: 'A 1.5B 4-bit model trains quickly on modest hardware. The point is the environment and reward design, not model size.',
    },
    limit:
      'Built during a hackathon. The evaluation compares a trained agent to a baseline inside the environment; it is not a claim about real-world negotiation.',
    github: 'https://github.com/YashJoshi2109/OpenEnv_Hack',
    demo: 'https://huggingface.co/spaces/yashj2110/negotiation-arena-v2',
  },
  {
    slug: 'merchant-pulse',
    title: 'Merchant Pulse',
    kicker: 'Anomaly detection · Prescriptive ML',
    tagline: 'Sales anomaly detection that tells a merchant what to do next.',
    status: 'Live demo · Streamlit and Cloud Run',
    role: 'Designed and built end to end',
    focus: 'Detection ensemble, uplift model, eval gate and MLOps registry on synthetic data',
    stack: ['Python', 'DuckDB', 'Isolation Forest', 'Autoencoder', 'SHAP', 'Streamlit', 'Cloud Run', 'Gemini (optional)'],
    accent: '#38bdf8',
    motif: 'forecast',
    problem:
      'Merchants see a sales dip but not why it happened, how sure the system is, or what to do about it.',
    myPart:
      'I built the synthetic data engine, a three-detector ensemble, attribution, a T-learner uplift model for recommendations, an evaluation harness with a promotion gate, a model registry with canary and rollback, the Streamlit app and the Cloud Run deployment.',
    result:
      'A runnable demo of a GCP-style design where each page explains what runs in the demo and what would run in production. The eval report states precision, recall, F1 by anomaly type, false alerts per 1k series-days and time to detect.',
    useCase: 'Open the demo, inspect an alert episode, read the attribution and the recommended action, and ask questions in plain language.',
    painPoint:
      'Single-threshold alerts either flood merchants with false alarms or miss slow drifts, and give no next step.',
    solution: [
      'Three detectors vote per series-day: a robust Holt-Winters residual test, an Isolation Forest and a dense autoencoder.',
      'Thresholds are calibrated to a false-alert budget on a clean slice; an alert needs two of three votes or one strongly calibrated test.',
      'Alert days merge into episodes, and items that move together become one systemic alert.',
      'Rules plus SHAP attribute the cause; an uplift model proposes the action.',
      'An eval harness reads the numbers and blocks model promotion when they miss the gate.',
    ],
    numbers: [
      { value: '280', label: 'Synthetic item × store daily series' },
      { value: '3', label: 'Detectors voting per series-day' },
      { value: '2 of 3', label: 'Votes needed to raise an alert' },
    ],
    how: [
      'The forecast origin is frozen before each test window, so a long drop cannot be absorbed by the model adapting to it.',
      'Ground truth for planted anomalies is stored apart from the data and never read by any model.',
    ],
    flow: [
      { label: 'Synthetic sales', kind: 'data' },
      { label: 'Features', kind: 'code' },
      { label: 'Detector ensemble', kind: 'ai' },
      { label: 'Episodes + attribution', kind: 'code' },
      { label: 'Uplift recommendation', kind: 'ai' },
      { label: 'Eval gate', kind: 'human' },
    ],
    decision: {
      title: 'Calibrate to a false-alert budget',
      body: 'Thresholds come from a clean calibration slice, so the alert rate is a number you chose rather than a side effect of the model.',
    },
    limit:
      'All data is synthetic and the planted anomalies are material by design. Smaller anomalies on noisy, low-volume series are not claimed.',
    github: 'https://github.com/YashJoshi2109/merchant-pulse',
    demo: 'https://merchant-pulse.streamlit.app',
  },
  {
    slug: 'sear-lab-inventory',
    title: 'SEAR Lab Inventory',
    kicker: 'Offline-first systems · UT Arlington',
    tagline: 'One scan workflow across a desktop app, a phone app and the web.',
    status: 'Deployed · v1.0.0 desktop release',
    role: 'Designed and built',
    focus: 'Append-only ledger, offline sync and CI/CD across three clients',
    stack: ['TypeScript', 'Vercel', 'PWA', 'GitHub Actions', 'CSV ledgers', 'Cloud relay'],
    accent: '#fb923c',
    motif: 'ledger',
    problem:
      'A research lab needs to know where every item is, but lab computers and phones are often offline.',
    myPart:
      'I built the inventory system for the SEAR / RAID Lab at UTA: a desktop program, an installable phone app and a cloud web app that share one scan workflow, plus the CI pipelines that build and release them.',
    result:
      'Three clients on one workflow. The desktop and phone apps work with no network, and every device converges through a shared OneDrive folder and a cloud relay.',
    useCase: 'Scan an item at a station or with a phone camera, then review where everything is from any device.',
    painPoint:
      'Shared state in a lab breaks when two devices edit the same record offline, and nobody can tell which number to trust.',
    solution: [
      'Every device appends its own rows to an append-only ledger; nothing is edited in place.',
      '"Where is everything" is computed from all rows a device has, so status is derived rather than stored.',
      'Devices converge through a shared OneDrive folder and a cloud relay.',
      'CSV ledgers stay readable in Excel; no data is shown that was not measured.',
    ],
    numbers: [
      { value: '3', label: 'Clients: desktop, phone PWA, web' },
      { value: '0', label: 'Network needed for desktop and phone scanning' },
    ],
    how: [
      'The design follows the lab director\'s self-hosting manual: CSV ledgers are the record and status is derived.',
      'GitHub Actions workflows cover CI, ledger checks, desktop builds, deploy and release.',
    ],
    flow: [
      { label: 'Scan', kind: 'human' },
      { label: 'Append-only ledger', kind: 'data' },
      { label: 'OneDrive + cloud relay', kind: 'code' },
      { label: 'Derived status', kind: 'code' },
      { label: 'Web / phone / desktop', kind: 'human' },
    ],
    decision: {
      title: 'Append-only over edit-in-place',
      body: 'Appending rows makes offline devices safe to merge, because no device can overwrite another device\'s record.',
    },
    limit:
      'The desktop builds are not code-signed or notarized yet, and Intel Macs are not supported. This project has no ML component.',
    github: 'https://github.com/YashJoshi2109/Inventory',
    demo: 'https://inventory-brown-beta.vercel.app',
  },
];

const N = (id: string, lane: string, label: string, kind: NodeKind, note: string): BlueprintNode => ({ id, lane, label, kind, note });

const blueprints: Record<string, Blueprint> = {
  'quanttrade-ai': {
    lanes: ['User', 'Orchestrator', 'Agents', 'Tools & data', 'Output'],
    nodes: [
      N('q', 'User', 'Analyst question', 'human', 'A question about a company.'),
      N('orch', 'Orchestrator', 'Orchestrator agent', 'ai', 'Multi-agent LLM orchestration, run asynchronously.'),
      N('ret', 'Agents', 'Retrieval agent', 'ai', 'Runs vector search in parallel with intelligent fallbacks.'),
      N('pred', 'Agents', 'Prediction agent', 'code', 'XGBoost and LSTM models, with SHAP explanations.'),
      N('vec', 'Tools & data', 'Filings + transcripts', 'data', 'Vector search over SEC filings and earnings-call transcripts.'),
      N('llm', 'Agents', 'Llama-3 answer', 'ai', 'Composes the answer, served behind async FastAPI.'),
      N('ans', 'Output', 'Answer + sources', 'data', 'Answer with sources and model explanations attached.'),
      N('judge', 'Output', 'Eval harness', 'code', 'LLM-as-judge, faithfulness and relevance. Still being designed.'),
    ],
    edges: [
      { from: 'q', to: 'orch' }, { from: 'orch', to: 'ret' }, { from: 'orch', to: 'pred' },
      { from: 'ret', to: 'vec', label: 'parallel' }, { from: 'vec', to: 'llm', label: 'context' },
      { from: 'pred', to: 'llm', label: 'signals' }, { from: 'llm', to: 'ans' }, { from: 'ans', to: 'judge', label: 'scored' },
    ],
    guardrails: [
      'Forecast numbers come from validated XGBoost and LSTM models, not from the LLM.',
      'Walk-forward validation, SHAP explanations and drift monitoring on the prediction side.',
      'Answers carry their sources and model explanations.',
    ],
    failures: [
      'Vector search runs in parallel with fallbacks so one slow source does not stall the answer.',
      'The LLM-as-judge harness is still being designed.',
    ],
  },
  'promo-effectiveness-agent': {
    lanes: ['User', 'Orchestrator', 'Tools & data', 'Output'],
    nodes: [
      N('q', 'User', 'Plain-English request', 'human', 'Device, promo type and dates.'),
      N('agent', 'Orchestrator', 'Cortex AI agent', 'ai', 'Turns the request into structured parameters and routes it.'),
      N('proc', 'Tools & data', 'Python stored procedure', 'code', 'Statistical decomposition of sales that removes confounders.'),
      N('tbl', 'Tools & data', 'Lift tables', 'data', 'Structured lift for Indirect, Web and Walmart.'),
      N('narr', 'Output', 'AI narrative', 'ai', 'Short takeaways written on top of the numbers.'),
    ],
    edges: [
      { from: 'q', to: 'agent' }, { from: 'agent', to: 'proc', label: 'parameters' },
      { from: 'proc', to: 'tbl', label: 'lift' }, { from: 'tbl', to: 'narr' },
    ],
    guardrails: [
      'The language model never calculates lift; the stored procedure does.',
      'Tables first, prose second, so results are checkable.',
    ],
    failures: [
      'Lift is a quasi-experimental estimate; it depends on how well confounders are removed.',
    ],
  },
  'kpi-agents-text2sql': {
    lanes: ['User', 'Orchestrator', 'Agents', 'Tools & data', 'Output'],
    nodes: [
      N('q', 'User', 'Business question', 'human', 'A KPI question in plain English.'),
      N('router', 'Orchestrator', 'Router agent', 'ai', 'Sends the question to the right specialised agent.'),
      N('t2s', 'Agents', 'Text2SQL', 'ai', 'Cortex AI layer that turns the question into SQL.'),
      N('data', 'Tools & data', 'Snowflake data', 'data', 'Activations, pricing, inventory and subscriber lifecycle.'),
      N('rep', 'Agents', 'Reporting agent', 'ai', 'Databricks-hosted LLMs and Cortex AI for executive reporting.'),
      N('out', 'Output', 'Answer / executive report', 'code', 'The KPI answer or the automated recurring report.'),
    ],
    edges: [
      { from: 'q', to: 'router' }, { from: 'router', to: 't2s' }, { from: 't2s', to: 'data', label: 'SQL' },
      { from: 'data', to: 'rep', label: 'rows' }, { from: 'rep', to: 'out' },
    ],
    guardrails: [
      'Agents query the same governed Snowflake ecosystem; nothing is copied to a side store.',
    ],
    failures: [
      'The 70% figure is turnaround, not correctness; correctness depends on schema documentation and review.',
    ],
  },
  'snowflake-mlops-framework': {
    lanes: ['Framework', 'IT review', 'Platform'],
    nodes: [
      N('stage', 'Framework', 'Phase 1: Staging', 'code', 'Stage the model and its dependencies.'),
      N('yaml', 'Framework', 'Phase 2: YAML', 'code', 'Generate the YAML deployment definition for review.'),
      N('review', 'IT review', 'IT review', 'human', 'A person approves what reaches production.'),
      N('prod', 'Platform', 'Phase 3: Production', 'data', 'Promotion to production after review.'),
      N('mon', 'Platform', 'Phase 4: Monitoring', 'code', 'Post-deployment model monitoring.'),
    ],
    edges: [
      { from: 'stage', to: 'yaml' }, { from: 'yaml', to: 'review', label: 'definition' },
      { from: 'review', to: 'prod', label: 'approved' }, { from: 'prod', to: 'mon' },
    ],
    guardrails: ['Human gate: promotion needs IT review.', 'Reviewers read a YAML definition, not a notebook.'],
    failures: ['Monitoring is part of the framework, so a deployed model is not forgotten.'],
  },
  'causal-demand-planning': {
    lanes: ['Data', 'Models', 'Pipelines', 'Output'],
    nodes: [
      N('data', 'Data', 'Channel data', 'data', 'Indirect, Web and Walmart.'),
      N('mod', 'Models', 'SARIMAX / XGBoost', 'code', 'One model per channel.'),
      N('pipe', 'Pipelines', 'Snowflake pipelines', 'code', 'Automated end to end for 3,000+ retail locations.'),
      N('tab', 'Output', 'Tableau platform', 'data', 'Executive analytics using LOD calculations.'),
      N('dec', 'Output', 'Planner decision', 'human', 'Planners act on channel forecasts and stock availability.'),
    ],
    edges: [
      { from: 'data', to: 'mod' }, { from: 'mod', to: 'pipe', label: 'forecasts' },
      { from: 'pipe', to: 'tab' }, { from: 'tab', to: 'dec' },
    ],
    guardrails: ['Every channel is judged against the same N-4 accuracy target.'],
    failures: ['The résumé reports the 75% target was exceeded, not an exact figure per channel.'],
  },
  'negotiation-arena': {
    lanes: ['Environment', 'Agent', 'Training', 'Demo'],
    nodes: [
      N('env', 'Environment', 'OpenEnv environment', 'code', 'Salary, equity and start-date negotiation.'),
      N('chal', 'Environment', 'Rule-based Challenger', 'code', 'Counterpart used for training; a preference-shift hook changes what it values mid-training.'),
      N('agent', 'Agent', 'Qwen2.5-1.5B (4-bit)', 'ai', 'The negotiating agent.'),
      N('rew', 'Training', 'GRPO reward', 'data', 'Rewards deal quality and speed together; trained with Unsloth and TRL.'),
      N('cmp', 'Training', 'Trained vs baseline', 'code', 'Evaluation inside the environment.'),
      N('demo', 'Demo', 'Gradio demo', 'human', 'Negotiate against the trained agent on Hugging Face Spaces.'),
    ],
    edges: [
      { from: 'env', to: 'chal' }, { from: 'chal', to: 'agent', label: 'offers' },
      { from: 'agent', to: 'rew', label: 'deal' }, { from: 'rew', to: 'cmp' }, { from: 'cmp', to: 'demo' },
    ],
    guardrails: [
      'The preference-shift hook stops the agent memorising one fixed opponent.',
      'Reward combines deal quality and speed.',
    ],
    failures: ['Evaluation is inside the environment; it is not a claim about real-world negotiation.'],
  },
  'merchant-pulse': {
    lanes: ['Data', 'Detection', 'Decision', 'MLOps', 'App'],
    nodes: [
      N('data', 'Data', 'Synthetic sales', 'data', '280 item by store daily series. Planted-anomaly ground truth is stored apart.'),
      N('feat', 'Data', 'Features', 'code', 'Forecast origin is frozen before each test window.'),
      N('det', 'Detection', 'Detector vote', 'ai', 'Holt-Winters residual test, Isolation Forest and a dense autoencoder.'),
      N('ep', 'Detection', 'Episodes', 'code', 'Alert days merge into episodes; co-moving items become one systemic alert.'),
      N('attr', 'Decision', 'Attribution', 'code', 'Rules plus SHAP attribute the cause.'),
      N('upl', 'Decision', 'Uplift action', 'ai', 'T-learner uplift model proposes the next action.'),
      N('eval', 'MLOps', 'Eval gate', 'code', 'Reads the eval report and blocks promotion when numbers miss the gate.'),
      N('reg', 'MLOps', 'Registry', 'code', 'Model registry with canary and rollback.'),
      N('app', 'App', 'Streamlit on Cloud Run', 'human', 'Inspect an alert, read the attribution and ask questions.'),
    ],
    edges: [
      { from: 'data', to: 'feat' }, { from: 'feat', to: 'det' }, { from: 'det', to: 'ep', label: '2 of 3' },
      { from: 'ep', to: 'attr' }, { from: 'attr', to: 'upl' }, { from: 'upl', to: 'eval' },
      { from: 'eval', to: 'reg', label: 'gate' }, { from: 'reg', to: 'app' },
    ],
    guardrails: [
      'Thresholds are calibrated to a false-alert budget on a clean slice.',
      'An alert needs two of three votes or one strongly calibrated test.',
      'Ground truth is never read by any model.',
      'The eval gate blocks promotion when numbers miss it.',
    ],
    failures: [
      'Registry supports canary and rollback.',
      'All data is synthetic; smaller anomalies on noisy, low-volume series are not claimed.',
    ],
  },
  'sear-lab-inventory': {
    lanes: ['Devices', 'Ledger', 'Sync', 'Views', 'CI/CD'],
    nodes: [
      N('scan', 'Devices', 'Scan', 'human', 'At a desktop station or with a phone camera, with or without network.'),
      N('led', 'Ledger', 'Append-only ledger', 'data', 'Every device appends its own rows; nothing is edited in place.'),
      N('sync', 'Sync', 'OneDrive + cloud relay', 'code', 'Devices converge through a shared OneDrive folder and a cloud relay.'),
      N('der', 'Ledger', 'Derived status', 'code', 'Where everything is, computed from all rows a device has.'),
      N('view', 'Views', 'Desktop / phone / web', 'human', 'Review where everything is from any device.'),
      N('ci', 'CI/CD', 'GitHub Actions', 'code', 'CI, ledger checks, desktop builds, deploy and release.'),
    ],
    edges: [
      { from: 'scan', to: 'led', label: 'append' }, { from: 'led', to: 'sync' },
      { from: 'sync', to: 'der' }, { from: 'der', to: 'view' },
    ],
    guardrails: ['Append-only: no device can overwrite another device\'s record.', 'CSV ledgers stay readable in Excel.', 'No data is shown that was not measured.'],
    failures: ['Desktop and phone scanning need no network; devices merge later.', 'Desktop builds are not code-signed or notarized yet.'],
  },
};
const nextSteps: Record<string, string[]> = {
  'quanttrade-ai': ['Finish designing the LLM-as-judge evaluation harness.'],
  'sear-lab-inventory': ['Code-sign and notarize the desktop builds.', 'Add Intel Mac support.'],
};
projects.forEach((p) => {
  p.blueprint = blueprints[p.slug];
  p.next = nextSteps[p.slug];
});

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

/** Smaller published and applied-ML work, shown as a strip under the showcase. */
export const moreWork = [
  { title: 'Early Sepsis Prediction', note: 'XGBoost + LSTM · IEEE 2024 · live app', href: 'https://github.com/YashJoshi2109/Early_Sepsis_Prediction' },
  { title: 'EduKrishnaa', note: 'Springer LNCS · 95.45% accuracy', href: 'https://github.com/YashJoshi2109/Edukrishnaa_prod' },
  { title: 'Turbofan RUL Prediction', note: 'NASA C-MAPSS FD001 · Streamlit app', href: 'https://github.com/YashJoshi2109/NASA-Turbofan-Engine-Degradation-Simulation' },
  { title: 'Logs ETL & Latency Risk', note: 'Log cleaning, per-service metrics, latency model', href: 'https://github.com/YashJoshi2109/Application-Logs-ETL-Pipeline' },
  { title: 'BlockPort Global', note: 'Smart-contract escrow · FastAPI + React', href: 'https://github.com/YashJoshi2109/BlockPort-Global' },
  { title: 'An Eye for Sightless', note: 'Computer vision assistant for the visually impaired', href: 'https://github.com/YashJoshi2109/An-Eye-for-Sightness' },
  { title: 'KSAT Quest', note: 'Soil conductivity regression · RMSLE / R²', href: 'https://github.com/YashJoshi2109/Dathathon_KSAT-Quest_Regression-Runoff' },
];
