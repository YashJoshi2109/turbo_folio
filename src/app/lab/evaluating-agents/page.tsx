import type { Metadata } from 'next';
import SubShell, { H2 } from '@/components/lab/SubShell';
import LoopDiagram from '@/components/lab/LoopDiagram';
import GateSimulator from '@/components/lab/GateSimulator';

export const metadata: Metadata = {
  title: 'How I evaluate agents | Yash Joshi',
  description: 'Trace, classify, fixed test set, gate: a practitioner method for evaluating LLM agents, with a release gate simulator on synthetic data.',
};

const loop = [
  { t: 'Trace', b: 'I record every model call and every tool call as a span: inputs, outputs, timing and errors. Without that I am guessing why a run failed. The trace is the raw material for everything after it.' },
  { t: 'Classify', b: 'I read failed traces and give each failure a class: tool error, retrieval miss, hallucinated figure, bad arguments, timeout. Classes turn a pile of anecdotes into counts, so I fix the biggest class first instead of the most recent one.' },
  { t: 'Fixed test set', b: 'Each classified failure becomes a regression case that I keep. The set stays fixed between releases so scores are comparable. I add cases, but I do not quietly edit old ones.' },
  { t: 'Gate', b: 'A change ships only if the fixed set passes agreed thresholds, for example on task completion, latency and tool-error rate. The gate is boring on purpose. It replaces the argument about whether a change feels better.' },
];

export default function EvaluatingAgents() {
  return (
    <SubShell kicker="Lab · method">
      <p className="kicker">Lab / Method</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">How I evaluate agents<span className="text-acid">.</span></h1>
      <p className="mt-6 max-w-2xl text-lg text-paper/80">
        A failure found in a trace becomes a test case, and the fixed test set decides whether a change ships. This is the general method I use for LLM agents, not a report on one system.
      </p>

      <H2>The loop</H2>
      <div className="max-w-md"><LoopDiagram /></div>
      <ol className="mt-8 grid gap-4 md:grid-cols-2">
        {loop.map((s, i) => (
          <li key={s.t} className="rounded-xl border border-line bg-panel p-5">
            <p className="font-mono text-xs uppercase tracking-widest text-acid">{String(i + 1).padStart(2, '0')} / {s.t}</p>
            <p className="mt-2 text-sm leading-relaxed text-paper/80">{s.b}</p>
          </li>
        ))}
      </ol>

      <H2>Code evaluators vs LLM-as-judge</H2>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-panel p-5">
          <h3 className="font-mono text-xs uppercase tracking-widest text-acid">Code evaluators</h3>
          <p className="mt-2 text-sm leading-relaxed text-paper/80">I use code whenever the answer can be checked exactly: did the right tool run, are the arguments valid, does the figure match the source, did the run finish in budget. They are fast, free to rerun and never drift.</p>
        </div>
        <div className="rounded-xl border border-line bg-panel p-5">
          <h3 className="font-mono text-xs uppercase tracking-widest text-acid">LLM-as-judge</h3>
          <p className="mt-2 text-sm leading-relaxed text-paper/80">I use a judge when meaning matters and code cannot see it: is the answer faithful to the sources, is it relevant, is the tone right. A judge is a model with its own failure modes, so I treat it as an instrument that needs calibrating.</p>
        </div>
      </div>
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-paper/80">
        Judges are biased in known ways: they can prefer longer answers, prefer the first option shown, and favour text that resembles their own style. To calibrate, I label a sample by hand and measure agreement between judge and human with Cohen&apos;s kappa. Kappa is observed agreement minus the agreement expected by chance, divided by one minus the chance agreement. A value near zero means the judge agrees no better than chance, so I fix the rubric before trusting its scores.
      </p>

      <H2>Release gate simulator</H2>
      <GateSimulator />
    </SubShell>
  );
}
