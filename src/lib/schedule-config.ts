/**
 * Single editable scheduling config + DST-correct slot math.
 * All wall-clock logic uses Intl with an explicit IANA zone; the machine timezone is never consulted.
 */
export const SCHEDULE = {
  timezone: 'America/Chicago',
  weekdays: [1, 2, 3, 4, 5], // 0 = Sun ... 6 = Sat
  startHour: 9, // 09:00 CT
  endHour: 17, // 17:00 CT (a meeting must END by this time)
  stepMinutes: 30, // start-time grid
  durations: [15, 30, 45, 60] as const,
  defaultDuration: 30 as number,
  meetingTypes: ['Recruiter intro call', 'Interview', 'Project or collaboration chat', 'Other'] as const,
  minLeadHours: 12,
  horizonDays: 21,
  blockedDates: [] as string[], // 'YYYY-MM-DD' in Chicago time, e.g. holidays or travel
};

export type MeetingType = (typeof SCHEDULE.meetingTypes)[number];
export type Duration = (typeof SCHEDULE.durations)[number];

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function dtf(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    });
    fmtCache.set(tz, f);
  }
  return f;
}

export function partsInTz(ms: number, tz: string = SCHEDULE.timezone) {
  const o: Record<string, number> = {};
  for (const p of dtf(tz).formatToParts(new Date(ms))) if (p.type !== 'literal') o[p.type] = Number(p.value);
  return { y: o.year, mo: o.month, d: o.day, h: o.hour % 24, mi: o.minute, s: o.second };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Offset (ms) of `tz` from UTC at the given instant. */
function offsetAt(ms: number, tz: string) {
  const p = partsInTz(ms, tz);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000;
}

/** UTC instant (ms) for a wall-clock time on a calendar date in the schedule timezone. */
export function wallToUtc(dateISO: string, h: number, mi: number, tz: string = SCHEDULE.timezone) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const o1 = offsetAt(guess, tz);
  let t = guess - o1;
  const o2 = offsetAt(t, tz);
  if (o2 !== o1) t = guess - o2;
  return t;
}

export function dateISOInTz(ms: number, tz: string = SCHEDULE.timezone) {
  const p = partsInTz(ms, tz);
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
}

export function addDaysISO(dateISO: string, n: number) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function weekdayOf(dateISO: string) {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type DayStatus = { available: boolean; reason?: string };

/** Why a day can or cannot be booked (cheap checks first, then actual slot availability). */
export function dayStatus(dateISO: string, nowMs: number = Date.now(), durationMin: number = SCHEDULE.defaultDuration): DayStatus {
  if (!DATE_RE.test(dateISO)) return { available: false, reason: 'Invalid date' };
  const today = dateISOInTz(nowMs);
  if (dateISO < today) return { available: false, reason: 'In the past' };
  if (!SCHEDULE.weekdays.includes(weekdayOf(dateISO))) return { available: false, reason: 'Weekend, not available' };
  if (dateISO > addDaysISO(today, SCHEDULE.horizonDays)) return { available: false, reason: `Beyond the ${SCHEDULE.horizonDays}-day window` };
  if (SCHEDULE.blockedDates.includes(dateISO)) return { available: false, reason: 'Unavailable that day' };
  if (generateSlots(dateISO, durationMin, nowMs).length === 0) return { available: false, reason: 'No times left that day' };
  return { available: true };
}

/** Slot start instants (UTC ISO strings) for a Chicago calendar date, honoring lead time, horizon, weekdays and blocked dates. */
export function generateSlots(dateISO: string, durationMin: number = SCHEDULE.defaultDuration, nowMs: number = Date.now()): string[] {
  if (!DATE_RE.test(dateISO)) return [];
  const today = dateISOInTz(nowMs);
  if (dateISO < today || dateISO > addDaysISO(today, SCHEDULE.horizonDays)) return [];
  if (!SCHEDULE.weekdays.includes(weekdayOf(dateISO)) || SCHEDULE.blockedDates.includes(dateISO)) return [];
  const earliest = nowMs + SCHEDULE.minLeadHours * 3_600_000;
  const out: string[] = [];
  for (let m = SCHEDULE.startHour * 60; m + durationMin <= SCHEDULE.endHour * 60; m += SCHEDULE.stepMinutes) {
    const t = wallToUtc(dateISO, Math.floor(m / 60), m % 60);
    if (t >= earliest) out.push(new Date(t).toISOString());
  }
  return out;
}

/** Server-side re-validation: strict ISO UTC instant, allowed duration, and an actual generated slot. */
export function isValidSlot(startISO: unknown, durationMin: unknown, nowMs: number = Date.now()): boolean {
  if (typeof startISO !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(startISO)) return false;
  if (!(SCHEDULE.durations as readonly number[]).includes(durationMin as number)) return false;
  const t = Date.parse(startISO);
  if (!Number.isFinite(t)) return false;
  return generateSlots(dateISOInTz(t), durationMin as number, nowMs).some((s) => Date.parse(s) === t);
}

export function formatInTz(ms: number, tz: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts }).format(new Date(ms));
}
export function tzAbbrev(ms: number, tz: string) {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName')?.value ?? tz;
}
export const isValidTimeZone = (tz: unknown) => {
  if (typeof tz !== 'string' || tz.length > 64) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
};

/** Contact email for fallbacks: env first, else the portfolio profile (never hardcoded here). */
export const CONTACT_EMAIL_ENV = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';
