import type { Metadata } from 'next';
import { traceRoles, traceSteps, traceStats, roleColor } from '@/lib/trace';
import TraceStrip from '@/components/lab/TraceStrip';
import SubShell, { Note, H2 } from '@/components/lab/SubShell';

export const metadata: Metadata = {
  title: 'The agent run behind this site | Yash Joshi',
  description: 'The recorded agent steps behind this portfolio redesign: roles, errors, fixes and results.',
};

const label = (s: (typeof traceSteps)[number]) =>
  s.status === 'error-fixed' ? 'error, fixed' : s.status === 'partial' ? 'partial' : 'ok';

export default function BuildTrace() {
  const st = traceStats();
  const counters = [
    { v: st.steps, l: 'Steps' },
    { v: st.errors, l: 'Errors' },
    { v: st.fixed, l: 'Retried and fixed' },
    { v: st.roles, l: 'Roles' },
  ];
  return (
    <SubShell kicker="Lab · recorded run">
      <p className="kicker">Lab / Replay the build</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">
        The agent run behind this site<span className="text-acid">.</span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-paper/80">
        {st.steps} recorded steps from the redesign session, one bar per step, coloured by the role that did the work.
        The <a href="/" className="text-acid underline">build tour on the homepage</a> replays the idea.
      </p>
      <div className="mt-6 max-w-2xl">
        <Note label="Disclaimer">
          Steps and results are real. Cursor motion, typing and the cursor count in the tour are a visualization. The
          real number of distinct agents involved: orchestrator, 1 research agent, 1 design-review agent and 3 builders.
        </Note>
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
        {counters.map((c) => (
          <div key={c.l} className="rounded-lg border border-line bg-panel p-4">
            <dd className="font-display text-4xl font-extrabold text-acid">{c.v}</dd>
            <dt className="mt-1 font-mono text-[11px] uppercase tracking-wider text-mute">{c.l}</dt>
          </div>
        ))}
      </dl>

      <h2 className="kicker mb-4 mt-14 text-acid">The run</h2>
      <div className="rounded-2xl border border-line bg-panel p-4 md:p-6">
        <TraceStrip />
      </div>

      <h2 className="kicker mb-4 mt-14 text-acid">Roles</h2>
      <dl className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {traceRoles.map((r) => (
          <div key={r.id} className="rounded-lg border border-line p-4">
            <dt className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: r.color }} />
              {r.label}
            </dt>
            <dd className="mt-2 text-sm text-mute">{r.what}</dd>
          </div>
        ))}
      </dl>

      <H2>Every step</H2>
      <ol className="divide-y divide-line border-y border-line">
        {traceSteps.map((s) => (
          <li key={s.n} id={`step-${s.n}`} className="grid scroll-mt-6 gap-2 py-6 md:grid-cols-[56px_1fr_auto]">
            <span className="font-mono text-sm text-acid">{s.n}</span>
            <div>
              <p className="font-semibold">{s.action}</p>
              {s.error && (
                <p className="mt-1 text-mute">
                  <span aria-hidden="true">&times; </span>Error: {s.error}.{' '}
                  <span aria-hidden="true">&#10003; </span>Fixed: {s.fix}.
                </p>
              )}
              {s.result && <p className="mt-1 text-mute">{s.result}</p>}
            </div>
            <p className="font-mono text-[11px] uppercase tracking-widest" style={{ color: roleColor(s.roles[0]) }}>
              {s.roles.join(' + ')} &middot; {label(s)}
            </p>
          </li>
        ))}
      </ol>
    </SubShell>
  );
}
