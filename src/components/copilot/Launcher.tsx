'use client';

type Props = { open: boolean; onOpen: () => void };

export default function Launcher({ open, onOpen }: Props) {
  if (open) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Ask Yash's copilot (Command K)"
      aria-haspopup="dialog"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 inline-flex h-12 min-w-[48px] items-center justify-center gap-2.5 rounded-full border border-[#d6ff3f]/60 bg-[#131315]/95 px-3.5 sm:h-11 sm:min-h-[44px] sm:rounded-sm sm:border-[#26262a] font-mono text-[12px] text-[#ecebe4] shadow-lg backdrop-blur transition-colors hover:border-[#d6ff3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ff3f]"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d6ff3f] opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#d6ff3f]" />
      </span>
      <span className="hidden sm:inline">Ask Yash&apos;s copilot</span>
      <span className="text-[12px] font-bold text-[#d6ff3f] sm:hidden" aria-hidden="true">ASK</span>
      <kbd className="hidden rounded-sm border border-[#26262a] px-1.5 py-0.5 text-[10px] text-[#8d8d93] sm:inline">⌘K</kbd>
    </button>
  );
}
