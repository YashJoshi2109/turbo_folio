export const traceRoles = [
  { id: 'orchestrator', label: 'orchestrator', what: 'plans, reads sources, writes code, integrates fixes', color: '#d6ff3f' },
  { id: 'researcher', label: 'researcher', what: 'fetched the reference site and reported its structure', color: '#38bdf8' },
  { id: 'ui-designer', label: 'layout-reviewer', what: 'reviewed the live build at 1440 px and 390 px for layout and accessibility', color: '#f472b6' },
  { id: 'case-study-builder', label: 'case-study-builder', what: 'built the case-study pages', color: '#fb923c' },
  { id: 'showcase-builder', label: 'showcase-builder', what: 'built the experience scroller and 3D project showcase', color: '#a78bfa' },
  { id: 'lab-builder', label: 'lab-builder', what: 'built the lab pages', color: '#2dd4bf' },
] as const;

export type RoleId = (typeof traceRoles)[number]['id'];

export type TraceStep = {
  n: string;
  /** First entry is the lead role; extra entries ran in parallel on the same step. */
  roles: RoleId[];
  action: string;
  /** What went wrong, if anything. */
  error?: string;
  /** How the error was resolved. */
  fix?: string;
  /** Result line shown for steps without an error. */
  result?: string;
  /** ok = clean, error-fixed = failed then retried successfully, partial = finished with a stated gap. */
  status: 'ok' | 'error-fixed' | 'partial';
};

// Real steps of this redesign session. Nothing is added beyond what happened.
export const traceSteps: TraceStep[] = [
  { n: '01', roles: ['orchestrator'], action: 'Read the new résumé PDF and screenshots of the reference site', status: 'ok' },
  { n: '02', roles: ['orchestrator'], action: 'Audited the old cyber/3D portfolio source; found content conflicting with the résumé', status: 'ok' },
  {
    n: '03',
    roles: ['orchestrator'],
    action: "Tried a 'web-fetch' agent type to read the reference site",
    error: "'No such tool available'",
    fix: 'Retried by launching the fetch through the general Agent tool',
    status: 'error-fixed',
  },
  {
    n: '04',
    roles: ['researcher'],
    action: 'Fetched the reference portfolio and resolved its short link (301 to a LinkedIn post)',
    result: 'Partial: fonts, colours and JS libraries were not readable from converted markup',
    status: 'partial',
  },
  { n: '05', roles: ['orchestrator'], action: 'Downloaded the reference tour and trace source with curl to understand the tour mechanics', status: 'ok' },
  {
    n: '06',
    roles: ['orchestrator'],
    action: 'First read of the old components returned truncated output',
    error: 'Truncated output',
    fix: 'Re-read the files in two passes',
    status: 'error-fixed',
  },
  { n: '07', roles: ['orchestrator'], action: 'Removed the old 3D UI and 8 unused dependencies', status: 'ok' },
  { n: '08', roles: ['orchestrator'], action: 'Wrote the résumé-sourced content file', status: 'ok' },
  { n: '09', roles: ['orchestrator'], action: 'Built the editorial design system and 12 components; typecheck and production build passed', status: 'ok' },
  { n: '10', roles: ['ui-designer'], action: 'Reviewed the live build at 1440px and 390px; 0 console errors, 10 findings', status: 'ok' },
  { n: '11', roles: ['orchestrator'], action: 'Fixed 8 of the findings (focus management, carousel, menu, targets); typecheck clean', status: 'ok' },
  { n: '12', roles: ['orchestrator'], action: 'Added the auto-scrolling build tour; ran it in a real browser: about 55 s on a 390px viewport, 0 console errors', status: 'ok' },
  { n: '13', roles: ['orchestrator'], action: 'Wrote the six-project case-study data model from the résumé', status: 'ok' },
  {
    n: '14',
    roles: ['showcase-builder', 'case-study-builder', 'lab-builder'],
    action: 'Built the experience scroller and 3D project showcase, the case-study pages, and the lab, in parallel',
    status: 'ok',
  },
];

export const roleColor = (id: RoleId) => traceRoles.find((r) => r.id === id)!.color;

/** CSS background for a step: solid for one role, hard-stop stripes for parallel roles. */
export function stepBackground(s: TraceStep): string {
  if (s.roles.length === 1) return roleColor(s.roles[0]);
  const w = 100 / s.roles.length;
  const stops = s.roles.map((r, i) => `${roleColor(r)} ${i * w}% ${(i + 1) * w}%`).join(', ');
  return `linear-gradient(to bottom, ${stops})`;
}

export function traceStats() {
  const errors = traceSteps.filter((s) => s.error).length;
  const fixed = traceSteps.filter((s) => s.error && s.fix).length;
  const roles = new Set(traceSteps.flatMap((s) => s.roles)).size;
  return { steps: traceSteps.length, errors, fixed, roles };
}
