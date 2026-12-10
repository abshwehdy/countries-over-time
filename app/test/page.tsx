import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import OnThisDay from '@/components/public/OnThisDay';
import StoryMode, { type StoryEvent, type StoryPeriod } from '@/components/public/StoryMode';
import { getLocalizedData } from '@/lib/data';
import { getLang } from '@/lib/lang-server';
import { periodFor, formatEventDate } from '@/lib/dates';
import { eventPath } from '@/lib/slug';
import { lp } from '@/lib/i18n';

/** Test page for the proposed "story mode": the timeline as a vertical feed. Not indexed, not in the sitemap. */
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Story mode (test)', robots: { index: false, follow: false } };

const trim = (s: string | null | undefined, n: number) => (!s ? null : s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);

export default async function StoryTest() {
  const lang = await getLang();
  const data = await getLocalizedData(lang);
  // Newest first: the page opens on the present and each scroll goes back in time.
  const periods: StoryPeriod[] = [...data.periods].sort((a, b) => b.start_year - a.start_year)
    .map((p) => ({ id: p.id, name: p.name, start: p.start_year, end: p.end_year, color: p.color ?? '#888', description: p.description }));
  const cats = Object.fromEntries(data.categories.map((c) => [c.id, c]));
  const events: StoryEvent[] = data.events
    .filter((e) => e.verification_status !== 'placeholder')
    .sort((a, b) => b.event_date.localeCompare(a.event_date))
    .map((e) => ({
      id: e.id, year: Number(e.event_date.slice(0, 4)), date: formatEventDate(e), title: e.title,
      summary: e.short_description ?? null, full: trim(e.full_description, 700), location: e.location ?? null,
      period: periodFor(e, data.periods)?.id ?? null, category: e.category_id ? cats[e.category_id]?.name ?? null : null,
      categoryId: e.category_id ?? null, color: e.category_id ? cats[e.category_id]?.color ?? null : null,
      verified: e.verification_status === 'verified', contested: !!e.contested_notes, href: eventPath(e),
      english: lang === 'ar' && e.translated === false,
    }));
  const categories = data.categories.filter((c) => events.some((e) => e.categoryId === c.id)).map((c) => ({ id: c.id, name: c.name, color: c.color ?? '#888' }));

  return (
    <>
      <SiteHeader active="timeline" />
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6 [&>section]:mt-6 [&>section]:border-t-0 [&>section]:pt-2">
        <OnThisDay events={data.events} categories={data.categories} />
      </div>
      <StoryMode lang={lang} events={events} periods={periods} categories={categories} timelineHref={lp(lang, '/')} />
      <SiteFooter />
    </>
  );
}
