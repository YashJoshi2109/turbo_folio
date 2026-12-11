'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

export default function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHead({ n, kicker, title }: { n: string; kicker: string; title: string }) {
  return (
    <Reveal className="mb-14 md:mb-20">
      <p className="kicker mb-5">
        <span className="text-acid">{n}</span> / {kicker}
      </p>
      <h2 className="display break-words text-[2.5rem] sm:text-6xl md:text-8xl">
        {title}
        <span className="text-acid">.</span>
      </h2>
    </Reveal>
  );
}

/** Renders **bold** segments inside a string. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-paper">
            {part}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}
