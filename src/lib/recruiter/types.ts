/** Shared contract for the Recruiter Match feature (engine, API route and UI). */

export type RoleFamily =
  | 'data-scientist'
  | 'ml-engineer'
  | 'ai-engineer'
  | 'genai-llm'
  | 'mlops'
  | 'data-engineer'
  | 'data-analyst'
  | 'research'
  | 'software'
  | 'other';

export type Category = 'modeling' | 'genai' | 'mlops' | 'data' | 'cloud' | 'bi' | 'languages' | 'domain';

export type Req = {
  id: string; // taxonomy skill id, e.g. "xgboost"
  label: string; // display label, e.g. "XGBoost"
  category: Category;
  kind: 'must' | 'nice';
  weight: number; // relative importance within the JD (mentions, position, must/nice cue)
  sourceText: string; // short snippet from the JD where it appeared
};

export type Evidence = { chunkId: string; source: string; href?: string; text: string; score: number };

export type ReqMatch = {
  req: Req;
  level: 'strong' | 'partial' | 'gap';
  score: number; // 0..1
  evidence: Evidence[]; // top retrieved chunks from Yash's corpus
  note: string; // one honest line: "Shipped in QuantTrade-AI and at UT Arlington" / "No evidence in résumé"
};

export type MatchResult = {
  input: { mode: 'jd' | 'url' | 'skills'; title?: string; company?: string; chars: number; url?: string };
  role: { family: RoleFamily; label: string; confidence: number; aiRelated: boolean };
  seniority: { yearsRequired: number | null; yearsYash: number; level?: string };
  requirements: ReqMatch[];
  categories: { id: Category; label: string; demand: number; coverage: number; capability: number; asked: boolean }[]; // demand/coverage 0..1; capability = Yash's evidenced strength in the category regardless of the JD; asked = JD mentioned it
  score: {
    total: number; // 0..100
    band: 'exceptional' | 'strong' | 'good' | 'partial' | 'weak';
    breakdown: { key: string; label: string; weight: number; value: number; contribution: number }[];
    rolePrior: { applied: boolean; boost: number; reason: string };
    verdict: string;
  };
  strengths: string[];
  gaps: string[];
  talkingPoints: string[];
  recommendedProjects: { slug: string; title: string; why: string }[];
  agents: { agent: string; role: string; ms: number; note: string }[];
  totalMs: number;
  disclaimer: string;
};

export type AnalyzeInput = { text: string; mode: 'jd' | 'url' | 'skills'; url?: string; title?: string };

/** "How Yash can help this company": built from the match result and his real case studies. */
export type ValuePlan = {
  headline: string; // e.g. "Where Yash would add value as a Machine Learning Engineer at Acme"
  roleLabel: string;
  company?: string;
  priorities: { need: string; fit: 'strong' | 'partial' | 'gap'; proof: string; slug?: string }[]; // JD need -> what he already did (with real figure) -> case study
  firstNinety: { when: '30 days' | '60 days' | '90 days'; title: string; detail: string; basedOn: string[] }[]; // plan items grounded in matched skills/projects
  workHeCouldOwn: { title: string; why: string; evidenceSlug?: string }[];
  ramp: { strengths: string[]; learnFast: string[] }; // learnFast = honest gaps he would close, framed plainly
  questionsToAsk: string[]; // good questions for the recruiter/hiring manager
  caveat: string;
};
