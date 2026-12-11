/**
 * Seeded SYNTHETIC datasets for the lab pages. Illustrative only: not production data,
 * not results from any real system. Same seed gives the same data on server and client.
 */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- trace explorer (agent-evaluation page) ---------------- */

export type SpanKind = 'plan' | 'retrieve' | 'tool' | 'model' | 'check';
export type Span = { kind: SpanKind; name: string; ms: number; error?: string };
export type SynRun = {
  id: string;
  steps: number;
  toolCalls: number;
  errors: number;
  latencyMs: number;
  passed: boolean;
  failedChecks: string[];
  spans: Span[];
};

const TOOLS = ['price_lookup', 'filings_search', 'xgboost_signal', 'sentiment_scan', 'shap_explain'];
const ERR_CLASSES = ['tool error', 'retrieval miss', 'hallucinated figure', 'bad arguments', 'timeout'];

export function makeExplorerRuns(count = 60, seed = 20260101): SynRun[] {
  const rnd = mulberry32(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  return Array.from({ length: count }, (_, i) => {
    const toolCalls = 1 + Math.floor(rnd() * 4);
    const spans: Span[] = [{ kind: 'plan', name: 'plan the question', ms: 120 + Math.floor(rnd() * 260) }];
    spans.push({ kind: 'retrieve', name: 'retrieve filings', ms: 300 + Math.floor(rnd() * 900) });
    let errors = 0;
    for (let t = 0; t < toolCalls; t++) {
      const bad = rnd() < 0.14;
      if (bad) errors++;
      spans.push({
        kind: 'tool',
        name: pick(TOOLS),
        ms: 150 + Math.floor(rnd() * 800),
        error: bad ? pick(['tool error', 'bad arguments', 'timeout']) : undefined,
      });
    }
    const halluc = rnd() < 0.07;
    spans.push({ kind: 'model', name: 'compose answer', ms: 500 + Math.floor(rnd() * 1800) });
    const failedChecks: string[] = [];
    if (errors > 1) failedChecks.push('tool-call accuracy');
    if (halluc) failedChecks.push('faithfulness');
    if (rnd() < 0.05) failedChecks.push('task completion');
    spans.push({
      kind: 'check',
      name: failedChecks.length ? `checks: ${failedChecks.length} failed` : 'checks: all passed',
      ms: 20 + Math.floor(rnd() * 60),
      error: halluc ? 'hallucinated figure' : undefined,
    });
    return {
      id: `syn-${String(i + 1).padStart(3, '0')}`,
      steps: spans.length,
      toolCalls,
      errors,
      latencyMs: spans.reduce((s, x) => s + x.ms, 0),
      passed: failedChecks.length === 0,
      failedChecks,
      spans,
    };
  });
}

export { ERR_CLASSES };

/* ---------------- release gate simulator ---------------- */

/** One synthetic release candidate, summarised over its own (imaginary) test-set run. */
export type GateRun = { id: number; completion: number; p95s: number; toolErrPct: number };

export function makeGateRuns(count = 200, seed = 7741): GateRun[] {
  const rnd = mulberry32(seed);
  const gauss = () => {
    const u = Math.max(rnd(), 1e-9);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
  };
  return Array.from({ length: count }, (_, id) => ({
    id,
    completion: Math.min(100, Math.max(70, 94 + gauss() * 3)),
    p95s: Math.max(1.5, 4 + gauss() * 1.1),
    toolErrPct: Math.max(0, 2.2 + gauss() * 1.3),
  }));
}
