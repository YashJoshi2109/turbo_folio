'use client';

export default function TourButton({ className = 'btn', children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={`tour-btn ${className}`} onClick={() => window.dispatchEvent(new Event('tour:replay'))}>
      {children}
    </button>
  );
}
