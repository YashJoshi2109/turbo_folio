'use client';
import type { MatchResult } from '@/lib/recruiter/types';

export default function Radar({ cats }: { cats: MatchResult['categories'] }) {
  const n = cats.length || 1;
  const cx = 150, cy = 150, R = 95;
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  const poly = (f: (c: MatchResult['categories'][number]) => number) =>
    cats.map((c, i) => pt(i, R * Math.max(0.02, Math.min(1, f(c)))).join(',')).join(' ');
  const anyAsked = cats.some((c) => c.asked);
  return (
    <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-[340px]" role="img" aria-label="Radar chart of Yash's capability by category and the job's demand where it asks (table below has the same data)">
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <polygon key={g} points={cats.map((_, i) => pt(i, R * g).join(',')).join(' ')} fill="none" stroke="#26262a" />
      ))}
      {cats.map((_, i) => {
        const [x, y] = pt(i, R);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#26262a" />;
      })}
      {anyAsked && <polygon points={poly((c) => (c.asked ? c.demand : 0))} fill="#8d8d93" fillOpacity="0.18" stroke="#8d8d93" strokeWidth="1.5" strokeDasharray="4 3" />}
      <polygon points={poly((c) => c.capability)} fill="#d6ff3f" fillOpacity="0.22" stroke="#d6ff3f" strokeWidth="2" />
      {cats.map((c, i) => {
        const [x, y] = pt(i, R + 22);
        return <text key={c.id} x={x} y={y} textAnchor={x < cx - 6 ? 'end' : x > cx + 6 ? 'start' : 'middle'} dominantBaseline="middle" fontSize="10" fill="#ecebe4" fontFamily="ui-monospace,monospace">{c.label}</text>;
      })}
    </svg>
  );
}
