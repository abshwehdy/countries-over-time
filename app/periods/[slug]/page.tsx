import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import EventLinkList from '@/components/public/EventLinkList';
import { SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getPublicPeriod } from '@/lib/data';
import { periodPath } from '@/lib/slug';
import { collectionLd, langAlternates, ldJson, ogImages } from '@/lib/seo';
import { getLang } from '@/lib/lang-server';
import { lp, t, type Lang } from '@/lib/i18n';
import { C, dc } from '@/lib/data-colour';

export const dynamic = 'force-dynamic';
type Params = { params: Promise<{ slug: string }> };

const span = (p: { start_year: number; end_year: number | null }, lang: Lang = 'en') => `${p.start_year}–${p.end_year ?? t(lang).pages.present}`;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const lang = await getLang();
  const found = await getPublicPeriod((await params).slug, lang);
  if (!found) return { title: 'Period not found', robots: { index: false } };
  const { period, events } = found;
  const title = lang === 'ar' ? `${period.name} (${span(period, lang)}): خط زمني لأبرز الأحداث` : `${period.name} (${span(period)}): timeline of key events`;
  const description = lang === 'ar'
    ? `${period.description ? period.description + ' ' : ''}${t(lang).pages.periodCount(events.length)} موثّقة من ${period.name}.`
    : period.description
      ? `${period.description} ${events.length} referenced events.`
      : `${events.length} referenced events from ${period.name}, ${span(period)}.`;
  return { title, description, alternates: langAlternates(`/periods/${period.slug}`, lang), openGraph: { title, description, url: periodPath(period)!, images: ogImages() }, twitter: { card: 'summary_large_image', images: ['/og.png'] } };
}

export default async function PeriodPage({ params }: Params) {
  const lang = await getLang();
  const L = t(lang);
  const found = await getPublicPeriod((await params).slug, lang);
  if (!found) notFound();
  if (found.redirectTo) permanentRedirect(found.redirectTo);
  const { period, events, data } = found;
  const others = [...data.periods].sort((a, b) => b.start_year - a.start_year);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <div className="pt-8"><Breadcrumbs items={[{ name: L.crumbTimeline, href: lp(lang, '/') }, { name: L.crumbEvents, href: lp(lang, '/events') }, { name: period.name }]} /></div>
        <section className="pb-6 pt-5">
          <p className="flex items-center gap-2 text-sm tabular-nums text-ink-mute">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: dc(period.color ?? '#46494e') }} />
            {span(period, lang)} · {L.pages.periodCount(events.length)}
          </p>
          <h1 className="mt-2 font-serif text-[36px] font-medium leading-[1.05] tracking-tight sm:text-5xl">{period.name}</h1>
          {period.description && <p className="mt-3 max-w-[65ch] text-[17px] leading-relaxed text-ink-soft">{period.description}</p>}
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <a href={lp(lang, `/?period=${period.slug}`)} className="font-medium text-oxblood hover:underline">{L.pages.periodOnTimeline}</a>
            <a href={`/periods/${period.slug}/print`} className="font-medium text-ink-soft hover:text-ink hover:underline">{L.pages.printable}</a>
          </p>
        </section>

        <h2 className="mb-3 font-serif text-2xl font-medium">{L.pages.periodEvents}</h2>
        {events.length ? <EventLinkList events={events} categories={data.categories} /> : <p className="text-sm text-ink-mute">{L.pages.periodNone}</p>}

        <nav aria-label={L.pages.otherPeriods} className="mt-12 border-t border-line pt-6">
          <h2 className="text-sm font-semibold text-ink-soft">{L.pages.otherPeriods}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {others.filter((p) => p.id !== period.id && periodPath(p)).map((p) => (
              <li key={p.id} className="flex items-center gap-2 text-sm">
                <span className="h-2 w-2 rounded-full" style={{ background: dc(p.color ?? '#46494e') }} />
                <a href={periodPath(p)!} className="font-medium text-ink hover:underline">{p.name}</a>
                <span className="tabular-nums text-ink-mute">{span(p, lang)}</span>
              </li>
            ))}
          </ul>
        </nav>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(collectionLd({
        name: period.name, description: period.description, path: periodPath(period)!, events, lang,
        crumbs: [{ name: L.siteName, path: lp(lang, '/') }, { name: L.crumbEvents, path: lp(lang, '/events') }, { name: period.name, path: periodPath(period)! }],
        about: { '@type': 'Thing', name: `${period.name} (${span(period, lang)})` },
      })) }} />
    </>
  );
}
