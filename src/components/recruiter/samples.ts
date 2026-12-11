export type Sample = { id: string; label: string; title: string; text: string };

/** Synthetic sample job descriptions. Not real postings. */
export const SAMPLES: Sample[] = [
  {
    id: 'ds',
    label: 'Data Scientist',
    title: 'Data Scientist (sample)',
    text: `Data Scientist, Customer Analytics (sample posting)

About the role
We are looking for a Data Scientist to own forecasting and experimentation for our retail business. You will partner with product and operations to turn messy data into decisions.

Responsibilities
- Build and deploy forecasting and causal inference models (time series, uplift modeling, A/B testing).
- Write production-quality Python and SQL; work with Snowflake or Databricks.
- Train gradient boosting models (XGBoost, LightGBM) and communicate trade-offs to non-technical stakeholders.
- Build dashboards in Tableau or Power BI for executive reporting.

Requirements
- 3+ years of experience as a data scientist or in a similar analytics role.
- Strong Python, SQL, pandas, scikit-learn.
- Solid statistics: hypothesis testing, regression, experiment design.
- Experience with cloud platforms (AWS or Azure).

Nice to have
- Experience with MLflow, Airflow or similar MLOps tooling.
- Exposure to LLMs or retrieval-augmented generation.`,
  },
  {
    id: 'mle',
    label: 'ML Engineer',
    title: 'Machine Learning Engineer (sample)',
    text: `Machine Learning Engineer, Platform (sample posting)

You will build and operate the systems that take models from notebook to production.

What you will do
- Design training and inference pipelines in Python with PyTorch and scikit-learn.
- Deploy models as services using Docker and Kubernetes on AWS.
- Own CI/CD, monitoring, drift detection and model versioning with MLflow.
- Orchestrate batch workflows with Airflow; work with Spark on large datasets.

Requirements
- 4+ years of experience in machine learning engineering or software engineering.
- Strong Python and SQL; production experience with FastAPI or similar.
- Hands-on with AWS (S3, SageMaker, Lambda) and infrastructure as code.
- Experience with feature stores, data validation and testing for ML.

Preferred
- Experience serving LLMs or embedding models.
- Familiarity with Terraform and Kafka.`,
  },
  {
    id: 'ai',
    label: 'AI Engineer',
    title: 'AI Engineer, LLM Applications (sample)',
    text: `AI Engineer, LLM Applications (sample posting)

We are building agentic products on top of large language models and need an engineer who ships.

Responsibilities
- Build retrieval-augmented generation (RAG) systems with vector databases and embeddings.
- Design multi-agent workflows with LangChain or LangGraph; implement tool calling and function calling.
- Evaluate LLM outputs: build eval harnesses, measure hallucination and groundedness.
- Fine-tune open models (LoRA) and apply prompt engineering best practices.
- Ship APIs with Python, FastAPI and deploy on AWS or Azure.

Requirements
- 3+ years of software or ML engineering experience.
- Production experience with OpenAI, Anthropic or open-source LLMs.
- Strong Python; familiarity with Hugging Face Transformers and PyTorch.
- Comfortable with Text2SQL, semantic search and reranking.

Nice to have
- Experience with Pinecone, FAISS or pgvector; Next.js or React for demos.`,
  },
  {
    id: 'fe',
    label: 'Frontend (negative control)',
    title: 'Senior Frontend Engineer (sample)',
    text: `Senior Frontend Engineer (sample posting, deliberately unrelated to data/ML)

Own the design system and web app for our consumer mobile-first storefront.

Requirements
- 6+ years building production web apps with React, Angular or Vue.
- Expert in TypeScript, CSS architecture, accessibility (WCAG) and responsive layout.
- Experience with Storybook, Cypress and Playwright, GraphQL and REST.
- Strong knowledge of web performance, Core Web Vitals and Webpack or Vite.
- Experience with Swift or Kotlin for native mobile is a plus.

Nice to have
- Experience with Figma handoff and design tokens.
- Familiarity with Ruby on Rails or Java back ends.`,
  },
];
