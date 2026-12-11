import type { StageId } from '@/lib/copilot/types';

export const W = 1280;
export const H = 720;
export const FPS = 30;
export const DURATION = 420;

export const C = {
  ink: '#0b0b0c',
  panel: '#131315',
  line: '#26262a',
  paper: '#ecebe4',
  mute: '#8d8d93',
  acid: '#d6ff3f',
  cyan: '#6fd3ff',
  cyanDim: 'rgba(111,211,255,0.28)',
  cyanFaint: 'rgba(111,211,255,0.08)',
};

export const MONO = 'var(--font-mono), ui-monospace, SFMono-Regular, Menlo, monospace';
export const DISPLAY = 'var(--font-display), var(--font-sans), system-ui, sans-serif';

export const STAGE_ORDER: { id: StageId; label: string; agent: string }[] = [
  { id: 'input', label: 'Input', agent: 'router' },
  { id: 'guard', label: 'Guard', agent: 'router' },
  { id: 'intent', label: 'Intent', agent: 'router' },
  { id: 'tokenize', label: 'Tokenize', agent: 'retriever' },
  { id: 'embed', label: 'Embed', agent: 'retriever' },
  { id: 'retrieve', label: 'Retrieve', agent: 'retriever' },
  { id: 'rerank', label: 'Rerank', agent: 'ranker' },
  { id: 'plan', label: 'Plan', agent: 'writer' },
  { id: 'generate', label: 'Generate', agent: 'writer' },
  { id: 'cite', label: 'Cite', agent: 'verifier' },
];

/** Frame at which each stage activates. */
export const START: Record<StageId, number> = {
  input: 8,
  guard: 38,
  intent: 68,
  tokenize: 98,
  embed: 140,
  retrieve: 170,
  rerank: 215,
  plan: 245,
  generate: 270,
  cite: 350,
};

export const NODE = { w: 110, h: 132, gap: 12, x0: 36, y: 80 };
export const nodeX = (i: number) => NODE.x0 + i * (NODE.w + NODE.gap);

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
