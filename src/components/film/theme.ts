export const W = 1280;
export const H = 720;
export const FPS = 30;
export const SCENE_LEN = 180; // 6 s per scene, 8 scenes
export const DURATION = SCENE_LEN * 8; // 1440 frames = 48 s

export const C = {
  ink: '#0b0b0c',
  panel: '#131315',
  line: '#26262a',
  paper: '#ecebe4',
  mute: '#8d8d93',
  acid: '#d6ff3f',
};

export const MONO = 'var(--font-mono), ui-monospace, SFMono-Regular, Menlo, monospace';
export const DISPLAY = 'var(--font-display), var(--font-sans), system-ui, sans-serif';

/** Stage box inside the composition (left of the log panel). */
export const STAGE = { x: 32, y: 74, w: 804, h: 552 };
export const LOGBOX = { x: 856, y: 74, w: 392, h: 552 };

export const AGENTS = {
  orchestrator: '#d6ff3f',
  researcher: '#38bdf8',
  builder: '#a78bfa',
  'layout-stylist': '#f472b6',
  'a11y-reviewer': '#fbbf24',
  'test-runner': '#34d399',
  evaluator: '#fb923c',
  'copy-editor': '#f9a8d4',
  'motion-director': '#22d3ee',
  'perf-profiler': '#facc15',
  'red-team': '#f87171',
  'data-viz': '#2dd4bf',
} as const;
export type AgentId = keyof typeof AGENTS;
export const AGENT_IDS = Object.keys(AGENTS) as AgentId[];

export const SCENES = [
  { id: 'plan', name: 'Plan', blurb: 'Orchestrator reads the résumé and fans work out to 7 agents' },
  { id: 'hero', name: 'Hero', blurb: 'Headline, summary, stats and ask-bar assembled piece by piece' },
  { id: 'about', name: 'About + What I do', blurb: 'Summary and capability cards' },
  { id: 'experience', name: 'Experience', blurb: 'Pinned horizontal scroller, three role panels' },
  { id: 'projects', name: 'Projects', blurb: '3D stacked covers fan out, index auto-advances' },
  { id: 'lab', name: 'Lab', blurb: 'Bar rows and trace table built by evaluator and data-viz' },
  { id: 'copilot', name: 'Copilot', blurb: 'Question typed, 10-stage pipeline lights up, cited answer streams' },
  { id: 'ship', name: 'QA + ship', blurb: 'Checks tick green, then the site ships' },
].map((s, i) => ({ ...s, n: i + 1, from: i * SCENE_LEN, to: (i + 1) * SCENE_LEN - 1 }));

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
/** 0 -> 1 over `dur` frames starting at `at`. */
export const ramp = (frame: number, at: number, dur = 12) => clamp01((frame - at) / dur);
