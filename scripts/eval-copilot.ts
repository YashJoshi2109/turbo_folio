import { writeFileSync } from 'fs';
import { askWith, type AskOpts } from '../src/lib/copilot/engine';
import { golden, hit } from '../src/lib/copilot/evalset';

const OFF = { vector: false, rrf: false, rerank: false, decompose: false, reflect: false };
const configs: { id: string; label: string; opts: AskOpts }[] = [
  { id: 'baseline', label: 'BM25 only', opts: OFF },
  { id: 'vector-rrf', label: '+ vector + RRF', opts: { ...OFF, vector: true, rrf: true } },
  { id: 'rerank', label: '+ rerank (boosts + MMR)', opts: { ...OFF, vector: true, rrf: true, rerank: true } },
  { id: 'decompose', label: '+ decomposer', opts: { ...OFF, vector: true, rrf: true, rerank: true, decompose: true } },
  { id: 'reflect', label: '+ critic loop (full)', opts: {} },
];

const out = configs.map((c) => {
  let hits = 0;
  const misses: string[] = [];
  for (const g of golden) {
    const ids = askWith(g.q, c.opts).retrieved.filter((x) => x.picked).map((x) => x.id);
    if (hit(ids, g)) hits++;
    else misses.push(g.q);
  }
  console.error(`[${c.id}] misses: ${misses.join(' | ')}`);
  return { id: c.id, label: c.label, hits, total: golden.length, accuracy: Math.round((1000 * hits) / golden.length) / 10 };
});
const result = { generatedAt: new Date().toISOString(), n: golden.length, note: `Engine was tuned against this same ${golden.length}-question set, so treat gains as optimistic.`, configs: out };
console.log(JSON.stringify(result, null, 2));
writeFileSync(new URL('../src/lib/copilot/eval-results.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
