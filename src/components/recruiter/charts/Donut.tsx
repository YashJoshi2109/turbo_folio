'use client';
export const LEVEL_COLOR = { strong: '#d6ff3f', partial: '#f0c14a', gap: '#ff6b5e' } as const;

export default function Donut({ strong, partial, gap }: { strong: number; partial: number; gap: number }) {
  const total = strong + partial + gap;
  const R = 40, C = 2 * Math.PI * R;
  let off = 0;
  const segs = ([['strong', strong], ['partial', partial], ['gap', gap]] as const).map(([k, n]) => {
    const len = total ? (n / total) * C : 0;
    const el = <circle key={k} cx="60" cy="60" r={R} fill="none" stroke={LEVEL_COLOR[k]} strokeWidth="16" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 60 60)" />;
    off += len;
    return el;
  });
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0" role="img" aria-label={`${strong} strong, ${partial} partial, ${gap} gap of ${total} requirements`}>
        <circle cx="60" cy="60" r={R} fill="none" stroke="#26262a" strokeWidth="16" />
        {segs}
        <text x="60" y="65" textAnchor="middle" fontSize="20" fontWeight="700" fill="#ecebe4" fontFamily="ui-monospace,monospace">{total}</text>
      </svg>
      <ul className="space-y-1.5 text-[12px]">
        {([['strong', '✓ Strong', strong], ['partial', '◐ Partial', partial], ['gap', '✕ Gap', gap]] as const).map(([k, l, n]) => (
          <li key={k} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: LEVEL_COLOR[k] }} aria-hidden="true" />
            <span className="text-[#ecebe4]">{l}</span>
            <span className="tabular-nums text-[#8d8d93]">{n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
