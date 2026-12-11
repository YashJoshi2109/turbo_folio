import results from '@/lib/copilot/eval-results.json';

type Cfg = { id: string; label: string; hits: number; total: number; accuracy: number };

const COLORS = ['#6d5dfc', '#a0457a', '#c2415a', '#e0492f', '#ff5a1f'];

/** Ablation chart: retrieval hit-rate of each cumulative agent configuration, measured by scripts/eval-copilot.ts. */
export default function EvalChart({ compact = false }: { compact?: boolean }) {
  const cfgs = results.configs as Cfg[];
  const h = compact ? 150 : 200;
  return (
    <figure className="m-0">
      <figcaption className="mb-8 font-sans text-[13px] font-bold text-[#ecebe4]">Retrieval accuracy by agent configuration</figcaption>
      <div className="relative pl-9" style={{ height: h + 44 }}>
        {[0, 25, 50, 75, 100].map((t) => (
          <div key={t} className="absolute left-0 right-0 flex items-center text-[10px] text-[#8d8d93]" style={{ bottom: 44 + (t / 100) * h - 6 }}>
            <span className="w-8 text-right">{t}%</span>
            <span className="ml-1 h-px flex-1 bg-[#26262a]" />
          </div>
        ))}
        <div className="absolute bottom-[44px] left-9 right-0 flex justify-around gap-1.5 sm:gap-3" style={{ height: h }} role="img" aria-label={cfgs.map((c) => `${c.label} ${c.accuracy}%`).join(', ')}>
          {cfgs.map((c, i) => (
            <div key={c.id} className="relative h-full min-w-0 flex-1">
              <span className="absolute left-0 right-0 text-center text-[12px] font-bold tabular-nums text-[#ecebe4]" style={{ bottom: `calc(${c.accuracy}% + 4px)` }}>{c.accuracy.toFixed(1)}</span>
              <div className="absolute bottom-0 left-1/2 w-full max-w-[88px] -translate-x-1/2" style={{ height: `${c.accuracy}%`, background: COLORS[i % COLORS.length] }} />
            </div>
          ))}
        </div>
        <div className="absolute bottom-0 left-9 right-0 flex justify-around gap-1.5 sm:gap-3">
          {cfgs.map((c) => (
            <span key={c.id} className="min-w-0 flex-1 text-center text-[10px] leading-tight text-[#8d8d93]">{c.label}</span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[#8d8d93]">
        Measured on {results.n} hand-written questions about this site&apos;s own résumé and case studies: a question counts as a hit when the picked chunks cover every part of it.
        This is retrieval accuracy, not LLM answer accuracy. Re-run with <code className="text-[#ecebe4]">npx tsx scripts/eval-copilot.ts</code>. {(results as { note?: string }).note} Generated {results.generatedAt.slice(0, 10)}.
      </p>
    </figure>
  );
}
