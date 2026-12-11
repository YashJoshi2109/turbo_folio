import Reveal, { SectionHead } from '@/components/Reveal';
import TraceStrip from '@/components/lab/TraceStrip';
import LoopDiagram from '@/components/lab/LoopDiagram';
import { traceSteps } from '@/lib/trace';

// Figures below are the QuantTrade-AI numbers from src/lib/projects.ts (resume figures).
const stats = [
  { v: '3.9s', l: 'P95 latency' },
  { v: '20/s', l: 'Requests per second' },
  { v: '2,500+', l: 'Synthetic cases' },
];
const bars = [
  { v: 96.4, l: 'Task completion' },
  { v: 98.2, l: 'Tool-call accuracy' },
  { v: 99.2, l: 'Process reliability' },
];

function Card({ n, title, blurb, href, cta, children, delay }: { n: string; title: string; blurb: string; href: string; cta: string; children: React.ReactNode; delay: number }) {
  return (
    <Reveal delay={delay} className="h-full">
      <article className="flex h-full flex-col rounded-2xl border border-line bg-panel p-5 md:p-6">
        <p className="kicker"><span className="text-acid">{n}</span> / Lab</p>
        <h3 className="display mt-3 text-2xl md:text-3xl">{title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-paper/75">{blurb}</p>
        <div className="my-6 flex-1">{children}</div>
        <a href={href} className="btn min-h-[44px] self-start">{cta} <span aria-hidden="true">&rarr;</span></a>
      </article>
    </Reveal>
  );
}

export default function Lab() {
  return (
    <section id="lab" className="section">
      <SectionHead n="06" kicker="Lab" title="The lab" />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card n="01" title="Agent evaluation" href="/lab/agent-evaluation" cta="Open the dashboard" delay={0}
          blurb="The QuantTrade-AI evaluation figures, with what each metric means and what is still planned.">
          <dl className="grid grid-cols-3 gap-2">
            {stats.map((s) => (
              <div key={s.l} className="rounded-lg border border-line p-2.5">
                <dd className="font-display text-lg font-extrabold text-acid sm:text-xl md:text-lg lg:text-xl xl:text-2xl">{s.v}</dd>
                <dt className="mt-1 font-mono text-[10px] uppercase leading-tight tracking-wider text-mute">{s.l}</dt>
              </div>
            ))}
          </dl>
          <ul className="mt-5 space-y-3">
            {bars.map((b) => (
              <li key={b.l}>
                <div className="flex justify-between font-mono text-[11px] uppercase tracking-wider">
                  <span className="text-mute">{b.l}</span>
                  <span>{b.v}%</span>
                </div>
                <div role="meter" aria-label={b.l} aria-valuemin={0} aria-valuemax={100} aria-valuenow={b.v} className="mt-1.5 h-2 rounded-full bg-line">
                  <div className="h-2 rounded-full bg-acid" style={{ width: `${b.v}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-mute">Resume figures, 0 to 100% scale</p>
        </Card>

        <Card n="02" title="Replay the build" href="/build-trace" cta="Read every step" delay={0.1}
          blurb={`${traceSteps.length} recorded steps of the agent session that built this site. Hover or use arrow keys to read one.`}>
          <TraceStrip compact />
        </Card>

        <Card n="03" title="How I evaluate agents" href="/lab/evaluating-agents" cta="Read the method" delay={0.2}
          blurb="A failure found in a trace becomes a test case, and the fixed test set decides whether a change ships.">
          <LoopDiagram />
        </Card>
      </div>
    </section>
  );
}
