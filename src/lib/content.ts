export const profile = {
  name: 'Yash Joshi',
  role: 'Data Scientist · ML Engineer',
  location: 'Dallas, Texas',
  email: 'yash.joshi.careers@gmail.com',
  linkedin: 'https://linkedin.com/in/yash-joshi21',
  github: 'https://github.com/YashJoshi2109',
  kaggle: 'https://www.kaggle.com/tea340yashjoshi',
  resume: '/YashJoshiResume.pdf',
  status: 'Open to Data Science / ML Engineering roles · Dallas, TX · Hybrid or remote',
  summary:
    'Data Scientist and ML Engineer with 6+ years taking models from notebook to production across banking, quantitative research and retail wireless: causal forecasting, LLM-orchestrated agents, Text2SQL interfaces and automated MLOps pipelines.',
  summary2:
    'Today I lead the AI/ML lifecycle for a retail wireless analytics team on Snowflake Cortex AI and Databricks. After hours I build QuantTrade-AI, an agentic RAG platform for US equities.',
};

export const nav = [
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'Work', href: '#work' },
  { label: 'Lab', href: '#lab' },
  { label: 'Research', href: '#research' },
  { label: 'Skills', href: '#skills' },
  { label: 'Contact', href: '#contact' },
];

export const heroStats = [
  { value: '70%', label: 'Faster analytics turnaround with a multi-agent GenAI system' },
  { value: '3,000+', label: 'Retail locations on automated Snowflake pipelines' },
  { value: '6+', label: 'Years shipping ML for banks, telecom and fintech' },
  { value: '2', label: 'Peer-reviewed publications (IEEE 2024, Springer 2023)' },
];

/** Career in numbers: every figure is stated in the résumé, attributed to its employer. */
export const careerMetrics = [
  { value: '70%', label: 'Faster analytics turnaround', where: 'UT Arlington · SEAR Lab', year: '2025', note: 'Multi-agent GenAI system on Databricks LLMs + Cortex AI' },
  { value: '3,000+', label: 'Retail locations automated', where: 'UT Arlington · SEAR Lab', year: '2025', note: 'Snowflake pipelines; manual reporting cut 40%' },
  { value: '>75%', label: 'N-4 forecast accuracy target beaten', where: 'UT Arlington · SEAR Lab', year: '2025', note: 'Channel-specific SARIMAX and XGBoost' },
  { value: '30%', label: 'Faster stakeholder decisions', where: 'UT Arlington · SEAR Lab', year: '2025', note: 'Tableau + Snowflake executive platform' },
  { value: '87%', label: 'FinBERT sentiment accuracy', where: 'Larsen & Toubro', year: '2023', note: 'Financial news classifier in production' },
  { value: '62.4%', label: 'Weekly hit rate', where: 'Larsen & Toubro', year: '2023', note: 'XGBoost regression on 24 months of rolling data' },
  { value: '20%', label: 'Lower forecast error', where: 'Larsen & Toubro', year: '2023', note: 'Production regression model' },
  { value: '21', label: 'ETL workflows automated', where: 'Larsen & Toubro', year: '2023', note: 'Alteryx + Snowflake, Power BI with DAX' },
  { value: '23%', label: 'Revenue lift', where: 'Januz Universal · OP Financial', year: '2018–22', note: 'Dynamic card limit-management models' },
  { value: '0.84', label: 'F1 churn classifier', where: 'Januz Universal · Allianz Bank', year: '2018–22', note: 'XGBoost, DB2/Teradata data moved to AWS' },
];

export const marquee = [
  'Causal AI',
  'Agentic Workflows',
  'Text2SQL',
  'Snowflake Cortex',
  'Databricks',
  'MLOps',
  'Forecasting',
  'RAG',
  'LLM Evaluation',
];

export const capabilities = [
  {
    title: 'Build agentic GenAI on enterprise data',
    body: 'A Snowflake Cortex AI agent turns plain-English promo questions into confounder-adjusted lift tables with narrative takeaways. It replaced multi-day analyst workflows.',
    tags: ['Snowflake Cortex AI', 'Databricks LLMs', 'Multi-agent', 'Text2SQL'],
  },
  {
    title: 'Causal inference and demand forecasting',
    body: 'Channel-specific SARIMAX and XGBoost models across Indirect, Web and Walmart exceeded the 75% N-4 forecast-accuracy target.',
    tags: ['SARIMAX', 'XGBoost', 'Quasi-experiments', 'A/B testing'],
  },
  {
    title: 'Design MLOps and deployment frameworks',
    body: 'Co-designed a 4-phase Snowflake MLOps framework: staging, YAML generation, IT-reviewed promotion and post-deployment monitoring.',
    tags: ['MLflow', 'Docker', 'Airflow', 'CI/CD', 'Kubernetes'],
  },
  {
    title: 'Fine-tune and serve LLMs',
    body: 'QLoRA/PEFT fine-tuning on SEC filings, Llama-3 inference behind async FastAPI at 3.9s P95 and 20 req/s, with parallel vector search and fallbacks.',
    tags: ['QLoRA', 'PyTorch', 'FastAPI', 'AWS EC2', 'Llama-3'],
  },
  {
    title: 'Evaluate agents rigorously',
    body: 'LLM-as-judge harness with faithfulness and relevance scoring, plus 2,500+ persona-based financial cases for task, tool-call and process reliability.',
    tags: ['LLM-as-judge', 'RAG eval', 'Synthetic personas'],
  },
  {
    title: 'Data engineering and executive BI',
    body: 'Near-real-time stock monitoring pipelines and Tableau + Snowflake platforms that sped up stakeholder decisions by 30%.',
    tags: ['Snowflake', 'PySpark', 'Tableau', 'Power BI', 'ETL'],
  },
];

export const experience = [
  {
    period: 'Feb 2025 – Present',
    year: '2025',
    role: 'Data Scientist',
    org: 'UT Arlington · SEAR Lab',
    place: 'Dallas, Texas',
    intro:
      'Leads the AI/ML lifecycle for the Retail Wireless Product Data & Analytics team: causal AI and quasi-experimental analyses across Indirect, Web and Walmart channels.',
    bullets: [
      'Built a **Snowflake Cortex AI promotional-effectiveness agent**: natural-language input calls a statistical Python stored procedure that removes confounders across 3 channels and returns structured lift tables with AI narrative.',
      'Deployed a **Text2SQL layer** so business users query activations, pricing, inventory and subscriber lifecycle in plain English.',
      'Integrated a **multi-agent GenAI system** (Databricks-hosted LLMs + Cortex AI) for KPI queries and executive reporting, cutting analytics turnaround **70%**.',
      'Co-designed a **4-phase Snowflake MLOps framework** with the platform team, from staging to post-deployment monitoring.',
      'Built a causal demand-planning system with channel-specific SARIMAX and XGBoost that **beat the 75% N-4 accuracy target**.',
      'Automated Snowflake pipelines for **3,000+ retail locations**, cutting manual reporting 40%; shipped a Tableau executive platform that sped decisions 30%.',
    ],
    stack: ['Snowflake Cortex AI', 'Databricks', 'SARIMAX', 'XGBoost', 'Tableau', 'Python', 'SQL'],
  },
  {
    period: 'Jan 2023 – Dec 2023',
    year: '2023',
    role: 'Data Scientist',
    org: 'Larsen & Toubro',
    place: 'Mumbai, India',
    intro: 'Applied NLP and ML forecasting to financial datasets for quantitative research and risk assessment.',
    bullets: [
      'Deployed a **FinBERT** sentiment classifier at **87% accuracy** on financial news.',
      'Rebuilt XGBoost regression on 24 months of rolling data for a **62.4% weekly hit rate**.',
      'Automated YODA and Bloomberg ingestion, cutting manual effort **70%**.',
      'Shipped a production regression model that reduced forecast error **20%** and improved schedule tracking 40%.',
      'Migrated data to Snowflake, automated **21 ETL workflows** (Alteryx + Snowflake) and built Power BI dashboards with DAX.',
    ],
    stack: ['FinBERT', 'XGBoost', 'TensorFlow', 'Snowflake', 'Alteryx', 'Power BI'],
  },
  {
    period: 'Jun 2018 – Dec 2022',
    year: '2018',
    role: 'Machine Learning Associate',
    org: 'Januz Universal',
    place: 'Mumbai, India',
    intro: 'Built and deployed ML for global banking clients: risk scoring, segmentation and churn prediction.',
    bullets: [
      '**OP Financial (Finland):** dynamic card limit-management models that lifted revenue **23%** and operational efficiency 40%; K-means segmentation with A/B tests on ML-driven segments.',
      '**Allianz Bank (Germany):** XGBoost churn classifier with **F1 0.84**; migrated DB2/Teradata data to AWS.',
      'Standardized experimentation frameworks to reduce bias and improve interpretability; Tableau + SQL KPI views improved market-data accuracy 25%.',
    ],
    stack: ['XGBoost', 'K-means', 'AWS', 'Teradata', 'Tableau', 'Statistics'],
  },
];

export { projects } from './projects';

export const publications = [
  {
    year: '2024',
    title: 'Early Sepsis Prediction Using Machine Learning in ICU Patients Using XGBoost and LSTM',
    venue: 'IEEE Conference on Healthcare Informatics 2024',
    link: 'https://doi.org/10.1109/HCI49431.2024.10251506',
  },
  {
    year: '2023',
    title:
      'EduKrishnaa: A Career Guidance Web Application Based on Multi-intelligence Using Multiclass Classification Algorithm',
    venue: 'MIWAI 2023 · Lecture Notes in Computer Science, Springer Nature',
    link: 'https://doi.org/10.1007/978-3-031-36402-0_56',
  },
];

export const skills = [
  { group: 'Modeling & causal', items: ['Causal inference', 'Demand forecasting', 'SARIMAX', 'XGBoost', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'A/B testing'] },
  { group: 'GenAI & NLP', items: ['Agentic workflows', 'Text2SQL', 'Snowflake Cortex AI', 'Databricks LLMs', 'LLM APIs (Anthropic Claude, OpenAI, Azure OpenAI)', 'RAG', 'QLoRA/PEFT', 'FinBERT', 'LLM-as-judge'] },
  { group: 'Data platforms', items: ['Snowflake', 'Databricks', 'PySpark', 'Hive', 'ETL/ELT', 'Bloomberg feeds'] },
  { group: 'MLOps & cloud', items: ['MLflow', 'Docker', 'Kubernetes', 'Airflow', 'Jenkins', 'AWS', 'GCP', 'Azure'] },
  { group: 'BI & languages', items: ['Python', 'SQL', 'R', 'SAS', 'Tableau', 'Power BI', 'QlikView', 'Git'] },
];

export const education = [
  { school: 'University of Texas at Arlington', degree: "Master's of Engineering, Data Science", period: 'Jan 2024 – Dec 2025' },
];

export const certifications = [
  'Meta Data Analyst · Meta',
  'Google Advanced Data Analytics · Google',
  'Data Visualization in Tableau & Power BI · Udemy',
  'Studying LLM evaluation: LLM-as-judge, automated eval frameworks',
];

export const approach = [
  {
    title: 'Start with the decision.',
    body: 'Every model begins with the business question it must change. I define the metric and the action before touching data.',
    points: ['Name the decision', 'Pick one metric', 'Define the baseline'],
  },
  {
    title: 'Make it usable.',
    body: 'A model nobody can query is a notebook. I ship conversational interfaces, dashboards and APIs so non-technical teams self-serve.',
    points: ['Natural-language access', 'Executive dashboards', 'Fast, observable APIs'],
  },
  {
    title: 'Measure, then trust.',
    body: 'Walk-forward validation, confounder control and automated LLM evaluation keep results honest after deployment.',
    points: ['Walk-forward tests', 'Drift monitoring', 'Eval harnesses'],
  },
];
