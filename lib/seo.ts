import { SITE } from '@/site.config';
import type { Category, Period, TimelineEvent } from './types';
import { CONTACT_EMAIL, LICENCE, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';
import { lp, t, type Lang } from '@/lib/i18n';
import { formatEventDate, periodFor } from './dates';
import { alternativeSpellings, eventPath, periodPath, personPath } from './slug';
import { safeUrl } from './url';

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
export const abs = (path: string) => `${siteUrl()}${path}`;

/** ISO date at the precision we actually know: 1551, 1963-04, 1951-12-24. */
export function isoDate(e: Pick<TimelineEvent, 'event_date' | 'date_precision'>) {
  if (e.date_precision === 'year' || e.date_precision === 'approximate') return e.event_date.slice(0, 4);
  if (e.date_precision === 'month') return e.event_date.slice(0, 7);
  return e.event_date;
}

const ORG = () => ({ '@type': 'Organization', '@id': abs('/#organization'), name: SITE_NAME, url: abs('/'), email: CONTACT_EMAIL, logo: abs('/logo.png') });

export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ORG(),
      { '@type': 'WebSite', '@id': abs('/#website'), name: SITE_NAME, url: abs('/'), description: SITE_DESCRIPTION, inLanguage: 'en', license: LICENCE.url, publisher: { '@id': abs('/#organization') } },
    ],
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

/** An event page: an Article about a historical Event, with its sources as citations. */
export function eventLd(e: TimelineEvent, periods: Period[], categories: Category[]) {
  const period = periodFor(e, periods);
  const cat = categories.find((c) => c.id === e.category_id);
  const url = abs(eventPath(e));
  const crumbs = [{ name: t(e.lang).siteName, path: lp(e.lang, '/') }, ...(period && periodPath(period) ? [{ name: period.name, path: periodPath(period)! }] : []), { name: e.title, path: eventPath(e) }];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: e.title.slice(0, 110),
        description: e.short_description ?? undefined,
        url,
        mainEntityOfPage: url,
        inLanguage: e.lang === 'ar' && e.translated ? 'ar' : 'en',
        dateModified: e.updated_at,
        datePublished: e.created_at,
        articleSection: cat?.name,
        keywords: e.tags.length ? e.tags.join(', ') : undefined,
        isPartOf: { '@id': abs('/#website') },
        license: LICENCE.url,
        publisher: ORG(),
        image: safeUrl(e.image_url) ?? abs('/og.png'),
        // A historical event is described with the Article's own fields rather than a
        // schema.org "Event": Google treats Event markup as an upcoming event listing
        // (tickets, performers, venue) and flags every past event as incomplete.
        about: { '@type': 'Thing', name: e.title, description: e.short_description ?? undefined },
        temporalCoverage: isoDate(e),
        contentLocation: e.location ? { '@type': 'Place', name: e.location } : undefined,
        mentions: e.actors.map((a) => ({
          '@type': 'Thing',
          name: a.name,
          url: personPath(a) ? abs(personPath(a)!) : undefined,
          alternateName: alternativeSpellings(a.name).length ? alternativeSpellings(a.name) : undefined,
        })),
        citation: e.resources
          .filter((r) => safeUrl(r.url))
          .map((r) => ({ '@type': 'CreativeWork', name: r.title, url: safeUrl(r.url), publisher: r.publisher ? { '@type': 'Organization', name: r.publisher } : undefined, datePublished: r.publication_date ?? undefined })),
      },
      breadcrumbLd(crumbs),
    ],
  };
}

/** A list page (all events, a period, a person). */
export function collectionLd(opts: { name: string; description?: string | null; path: string; events: TimelineEvent[]; crumbs: { name: string; path: string }[]; about?: object; lang?: Lang }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: opts.name,
        description: opts.description ?? undefined,
        url: abs(opts.path),
        inLanguage: opts.lang ?? 'en',
        isPartOf: { '@id': abs('/#website') },
        about: opts.about,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: opts.events.length,
          itemListElement: opts.events.slice(0, 200).map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(eventPath(e)), name: `${e.title} (${formatEventDate(e)})` })),
        },
      },
      breadcrumbLd(opts.crumbs),
    ],
  };
}

/** Render JSON-LD safely inside a <script> tag. */
export const ldJson = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

/** Preview image for social cards: the event's own image when it has one, else the site card. */
export function ogImages(imageUrl?: string | null, alt: string = SITE.name.en) {
  const own = safeUrl(imageUrl ?? null);
  return own ? [{ url: own, alt }] : [{ url: '/og.png', width: 1200, height: 630, alt }];
}

/**
 * Canonical address and language alternates (hreflang) for a page that exists in both
 * languages. `enPath` is the English address. When the Arabic page only repeats the
 * English text (an untranslated entry), it points search engines to the English page.
 */
export function langAlternates(enPath: string, lang: Lang, arabicHasOwnText = true) {
  const ar = lp('ar', enPath);
  const here = lang === 'ar' ? ar : enPath;
  const md = here.replace(/\/+$/, '') === '' || here === '/ar' ? `${here.replace(/\/+$/, '')}/index.md` : `${here}.md`;
  return {
    // The same page as Markdown, for AI tools (see lib/markdown.ts). Not for /about.
    ...(enPath === '/about' ? {} : { types: { 'text/markdown': md } }),
    canonical: lang === 'ar' && arabicHasOwnText ? ar : enPath,
    languages: arabicHasOwnText ? { en: enPath, ar, 'x-default': enPath } : { en: enPath, 'x-default': enPath },
  };
}
