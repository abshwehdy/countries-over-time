import { SITE } from '@/site.config';
import type { Category, TimelineEvent } from '@/lib/types';
import { eventPath } from '@/lib/slug';
import { C, dc } from '@/lib/data-colour';
import { AR_MONTHS, t } from '@/lib/i18n';
import { abs } from '@/lib/seo';
import OtdShare from './OtdShare';
import type { OtdItem } from '@/lib/otd-card';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TZ: string = SITE.timeZone;

/** Today's month and day in the country's time zone. */
function todayInCountry(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get('year'), m: get('month'), d: get('day') };
}

const daysUntil = (from: { y: number; m: number; d: number }, m: number, d: number) => {
  const a = Date.UTC(from.y, from.m - 1, from.d);
  let b = Date.UTC(from.y, m - 1, d);
  if (b < a) b = Date.UTC(from.y + 1, m - 1, d);
  return Math.round((b - a) / 86400000);
};

export default function OnThisDay({ events, categories }: { events: TimelineEvent[]; categories: Category[] }) {
  const lang = events[0]?.lang === 'ar' ? 'ar' : 'en';
  const L = t(lang).otd;
  const months = lang === 'ar' ? AR_MONTHS : MONTHS;
  const today = todayInCountry();
  const exact = events.filter((e) => e.date_precision === 'exact' && e.verification_status !== 'placeholder');
  if (!exact.length) return null;

  const withMD = exact.map((e) => {
    const [y, m, d] = e.event_date.split('-').map(Number);
    return { e, y, m, d, until: daysUntil(today, m, d) };
  });
  const todays = withMD.filter((x) => x.m === today.m && x.d === today.d).sort((a, b) => b.y - a.y);
  const upcoming = withMD.filter((x) => x.until > 0).sort((a, b) => a.until - b.until || b.y - a.y).slice(0, 3);
  const list = todays.length ? todays : upcoming;
  const dateLabel = `${today.d} ${months[today.m - 1]}`;
  // For the share image: entries featured on the homepage first, then the most recent.
  const cardItems: OtdItem[] = [...todays]
    .sort((a, b) => Number(b.e.is_featured) - Number(a.e.is_featured) || b.y - a.y)
    .map(({ e, y }) => ({
      year: y, ago: L.ago(today.y - y), title: e.title, summary: e.short_description ?? null,
      status: e.verification_status === 'verified' ? 'verified' : 'needs_review', href: abs(eventPath(e)),
    }));
  const T = t(lang);

  return (
    <section aria-labelledby="otd-h" className="mt-16 border-t border-line pt-8">
      <div className="grid gap-6 md:grid-cols-4">
        <div>
          <div className="flex items-end justify-between gap-3 md:flex-col md:items-start md:justify-start">
            <div>
              <h2 id="otd-h" className="text-[13px] text-ink-mute">{L.title}</h2>
              <p className="font-serif text-[40px] leading-none text-ink">{dateLabel}</p>
            </div>
            {cardItems.length > 0 && (
              <OtdShare monthNumber={today.m} card={{
                lang, day: today.d, month: months[today.m - 1], items: cardItems,
                labels: { eyebrow: L.title, siteName: T.siteName, referenced: T.badge.referenced, review: T.badge.review },
              }} />
            )}
          </div>
          {!todays.length && <p className="mt-2 text-sm text-ink-mute">{L.none}</p>}
        </div>
        <ol className="space-y-4 md:col-span-3">
          {list.map(({ e, y, m, d, until }) => {
            const ago = today.y - y + (todays.length ? 0 : until > 0 && (m < today.m || (m === today.m && d < today.d)) ? 1 : 0);
            const c = categories.find((cc) => cc.id === e.category_id);
            return (
              <li key={e.id}>
                <a href={eventPath(e)} className="group grid gap-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-5">
                  <span className="text-sm tabular-nums text-ink-mute">
                    {todays.length ? y : `${d} ${months[m - 1]} ${y}`}
                    <span className="block text-xs">{todays.length ? L.ago(ago) : until === 1 ? L.tomorrow : L.inDays(until)}</span>
                  </span>
                  <span>
                    <span className="flex items-center gap-2 font-medium text-ink group-hover:underline">
                      {c && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: dc(c.color ?? '#46494e') }} />}
                      <span {...(e.lang === 'ar' && !e.translated ? { lang: 'en', dir: 'ltr' } : {})}>{e.title}</span>
                    </span>
                    {e.short_description && <span className="mt-0.5 block text-sm text-ink-soft" {...(e.lang === 'ar' && (!e.translated || e.en_fields?.includes('short_description')) ? { lang: 'en', dir: 'ltr' } : {})}>{e.short_description}</span>}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
