'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { nav, profile } from '@/lib/content';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const toggle = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const ids = nav.map((n) => n.href.slice(1));
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) firstLink.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-acid focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line/60 bg-ink/80 backdrop-blur-md">
        <motion.div style={{ scaleX: progress }} className="absolute inset-x-0 bottom-0 h-px origin-left bg-acid" />
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8" aria-label="Primary">
          <a href="#home" className="py-2 font-display text-sm font-extrabold uppercase tracking-wider">
            Yash Joshi<span className="text-acid">.</span>
          </a>
          <ul className="hidden items-center gap-7 lg:flex">
            {nav.map((n) => (
              <li key={n.href}>
                <a
                  href={n.href}
                  aria-current={active === n.href.slice(1) ? 'location' : undefined}
                  className={`font-mono text-xs uppercase tracking-widest transition-colors hover:text-acid ${active === n.href.slice(1) ? 'text-acid' : 'text-mute'}`}
                >
                  {n.label}
                </a>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('recruiter:open'))} className="font-mono text-xs uppercase tracking-widest text-acid hover:underline">
                For recruiters
              </button>
            </li>
            <li>
              <a href={profile.resume} target="_blank" rel="noreferrer" className="btn !px-4 !py-2">
                Résumé
              </a>
            </li>
          </ul>
          <button
            ref={toggle}
            className="px-2 py-3 font-mono text-xs uppercase tracking-widest lg:hidden"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex flex-col justify-center bg-ink px-8 lg:hidden"
          >
            <ul className="space-y-3">
              {nav.map((n, i) => (
                <motion.li key={n.href} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 * i }}>
                  <a ref={i === 0 ? firstLink : undefined} href={n.href} onClick={() => setOpen(false)} className="display block text-5xl hover:text-acid">
                    {n.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <a href={profile.resume} target="_blank" rel="noreferrer" className="btn btn-primary mt-10 self-start">
              Résumé (PDF)
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
