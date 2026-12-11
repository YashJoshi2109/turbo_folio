'use client';
import { useEffect, useState } from 'react';

const BAND_COLOR: Record<string, string> = {
  exceptional: '#d6ff3f',
  strong: '#b4e04a',
  good: '#e0c34a',
  partial: '#f0a24a',
  weak: '#ff6b5e',
};
export const bandColor = (b: string) => BAND_COLOR[b] ?? '#d6ff3f';

export default function Gauge({ value, band, reduced }: { value: number; band: string; reduced: boolean }) {
  const [v, setV] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced) { setV(value); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 1100);
      setV(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);
  const R = 84, C = Math.PI * R; // semicircle length
  const color = bandColor(band);
  const pct = Math.max(0, Math.min(100, v)) / 100;
  return (
    <svg viewBox="0 0 200 124" role="img" aria-label={`Fit score ${Math.round(value)} out of 100`} className="mx-auto w-full max-w-[260px]">
      <path d="M16 104 A84 84 0 0 1 184 104" fill="none" stroke="#26262a" strokeWidth="14" strokeLinecap="round" />
      <path d="M16 104 A84 84 0 0 1 184 104" fill="none" stroke={color} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${C * pct} ${C}`} />
      {[0, 25, 50, 75, 100].map((t) => {
        const a = Math.PI * (1 - t / 100);
        return <line key={t} x1={100 + 95 * Math.cos(a)} y1={104 - 95 * Math.sin(a)} x2={100 + 101 * Math.cos(a)} y2={104 - 101 * Math.sin(a)} stroke="#8d8d93" strokeWidth="1" />;
      })}
      <text x="100" y="94" textAnchor="middle" fontSize="44" fontWeight="700" fill="#ecebe4" fontFamily="ui-monospace,monospace">{Math.round(v)}</text>
      <text x="100" y="116" textAnchor="middle" fontSize="10" fill="#8d8d93" fontFamily="ui-monospace,monospace">/ 100</text>
    </svg>
  );
}
