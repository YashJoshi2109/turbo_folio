/** Shared contract between the engine, the blueprint renderer and the Copilot UI. */

export type Chunk = {
  id: string; // e.g. "exp-0-b2"
  source: string; // human label, e.g. "Experience · UT Arlington"
  href?: string; // in-site link (#experience, /projects/slug)
  text: string;
  tokens: number; // real token count under the engine tokenizer
};

export type ScoredChunk = Chunk & {
  tf: number; // raw lexical score
  rerank: number; // final score after rerank (0..1)
  picked: boolean; // used in the answer context
};

export type StageId = 'input' | 'guard' | 'intent' | 'tokenize' | 'embed' | 'retrieve' | 'rerank' | 'plan' | 'generate' | 'cite';

export type Stage = {
  id: StageId;
  label: string; // "Tokenize"
  agent: string; // which agent role owns it: "router" | "retriever" | "ranker" | "writer" | "verifier"
  ms: number; // simulated-but-proportional duration; real compute time is in realMs
  realMs: number; // measured compute time of the step (performance.now)
  detail: string; // one-line, real facts: "7 tokens, vocab 412"
};

export type Trace = {
  query: string;
  intent: 'greeting' | 'identity' | 'experience' | 'project' | 'skills' | 'contact' | 'hire' | 'research' | 'metrics' | 'smalltalk' | 'unknown';
  intentConfidence: number; // 0..1
  guard: { ok: boolean; note: string };
  queryTokens: string[];
  chunksTotal: number;
  corpusTokens: number;
  retrieved: ScoredChunk[]; // top-k, ordered by rerank desc
  stages: Stage[];
  answer: string; // markdown-lite: **bold**, newlines, no HTML
  answerTokens: string[]; // answer split for streaming display
  citations: { n: number; chunkId: string; source: string; href?: string }[];
  followups: string[];
  grounded: boolean; // false when nothing relevant: answer says so
  totalMs: number;
  /** Set when a real LLM wrote the answer from the picked chunks. */
  engine?: 'extractive' | 'llm';
  /** Agentic RAG extras (all computed for real by the engine). */
  subQueries?: { q: string; tokens: string[]; topIds: string[] }[];
  iterations?: { n: number; reason: string; queries: string[]; newChunks: number; coverage: number }[];
  fusion?: { method: 'rrf'; k: number; lists: number; fused: number };
  claims?: { text: string; n: number | null; support: number; ok: boolean }[];
  verifier?: { supported: number; total: number; score: number };
  agentsRun?: { agent: string; role: string; ms: number; note: string }[];
  llm?: { model: string; inTokens: number; outTokens: number; ms: number } | null;
};
