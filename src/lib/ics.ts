/** RFC 5545 iCalendar builder + Google/Outlook web calendar URLs. */
export type IcsInput = {
  uid: string;
  startMs: number;
  endMs: number;
  summary: string;
  description?: string;
  location?: string;
  method?: 'REQUEST' | 'PUBLISH';
  status?: 'TENTATIVE' | 'CONFIRMED';
  organizer?: { name?: string; email: string };
  attendees?: { name?: string; email: string }[];
};

const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export const icsText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

const param = (s: string) => s.replace(/[\r\n"]/g, ' ').replace(/[;:,]/g, ' ').trim();
const mailto = (e: string) => `mailto:${e.replace(/[\s<>"]/g, '')}`;

/** Fold at 75 octets (UTF-8), continuation lines start with one space. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = '';
  let curBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (curBytes + b > limit) {
      parts.push(cur);
      cur = '';
      curBytes = 0;
      limit = 74; // leading space counts as one octet
    }
    cur += ch;
    curBytes += b;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

export function buildIcs(i: IcsInput): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yash Joshi Portfolio//Scheduler//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${i.method ?? 'PUBLISH'}`,
    'BEGIN:VEVENT',
    `UID:${i.uid}`,
    `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(i.startMs)}`,
    `DTEND:${utc(i.endMs)}`,
    `SUMMARY:${icsText(i.summary)}`,
  ];
  if (i.description) lines.push(`DESCRIPTION:${icsText(i.description)}`);
  if (i.location) lines.push(`LOCATION:${icsText(i.location)}`);
  if (i.organizer) lines.push(`ORGANIZER;CN=${param(i.organizer.name || i.organizer.email)}:${mailto(i.organizer.email)}`);
  for (const a of i.attendees ?? [])
    lines.push(`ATTENDEE;CN=${param(a.name || a.email)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:${mailto(a.email)}`);
  lines.push(`STATUS:${i.status ?? 'TENTATIVE'}`, 'TRANSP:OPAQUE', 'END:VEVENT', 'END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

type UrlInput = { startMs: number; endMs: number; title: string; details?: string; location?: string };

export function googleCalendarUrl(i: UrlInput) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: i.title, dates: `${utc(i.startMs)}/${utc(i.endMs)}` });
  if (i.details) q.set('details', i.details);
  if (i.location) q.set('location', i.location);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export function outlookCalendarUrl(i: UrlInput) {
  const q = new URLSearchParams({
    path: '/calendar/action/compose',
    rootpath: '/calendar/view/Month',
    subject: i.title,
    startdt: new Date(i.startMs).toISOString(),
    enddt: new Date(i.endMs).toISOString(),
  });
  if (i.details) q.set('body', i.details);
  if (i.location) q.set('location', i.location);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${q.toString()}`;
}
