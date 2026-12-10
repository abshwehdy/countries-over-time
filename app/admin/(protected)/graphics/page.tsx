import { SITE } from '@/site.config';
import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { getArchiveData, localizeData } from '@/lib/data';
import { AR_MONTHS, EN_MONTHS, t, type Lang } from '@/lib/i18n';
import { abs } from '@/lib/seo';
import { eventPath } from '@/lib/slug';
import OtdStudio from '@/components/admin/OtdStudio';

export const dynamic = 'force-dynamic';

function countryToday() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: SITE.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const g = (k: string) => Number(p.find((x) => x.type === k)?.value);
  return { y: g('year'), m: g('month'), d: g('day') };
}

export default async function Graphics({ searchParams }: { searchParams: Promise<{ date?: string; d?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const today = countryToday();
  const pick = /^(\d{2})-(\d{2})$/.exec(sp.date ?? '') ?? /^\d{4}-(\d{2})-(\d{2})$/.exec(sp.d ?? '');
  const m = pick ? Number(pick[1]) : today.m;
  const d = pick ? Number(pick[2]) : today.d;
  const valid = m >= 1 && m <= 12 && d >= 1 && d <= 31;
  const en = await getArchiveData();
  const ar = localizeData(en, 'ar');

  const card = (lang: Lang) => {
    const data = lang === 'ar' ? ar : en;
    const T = t(lang);
    const items = data.events
      .filter((e) => e.date_precision === 'exact' && e.verification_status !== 'placeholder')
      .filter((e) => { const [, mm, dd] = e.event_date.split('-').map(Number); return mm === m && dd === d; })
      .sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || b.event_date.localeCompare(a.event_date))
      .map((e) => {
        const y = Number(e.event_date.slice(0, 4));
        return {
          id: e.id, year: y, ago: T.otd.ago(today.y - y), title: e.title, summary: e.short_description ?? null,
          status: (e.verification_status === 'verified' ? 'verified' : 'needs_review') as 'verified' | 'needs_review',
          href: abs(eventPath(e)), translated: lang === 'en' || e.translated !== false,
        };
      });
    return {
      lang, day: d, month: (lang === 'ar' ? AR_MONTHS : EN_MONTHS)[m - 1], items,
      labels: { eyebrow: T.otd.title, siteName: T.siteName, referenced: T.badge.referenced, review: T.badge.review },
    };
  };
  const shift = (n: number) => {
    const dt = new Date(Date.UTC(2024, m - 1, d + n)); // 2024 is a leap year, so 29 February is reachable
    return `${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
  };
  const isToday = m === today.m && d === today.d;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium">Social graphics</h1>
        <p className="mt-1 text-sm text-ink-mute">&ldquo;On this day&rdquo; images for Instagram, Facebook, WhatsApp and X, in English and Arabic, with a caption to copy. Only published entries with an exact date are used.</p>
      </div>
      <form className="flex flex-wrap items-center gap-2">
        <Link href={`?date=${shift(-1)}`} className="btn-ghost !px-3" aria-label="Previous day">←</Link>
        <label htmlFor="g-date" className="sr-only">Day</label>
        <input id="g-date" type="date" name="d" defaultValue={`2024-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`} className="input !w-48"
          aria-describedby="g-date-hint" />
        <button className="btn-ghost">Show</button>
        <Link href={`?date=${shift(1)}`} className="btn-ghost !px-3" aria-label="Next day">→</Link>
        {!isToday && <Link href="/admin/graphics" className="text-sm text-oxblood underline">Back to today</Link>}
        <span id="g-date-hint" className="text-xs text-ink-mute">The year is ignored: only the day and month matter.</span>
      </form>
      {valid ? <OtdStudio key={`${m}-${d}`} en={card('en')} ar={card('ar')} monthNumber={m} /> : <p>Choose a valid day.</p>}
    </div>
  );
}
