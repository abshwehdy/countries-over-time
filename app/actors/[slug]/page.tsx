import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import EventLinkList from '@/components/public/EventLinkList';
import { SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getPublicPerson } from '@/lib/data';
import { eventYear } from '@/lib/dates';
import { alternativeSpellings, personPath } from '@/lib/slug';
import { collectionLd, langAlternates, ldJson, ogImages } from '@/lib/seo';
import { getLang } from '@/lib/lang-server';
import { lp, t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const lang = await getLang();
  const found = await getPublicPerson((await params).slug, lang);
  if (!found) return { title: 'Not found', robots: { index: false } };
  const { person, events } = found;
  const years = `${eventYear(events[0])}${events.length > 1 ? `–${eventYear(events[events.length - 1])}` : ''}`;
  const title = lang === 'ar'
    ? `${person.name} في تاريخ ${SITE.country.ar}: ${t(lang).pages.periodCount(events.length)} (${years})`
    : `${person.name} in ${SITE.country.enAdjective} history: ${events.length} event${events.length === 1 ? '' : 's'} (${years})`;
  const description = person.description || (lang === 'ar'
    ? `أحداث من تاريخ ${SITE.country.ar} الحديث ارتبطت بـ${person.name}، مع التواريخ والمصادر.`
    : `Events in ${SITE.country.enPossessive} modern history involving ${person.name}, with dates and sources.`);
  return { title, description, alternates: langAlternates(`/actors/${person.slug}`, lang), openGraph: { title, description, url: personPath(person)!, images: ogImages() }, twitter: { card: 'summary_large_image', images: ['/og.png'] } };
}

export default async function PersonPage({ params }: Params) {
  const lang = await getLang();
  const L = t(lang);
  const found = await getPublicPerson((await params).slug, lang);
  if (!found) notFound();
  if (found.redirectTo) permanentRedirect(found.redirectTo);
  const { person, events, data } = found;
  const spellings = lang === 'ar' ? [] : alternativeSpellings(person.name);
  // others who appear in the same events
  const related = new Map<string, { name: string; slug: string; n: number }>();
  events.forEach((e) => e.actors.forEach((a) => {
    if (a.slug && a.slug !== person.slug) related.set(a.slug, { name: a.name, slug: a.slug, n: (related.get(a.slug)?.n ?? 0) + 1 });
  }));
  const relatedList = [...related.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 12);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <div className="pt-8"><Breadcrumbs items={[{ name: L.crumbTimeline, href: lp(lang, '/') }, { name: L.crumbEvents, href: lp(lang, '/events') }, { name: person.name }]} /></div>
        <section className="pb-6 pt-5">
          <p className="text-sm text-ink-mute">{L.pages.personKind} · {L.pages.periodCount(events.length)}</p>
          <h1 className="mt-2 font-serif text-[36px] font-medium leading-[1.05] tracking-tight sm:text-5xl">{person.name}</h1>
          {person.description && <p dir="auto" className="mt-3 max-w-[65ch] text-[17px] leading-relaxed text-ink-soft">{person.description}</p>}
          {spellings.length > 0 && <p className="mt-3 text-sm text-ink-mute">{L.pages.alsoSpelled} {spellings.join(', ')}</p>}
        </section>

        <h2 className="mb-3 font-serif text-2xl font-medium">{L.pages.personEvents(person.name)}</h2>
        <EventLinkList events={events} categories={data.categories} />

        {relatedList.length > 0 && (
          <nav aria-label={L.pages.related} className="mt-12 border-t border-line pt-6">
            <h2 className="text-sm font-semibold text-ink-soft">{L.pages.alongside}</h2>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {relatedList.map((r) => (
                <li key={r.slug}><a href={lp(lang, `/actors/${r.slug}`)} className="block rounded-md bg-sand-200 px-2.5 py-1 text-sm text-ink hover:bg-sand-300">{r.name}</a></li>
              ))}
            </ul>
          </nav>
        )}
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(collectionLd({
        name: lang === 'ar' ? `${person.name} في تاريخ ${SITE.country.ar}` : `${person.name} in ${SITE.country.enAdjective} history`, description: person.description, path: personPath(person)!, events, lang,
        crumbs: [{ name: L.siteName, path: lp(lang, '/') }, { name: L.crumbEvents, path: lp(lang, '/events') }, { name: person.name, path: personPath(person)! }],
        about: { '@type': 'Thing', name: person.name, alternateName: spellings.length ? spellings : undefined },
      })) }} />
    </>
  );
}
