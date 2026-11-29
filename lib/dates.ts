import type { DatePrecision, Period, TimelineEvent } from './types';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function parts(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return { y, m: m || 1, d: d || 1 };
}

export function eventYear(e: Pick<TimelineEvent, 'event_date'>) {
  return parts(e.event_date).y;
}

/** Decimal year used for positioning, e.g. 2011-07-01 → 2011.5 */
export function yearFloat(date: string, precision: DatePrecision = 'exact') {
  const { y, m, d } = parts(date);
  if (precision === 'year') return y + 0.5;
  if (precision === 'month') return y + (m - 1 + 0.5) / 12;
  return y + (m - 1) / 12 + (d - 1) / 365;
}

export function formatEventDate(e: Pick<TimelineEvent, 'event_date' | 'date_precision' | 'date_label'>) {
  if (e.date_label) return e.date_label;
  const { y, m, d } = parts(e.event_date);
  switch (e.date_precision) {
    case 'year':
      return String(y);
    case 'month':
      return `${MONTHS[m - 1]} ${y}`;
    case 'approximate':
      return `c. ${y}`;
    default:
      return `${d} ${MONTHS[m - 1]} ${y}`;
  }
}

export function formatShortDate(e: Pick<TimelineEvent, 'event_date' | 'date_precision'>) {
  const { y, m, d } = parts(e.event_date);
  if (e.date_precision === 'year') return String(y);
  if (e.date_precision === 'approximate') return `c. ${y}`;
  if (e.date_precision === 'month') return `${MONTHS[m - 1].slice(0, 3)} ${y}`;
  return `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
}

export const currentYear = () => new Date().getFullYear();

/** Period for an event: explicit period_id, otherwise inferred from the year. */
export function periodFor(e: TimelineEvent, periods: Period[]) {
  if (e.period_id) {
    const p = periods.find((p) => p.id === e.period_id);
    if (p) return p;
  }
  const y = eventYear(e);
  return periods.find((p) => y >= p.start_year && y < (p.end_year ?? 99999));
}

export function sortChronological<T extends { event_date: string }>(list: T[], dir: 'desc' | 'asc' = 'desc') {
  return [...list].sort((a, b) => (dir === 'desc' ? b.event_date.localeCompare(a.event_date) : a.event_date.localeCompare(b.event_date)));
}

export function formatTimestamp(ts: string) {
  try {
    return new Date(ts).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return ts;
  }
}
