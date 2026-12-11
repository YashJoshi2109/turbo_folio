'use client';

import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

type Kind = 'ai' | 'code' | 'human' | 'data';
type Node = { label: string; kind: Kind };

const KIND_LABEL: Record<Kind, string> = { ai: 'AI step', code: 'Code step', human: 'Human step', data: 'Data' };

function Person({ color }: { color: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke={color} strokeWidth="1.5" className="shrink-0">
      <circle cx="8" cy="5" r="2.6" />
      <path d="M2.8 14c.6-2.6 2.6-4 5.2-4s4.6 1.4 5.2 4" />
    </svg>
  );
}

function nodeStyle(kind: Kind, accent: string): React.CSSProperties {
  switch (kind) {
    case 'ai':
      return { background: accent, color: '#0b0b0c', border: `1px solid ${accent}` };
    case 'code':
      return { border: '1px solid #ecebe4', color: '#ecebe4' };
    case 'human':
      return { border: '1px dashed #ecebe4', color: '#ecebe4' };
    default:
      return { background: '#131315', border: '1px solid #26262a', color: '#ecebe4' };
  }
}

const hz = (bp: number, c: string) => `@media (min-width:${bp}px){.${c} .fd-line{background-size:8px 1px;background-image:linear-gradient(to right,var(--fd) 50%,transparent 50%);left:0;top:50%;width:100%;height:1px}.${c} .fd-pk{left:0;top:50%;margin:-3px 0 0 -3px}.${c}.fd-on .fd-line{animation:fdh .9s linear infinite}.${c}.fd-on .fd-pk{animation:fdph 1.8s ease-in-out infinite}}`;
const CSS = `
.fd-line{position:absolute;background-size:1px 8px;background-image:linear-gradient(to bottom,var(--fd) 50%,transparent 50%);left:50%;top:0;width:1px;height:100%}
.fd-pk{position:absolute;left:50%;top:0;width:7px;height:7px;margin:-3px 0 0 -3px;border-radius:9999px;background:var(--fd);opacity:0}
@keyframes fdv{to{background-position:0 8px}}
@keyframes fdh{to{background-position:8px 0}}
@keyframes fdpv{0%{top:0;opacity:0}15%{opacity:1}85%{opacity:1}100%{top:100%;opacity:0}}
@keyframes fdph{0%{left:0;opacity:0}15%{opacity:1}85%{opacity:1}100%{left:100%;opacity:0}}
.fd-on .fd-line{animation:fdv .9s linear infinite}
.fd-on .fd-pk{animation:fdpv 1.8s ease-in-out infinite}
${hz(768, 'fd-md')}${hz(1280, 'fd-xl')}
@media (prefers-reduced-motion:reduce){.fd-on .fd-line,.fd-on .fd-pk{animation:none!important}.fd-pk{display:none}}
`;

export default function FlowDiagram({ nodes, accent }: { nodes: Node[]; accent: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const wide = nodes.length > 4; // 5+ nodes stay vertical until there is room
  const kinds = Array.from(new Set(nodes.map((n) => n.kind)));

  return (
    <figure ref={ref} className={`rounded-lg border border-line bg-panel p-5 md:p-8 ${wide ? 'fd-xl' : 'fd-md'} ${inView ? 'fd-on' : ''}`} style={{ ['--fd' as string]: accent }}>
      <style>{CSS}</style>
      <figcaption className="kicker mb-6">
        <span className={wide ? 'xl:hidden' : 'md:hidden'}>Flow, top to bottom</span>
        <span className={wide ? 'hidden xl:inline' : 'hidden md:inline'}>Flow, left to right</span>
      </figcaption>

      <ol className="sr-only">
        {nodes.map((n, i) => (
          <li key={i}>
            Step {i + 1}: {n.label} ({KIND_LABEL[n.kind]})
          </li>
        ))}
      </ol>

      <div aria-hidden="true" className={`flex flex-col items-stretch ${wide ? 'xl:flex-row xl:items-center' : 'md:flex-row md:items-center'}`}>
        {nodes.map((n, i) => (
          <div key={i} className="contents">
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={inView || reduce ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.45, delay: reduce ? 0 : i * 0.12 }}
              className={`flex min-h-[44px] min-w-0 items-center gap-2 rounded-md px-4 py-3 font-mono text-xs uppercase tracking-wider ${wide ? 'xl:flex-1 xl:px-3 xl:text-[10px] xl:tracking-normal' : 'md:flex-1 md:px-3 md:text-[11px]'}`}
              style={nodeStyle(n.kind, accent)}
            >
              <span className={`mr-1 opacity-60 ${wide ? 'xl:hidden' : ''}`}>{String(i + 1).padStart(2, '0')}</span>
              {n.kind === 'human' && <Person color="#ecebe4" />}
              <span className="min-w-0">{n.label}</span>
            </motion.div>
            {i < nodes.length - 1 && (
              <div className={`relative mx-auto h-8 w-6 shrink-0 ${wide ? 'xl:mx-0 xl:h-6 xl:w-6' : 'md:mx-0 md:h-6 md:w-8'}`}>
                <span className="fd-line" style={{ opacity: 0.7 }} />
                <span className="fd-pk" style={{ animationDelay: `${i * 0.25}s` }} />
              </div>
            )}
          </div>
        ))}
      </div>

      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 font-mono text-[11px] uppercase tracking-wider text-mute">
        {kinds.includes('ai') && <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm" style={{ background: accent }} /> AI step</li>}
        {kinds.includes('code') && <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm border border-paper" /> Code step</li>}
        {kinds.includes('human') && <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm border border-dashed border-paper" /> Human step</li>}
        {kinds.includes('data') && <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm border border-line bg-ink" /> Data</li>}
        <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: accent }} /> Data moving between steps</li>
      </ul>
    </figure>
  );
}
