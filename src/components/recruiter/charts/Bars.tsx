'use client';
import type { MatchResult } from '@/lib/recruiter/types';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const pc = (x: number) => `${Math.round(x <= 1 ? x * 100 : x)}%`;

/** Category demand vs coverage bar list (mobile companion to the radar, also visible on desktop). */
export function CategoryBars({ cats }: { cats: MatchResult['categories'] }) {
  return (
    <ul className="space-y-2.5">
      {cats.map((c) => (
        <li key={c.id}>
          <div className="mb-1 flex justify-between gap-2 text-[11px]">
            <span className="text-[#ecebe4]">{c.label}</span>
            <span className="text-right tabular-nums text-[#8d8d93]">
              {c.asked ? `JD demand ${pct(c.demand)} · Yash capability ${pct(c.capability)}` : `not asked by this JD · Yash capability ${pct(c.capability)}`}
            </span>
          </div>
          <div className="relative h-2 bg-[#26262a]" aria-hidden="true">
            {c.asked && <div className="absolute inset-y-0 left-0 bg-[#8d8d93]/50" style={{ width: pct(c.demand) }} />}
            <div className="absolute inset-y-[2px] left-0 bg-[#d6ff3f]" style={{ width: pct(c.capability) }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Stacked weighted breakdown plus per-component rows; role prior shown as its own segment. */
export function Breakdown({ score }: { score: MatchResult['score'] }) {
  const prior = score.rolePrior.applied ? score.rolePrior.boost : 0;
  const colors = ['#d6ff3f', '#b4e04a', '#8fd16a', '#6fb7a0', '#7aa2e0', '#a58be0'];
  const rows = score.breakdown;
  const sum = rows.reduce((a, r) => a + r.contribution, 0) + prior || 1;
  return (
    <div>
      <div className="flex h-5 w-full overflow-hidden bg-[#26262a]" role="img" aria-label={`Score composed of ${rows.map((r) => `${r.label} ${r.contribution.toFixed(1)}`).join(', ')}${prior ? `, role prior ${prior}` : ''}`}>
        {rows.map((r, i) => (
          <div key={r.key} title={`${r.label}: +${r.contribution.toFixed(1)}`} style={{ width: `${(r.contribution / sum) * 100}%`, background: colors[i % colors.length] }} />
        ))}
        {prior > 0 && <div title={`Role prior +${prior}`} style={{ width: `${(prior / sum) * 100}%`, background: 'repeating-linear-gradient(45deg,#ecebe4 0 3px,#131315 3px 6px)' }} />}
      </div>
      <table className="mt-3 w-full text-[11px]">
        <caption className="sr-only">Score breakdown by component</caption>
        <thead className="text-left text-[#8d8d93]">
          <tr><th scope="col" className="py-1 font-normal">Component</th><th scope="col" className="py-1 text-right font-normal">Weight</th><th scope="col" className="py-1 text-right font-normal">Value</th><th scope="col" className="py-1 text-right font-normal">Points</th></tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.key} className="border-t border-[#26262a]">
              <th scope="row" className="py-1.5 pr-2 text-left font-normal text-[#ecebe4]"><span className="mr-2 inline-block h-2 w-2" style={{ background: colors[i % colors.length] }} aria-hidden="true" />{r.label}</th>
              <td className="py-1.5 text-right tabular-nums text-[#8d8d93]">{pc(r.weight)}</td>
              <td className="py-1.5 text-right tabular-nums text-[#8d8d93]">{pc(r.value)}</td>
              <td className="py-1.5 text-right tabular-nums text-[#ecebe4]">+{r.contribution.toFixed(1)}</td>
            </tr>
          ))}
          {prior > 0 && (
            <tr className="border-t border-[#26262a]">
              <th scope="row" className="py-1.5 pr-2 text-left font-normal text-[#ecebe4]"><span className="mr-2 inline-block h-2 w-2 border border-[#ecebe4]" aria-hidden="true" />Role prior</th>
              <td className="py-1.5 text-right text-[#8d8d93]">n/a</td><td className="py-1.5 text-right text-[#8d8d93]">n/a</td>
              <td className="py-1.5 text-right tabular-nums text-[#ecebe4]">+{prior}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
