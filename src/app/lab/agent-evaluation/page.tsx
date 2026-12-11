import type { Metadata } from 'next';
import { projects } from '@/lib/projects';
import SubShell, { Note, H2 } from '@/components/lab/SubShell';
import TraceExplorer from '@/components/lab/TraceExplorer';

export const metadata: Metadata = {
  title: 'Agent evaluation dashboard | Yash Joshi',
  description: 'QuantTrade-AI evaluation figures, metric definitions, a planned RAG comparison and a synthetic trace explorer.',
};

const metrics = [
  { m: 'Task completion', q: 'Did the agent finish what the case asked for?', how: 'Code: assert the final answer contains the required fields and the expected end state. Open-ended cases would add a judge.', who: 'Code first, judge for open-ended' },
  { m: 'Tool-call accuracy', q: 'Did it call the right tool with valid arguments?', how: 'Code: compare each call to the expected tool name and an argument schema check.', who: 'Code' },
  { m: 'Process reliability', q: 'Did the run finish cleanly?', how: 'Code: no unhandled error, within the step and time budget, retries bounded.', who: 'Code' },
  { m: 'Faithfulness', q: 'Is every claim supported by the retrieved sources?', how: 'LLM-as-judge on claim-by-claim support, plus a code check that every figure in the answer appears in a source.', who: 'Judge + code' },
  { m: 'Relevance', q: 'Does the answer address the question asked?', how: 'LLM-as-judge with a rubric, checked against a sample of human labels.', who: 'LLM-as-judge' },
];

export default function AgentEvaluation() {
  const p = projects.find((x) => x.slug === 'quanttrade-ai')!;
  const n = (label: string) => p.numbers.find((x) => x.label === label)!;
  const stats = ['P95 latency', 'Requests per second', 'Synthetic persona cases', 'Agent task completion', 'Tool-call accuracy', 'Process reliability', 'Backtested Sharpe ratio', 'Information coefficient']
    .map((l) => p.numbers.find((x) => x.label === l) ?? { value: '', label: l })
    .filter((x) => x.value);
  const lat = n('P95 latency'), rps = n('Requests per second');

  return (
    <SubShell kicker="Lab · agent evaluation">
      <p className="kicker">Lab / Agent evaluation</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">Watch the agents work<span className="text-acid">.</span></h1>
      <p className="mt-6 max-w-2xl text-lg text-paper/80">
        How I measure the QuantTrade-AI research agents: the headline figures, what each metric means, and a trace explorer to show what reading a run looks like.
      </p>
      <div className="mt-6 max-w-3xl">
        <Note label="Data note">
          The figures in the stat grid and latency panel are the résumé figures from the QuantTrade-AI evaluation harness. The harness, including the LLM-as-judge layer, is still being designed, and the cases are synthetic personas, not real users. Everything in the trace explorer is generated and is labelled synthetic.
        </Note>
      </div>

      <H2>Headline figures</H2>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-line bg-panel p-4">
            <dd className="font-display text-3xl font-extrabold text-acid md:text-4xl">{s.value}</dd>
            <dt className="mt-1 font-mono text-[11px] uppercase tracking-wider text-mute">{s.label}</dt>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-mute">Sharpe ratio is backtested, not live trading.</p>

      <H2>Latency and throughput</H2>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-line bg-panel p-5">
          <p className="font-display text-5xl font-extrabold text-acid">{lat.value}</p>
          <p className="mt-1 font-mono text-xs uppercase tracking-wider text-mute">P95 latency</p>
          <p className="mt-3 text-sm text-paper/75">95 of 100 requests finish at or under this time. It is the tail users feel, which is why I report it instead of the average.</p>
        </div>
        <div className="rounded-lg border border-line bg-panel p-5">
          <p className="font-display text-5xl font-extrabold text-acid">{rps.value}</p>
          <p className="mt-1 font-mono text-xs uppercase tracking-wider text-mute">Requests per second</p>
          <p className="mt-3 text-sm text-paper/75">Throughput on Llama-3 inference behind async FastAPI. The two figures go together: the P95 is quoted at this load.</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-mute">No other percentiles are shown because I do not have them to share.</p>

      <H2>RAG-only vs RAG + fine-tuned</H2>
      <Note label="Planned">
        This comparison is planned, not reported. The résumé says the harness is being designed, so there are no results here. The headline figures above are not split by arm.
      </Note>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-left text-sm">
          <caption className="sr-only">Planned comparison, no results yet</caption>
          <thead>
            <tr className="font-mono text-[11px] uppercase tracking-wider text-mute">
              <th scope="col" className="border-b border-line p-3">Metric</th>
              <th scope="col" className="border-b border-line p-3">RAG-only</th>
              <th scope="col" className="border-b border-line p-3">RAG + fine-tuned (QLoRA/PEFT)</th>
            </tr>
          </thead>
          <tbody>
            {['Task completion', 'Faithfulness', 'Relevance', 'P95 latency'].map((m) => (
              <tr key={m}>
                <th scope="row" className="border-b border-line p-3 font-normal">{m}</th>
                <td className="border-b border-line p-3 font-mono text-xs text-mute">Not measured yet</td>
                <td className="border-b border-line p-3 font-mono text-xs text-mute">Not measured yet</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2>Metric definitions</H2>
      <p className="mb-4 max-w-2xl text-paper/75">How each metric would be scored. Code checks are cheap and exact, so they come first. A judge is used only where meaning matters.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="sr-only">Metric definitions and scoring method</caption>
          <thead>
            <tr className="font-mono text-[11px] uppercase tracking-wider text-mute">
              {['Metric', 'Question', 'How it would be scored', 'Scorer'].map((h) => (
                <th key={h} scope="col" className="border-b border-line p-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.map((r) => (
              <tr key={r.m} className="align-top">
                <th scope="row" className="border-b border-line p-3 font-semibold">{r.m}</th>
                <td className="border-b border-line p-3 text-paper/80">{r.q}</td>
                <td className="border-b border-line p-3 text-paper/80">{r.how}</td>
                <td className="border-b border-line p-3 font-mono text-xs text-acid">{r.who}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2>Trace explorer</H2>
      <Note>
        60 illustrative runs from a seeded random generator. They show the shape of a trace review, not what QuantTrade-AI actually did. Sort by a column, filter to failures, then pick a run id to read its spans.
      </Note>
      <div className="mt-4">
        <TraceExplorer />
      </div>
      <p className="mt-10 text-sm text-mute">
        Method behind this: <a href="/lab/evaluating-agents" className="text-acid underline">how I evaluate agents</a>.
      </p>
    </SubShell>
  );
}
