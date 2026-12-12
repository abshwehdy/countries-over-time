import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT_EMAIL, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getLocalizedData } from '@/lib/data';
import { getLang, getRequestPath } from '@/lib/lang-server';
import { eventPath } from '@/lib/slug';
import { formatEventDate } from '@/lib/dates';
import { lp, t } from '@/lib/i18n';

// Next.js sends this page with a 404 status and a noindex tag.
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: t(lang).errors.notFoundTitle, robots: { index: false, follow: true } };
}

const STOP = new Set(['the', 'of', 'and', 'in', 'on', 'to', 'a', 'events', 'event', 'periods', 'people', 'actors', 'ar', 'md', 'www']);
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));

/** Up to three published entries whose address shares the most words with the one asked for. */
async function suggestions(path: string, lang: 'en' | 'ar') {
  const wanted = new Set(words(decodeURIComponent(path)));
  if (!wanted.size) return [];
  const { events } = await getLocalizedData(lang);
  return events
    .filter((e) => e.verification_status !== 'placeholder')
    .map((e) => ({ e, score: words(`${e.slug ?? ''} ${e.event_date.slice(0, 4)}`).filter((w) => wanted.has(w)).length }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.e);
}

export default async function NotFound() {
  const lang = await getLang();
  const L = t(lang);
  const E = L.errors;
  const path = (await getRequestPath()) ?? '';
  const similar = await suggestions(path, lang).catch(() => []);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[760px] px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        <p className="eyebrow">{E.notFoundEyebrow}</p>
        <h1 className="mt-2 font-serif text-[36px] font-medium leading-tight sm:text-5xl">{E.notFoundTitle}</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-ink-soft">{E.notFoundText}</p>

        {similar.length > 0 && (
          <section className="mt-8">
            <h2 className="text-[15px] font-semibold">{E.didYouMean}</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {similar.map((e) => (
                <li key={e.id}>
                  <Link href={eventPath(e)} className="flex flex-wrap items-baseline gap-x-3 py-3 hover:bg-tint">
                    <span className="text-sm tabular-nums text-ink-mute">{formatEventDate(e)}</span>
                    <span className="font-medium text-ink" {...(lang === 'ar' && e.translated === false ? { lang: 'en', dir: 'ltr' } : {})}>{e.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <form action={lp(lang, '/events')} method="get" role="search" className="mt-8">
          <label htmlFor="nf-q" className="text-[15px] font-semibold">{E.search}</label>
          <div className="mt-2 flex gap-2">
            <input id="nf-q" name="q" type="search" placeholder={E.searchPlaceholder} className="input min-w-0 flex-1" />
            <button className="btn-primary">{E.searchButton}</button>
          </div>
        </form>

        <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          <Link href={lp(lang, '/')} className="font-medium text-oxblood underline underline-offset-2">{E.goTimeline}</Link>
          <Link href={lp(lang, '/events')} className="font-medium text-oxblood underline underline-offset-2">{E.goEvents}</Link>
        </p>
        <p className="mt-10 text-sm text-ink-mute">
          {E.report}{' '}
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Broken link: ${path || '/'}`)}`} className="text-oxblood underline underline-offset-2">{E.reportLink}</a>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
