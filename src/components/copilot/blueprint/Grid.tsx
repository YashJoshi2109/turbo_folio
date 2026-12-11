import React from 'react';
import { C, H, MONO, W } from './theme';

/** Blueprint sheet: grid, rulers with dimension ticks, crop marks. */
export const Grid: React.FC = () => {
  const minor: React.ReactNode[] = [];
  for (let x = 0; x <= W; x += 20) {
    const major = x % 100 === 0;
    minor.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={H} stroke={C.cyan} strokeOpacity={major ? 0.1 : 0.04} strokeWidth={1} />);
  }
  for (let y = 0; y <= H; y += 20) {
    const major = y % 100 === 0;
    minor.push(<line key={`h${y}`} x1={0} y1={y} x2={W} y2={y} stroke={C.cyan} strokeOpacity={major ? 0.1 : 0.04} strokeWidth={1} />);
  }
  const ticks: React.ReactNode[] = [];
  for (let x = 40; x <= W - 40; x += 40) {
    const big = (x - 40) % 200 === 0;
    ticks.push(<line key={`tx${x}`} x1={x} y1={H - 14} x2={x} y2={H - (big ? 24 : 19)} stroke={C.cyan} strokeOpacity={0.5} />);
    if (big)
      ticks.push(
        <text key={`tl${x}`} x={x + 3} y={H - 26} fontSize={8} fill={C.cyan} fillOpacity={0.55} fontFamily={MONO}>
          {x - 40}
        </text>,
      );
  }
  for (let y = 40; y <= H - 40; y += 40) {
    const big = (y - 40) % 200 === 0;
    ticks.push(<line key={`ty${y}`} x1={W - 14} y1={y} x2={W - (big ? 24 : 19)} y2={y} stroke={C.cyan} strokeOpacity={0.5} />);
  }
  const m = 14;
  const L = 22;
  const crop = (x: number, y: number, sx: number, sy: number, k: string) => (
    <g key={k} stroke={C.acid} strokeOpacity={0.8} strokeWidth={1.2}>
      <line x1={x} y1={y} x2={x + sx * L} y2={y} />
      <line x1={x} y1={y} x2={x} y2={y + sy * L} />
    </g>
  );
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      {minor}
      {ticks}
      <rect x={m} y={m} width={W - 2 * m} height={H - 2 * m} fill="none" stroke={C.cyan} strokeOpacity={0.25} />
      {crop(m, m, 1, 1, 'a')}
      {crop(W - m, m, -1, 1, 'b')}
      {crop(m, H - m, 1, -1, 'c')}
      {crop(W - m, H - m, -1, -1, 'd')}
    </svg>
  );
};
