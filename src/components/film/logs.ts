import type { AgentId } from './theme';

export type LogKind = 'tool' | 'file' | 'msg';
export type LogEntry = { at: number; agent: AgentId; kind: LogKind; text: string };

const L = (at: number, agent: AgentId, kind: LogKind, text: string): LogEntry => ({ at, agent, kind, text });

/** Per-scene log lines (frame is local to the scene). Counters are counts of these lines, nothing more. */
export const LOGS: LogEntry[][] = [
  [
    L(6, 'orchestrator', 'tool', 'read YashJoshiResume.pdf'),
    L(24, 'orchestrator', 'msg', 'plan: 8 scenes, 7 helpers'),
    L(48, 'researcher', 'tool', 'fetch reference site'),
    L(66, 'builder', 'tool', 'scaffold components'),
    L(84, 'layout-stylist', 'tool', 'read tailwind.config.ts'),
    L(100, 'copy-editor', 'tool', 'read src/lib/content.ts'),
    L(116, 'motion-director', 'tool', 'read framer-motion setup'),
    L(132, 'data-viz', 'tool', 'read src/lib/lab-data.ts'),
    L(148, 'evaluator', 'tool', 'read evalset.ts'),
  ],
  [
    L(10, 'builder', 'file', 'src/components/Hero.tsx'),
    L(28, 'copy-editor', 'tool', 'headline from profile.role'),
    L(52, 'layout-stylist', 'tool', 'summary block, 2 columns'),
    L(80, 'data-viz', 'tool', 'stats from heroStats'),
    L(108, 'motion-director', 'tool', 'reveal on scroll'),
    L(130, 'builder', 'tool', 'ask-bar opens Copilot'),
    L(158, 'a11y-reviewer', 'msg', 'focus order checked'),
  ],
  [
    L(10, 'builder', 'file', 'src/components/About.tsx'),
    L(34, 'copy-editor', 'tool', 'trim summary2 copy'),
    L(70, 'layout-stylist', 'tool', 'capability grid 3 x 2'),
    L(104, 'copy-editor', 'tool', 'cards from capabilities'),
    L(140, 'motion-director', 'tool', 'stagger cards'),
  ],
  [
    L(10, 'builder', 'file', 'src/components/Experience.tsx'),
    L(30, 'motion-director', 'tool', 'pin section, map scroll to x'),
    L(64, 'layout-stylist', 'tool', 'outlined titles, year chips'),
    L(110, 'copy-editor', 'tool', 'roles from experience[]'),
    L(150, 'a11y-reviewer', 'msg', 'reduced motion: stacked list'),
  ],
  [
    L(10, 'builder', 'file', 'src/components/Cover.tsx'),
    L(32, 'builder', 'file', 'src/app/projects/[slug]'),
    L(60, 'motion-director', 'tool', 'perspective stack, fan out'),
    L(96, 'layout-stylist', 'tool', 'index list beside stack'),
    L(130, 'builder', 'tool', 'auto-advance timer'),
  ],
  [
    L(10, 'builder', 'file', 'src/components/Lab.tsx'),
    L(34, 'data-viz', 'tool', 'bar rows from eval results'),
    L(66, 'evaluator', 'tool', 'read eval-results.json'),
    L(100, 'data-viz', 'tool', 'trace table rows'),
    L(136, 'evaluator', 'msg', 'labels match the data'),
  ],
  [
    L(8, 'builder', 'file', 'src/components/copilot/'),
    L(30, 'builder', 'file', 'src/app/api/copilot/'),
    L(60, 'evaluator', 'tool', 'run pipeline on question'),
    L(110, 'red-team', 'tool', 'probe guard stage'),
    L(150, 'copy-editor', 'msg', 'answer cites sources'),
  ],
  [
    L(8, 'test-runner', 'tool', 'check at 390 px'),
    L(40, 'a11y-reviewer', 'tool', 'check at 768 px'),
    L(72, 'perf-profiler', 'tool', 'check at 1440 px'),
    L(104, 'red-team', 'tool', 'count horizontal overflow'),
    L(130, 'test-runner', 'tool', 'count console errors'),
    L(160, 'orchestrator', 'msg', 'ship'),
  ],
];

export const kindCounts = (entries: LogEntry[], upTo: number) => {
  let tool = 0;
  let file = 0;
  for (const e of entries) {
    if (e.at > upTo) continue;
    if (e.kind === 'tool') tool++;
    else if (e.kind === 'file') file++;
  }
  return { tool, file };
};
