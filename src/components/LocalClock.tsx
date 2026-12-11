'use client';

import { useEffect, useState } from 'react';

const TZ = 'America/Chicago'; // Dallas, Texas: shows CST in winter and CDT in summer

/** Live clock for Yash's local time so visitors know when he is likely reachable. */
export default function LocalClock({ className = '', withDate = false }: { className?: string; withDate?: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <span className={className} aria-hidden="true">--:--:--</span>;
  const time = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(now);
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'short' }).formatToParts(now).find((p) => p.type === 'timeZoneName')?.value ?? 'CT';
  const date = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric' }).format(now);
  return (
    <time className={className} dateTime={now.toISOString()} title="Yash's local time in Dallas, Texas">
      <span className="tabular-nums">{time}</span> {zone}
      {withDate && <span className="text-mute"> · {date}</span>}
    </time>
  );
}
