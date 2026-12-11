import type { Metadata } from 'next';
import Link from 'next/link';
import Scheduler from '@/components/schedule/Scheduler';
import { SCHEDULE } from '@/lib/schedule-config';

export const metadata: Metadata = {
  title: 'Book a call | Yash Joshi',
  description: 'Request a call with Yash Joshi, Data Scientist and ML Engineer in Dallas, Texas. Pick a time in your own time zone; Yash confirms by email.',
  alternates: { canonical: '/schedule' },
};

const faq = [
  ['How does this work?', 'Pick a day and time, add a few details and send the request. It arrives in my inbox with a calendar file attached. There is no shared calendar, so a request is not an instant booking: I reply by email to confirm or suggest another time.'],
  ['What about time zones?', `I am in Dallas, Texas (Central Time, ${SCHEDULE.startHour}:00 to ${SCHEDULE.endHour}:00, Monday to Friday). Times are shown in your detected zone by default, and you can switch to mine. The calendar file carries the exact instant, so it lands correctly wherever you are.`],
  ['When will I hear back?', 'Yash replies by email to confirm or suggest another time. Check your spam folder if you do not see a reply.'],
  ['Can I change or cancel?', 'Reply to the confirmation email, or send a new request. Nothing is charged and nothing is reserved until confirmed.'],
];

export default function SchedulePage() {
  return (
    <main className="min-h-screen bg-ink text-paper">
      <div className="mx-auto w-full max-w-6xl px-5 py-10 md:px-8 md:py-16">
        <Link href="/" className="inline-flex min-h-[44px] items-center font-mono text-xs uppercase tracking-widest text-mute hover:text-acid">← Portfolio</Link>
        <header className="mt-4 mb-10">
          <p className="kicker mb-2">Dallas, Texas · Central Time</p>
          <h1 className="font-display text-[clamp(2rem,8vw,3.75rem)] font-extrabold leading-none">Book a call with Yash</h1>
          <p className="mt-4 max-w-2xl text-mute">Choose a time that suits you. This sends a request, and Yash confirms by email.</p>
        </header>
        <Scheduler />
        <section className="mt-16 border-t border-line pt-10" aria-labelledby="faq-h">
          <h2 id="faq-h" className="mb-6 font-display text-2xl font-extrabold">Good to know</h2>
          <dl className="grid gap-6 md:grid-cols-2">
            {faq.map(([q, a]) => (
              <div key={q}>
                <dt className="font-mono text-xs uppercase tracking-widest text-acid">{q}</dt>
                <dd className="mt-2 text-mute">{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </main>
  );
}
