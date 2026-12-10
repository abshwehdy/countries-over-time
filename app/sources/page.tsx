import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import SourcesBrowser from '@/components/public/SourcesBrowser';
import { SITE_NAME, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getArchiveData } from '@/lib/data';
import { abs, ldJson } from '@/lib/seo';
import { buildSourcesLibrary } from '@/lib/sources';
import { RESOURCE_TYPES } from '@/lib/types';

export const dynamic = 'force-dynamic';

const TYPE_PLURAL: Record<string, string> = {
  academic: 'academic', news: 'news', official: 'official documents', un: 'UN documents',
  book: 'books', archive: 'archive records', multimedia: 'multimedia', other: 'other',
};

export const metadata: Metadata = {
  title: 'Sources library',
  description: `Every source cited in ${SITE.name.en}: academic research, UN and official documents, news reports, books and archives on ${SITE.country.enPossessive} modern history, with the entries that cite them.`,
  alternates: { canonical: '/sources' },
};

export default async function SourcesPage() {
  const data = await getArchiveData();
  const sources = buildSourcesLibrary(data);
  const publishers = new Set(sources.map((s) => s.publisher).filter(Boolean)).size;
  const byType = RESOURCE_TYPES.map((t) => ({ ...t, n: sources.filter((s) => s.type === t.value).length })).filter((t) => t.n);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${SITE_NAME}: sources library`,
    url: abs('/sources'),
    description: metadata.description,
    isPartOf: { '@id': abs('/#website') },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: sources.length,
      itemListElement: sources.slice(0, 100).map((s, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: { '@type': 'CreativeWork', name: s.title, url: s.url, ...(s.publisher && { publisher: { '@type': 'Organization', name: s.publisher } }), ...(s.date && { datePublished: s.date }) },
      })),
    },
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 pb-8 sm:px-6">
        <div className="pt-8"><Breadcrumbs items={[{ name: 'Timeline', href: '/' }, { name: 'Sources library' }]} /></div>
        <h1 className="mt-5 font-serif text-[36px] font-medium leading-[1.05] tracking-tight sm:text-5xl">Sources library</h1>
        <p className="mt-4 max-w-[65ch] text-[17px] leading-relaxed text-ink-soft">
          Every source cited across the archive, in one place: research, official and UN documents, news reports, books and archives. Each
          shows the entries that rely on it.
        </p>
        <p className="mt-4 text-sm text-ink-mute">
          {sources.length.toLocaleString('en-GB')} sources · {publishers.toLocaleString('en-GB')} publishers
          {byType.length > 0 && <> · {byType.map((t) => `${t.n} ${TYPE_PLURAL[t.value]}`).join(', ')}</>}
        </p>

        <div className="mt-8">
          {sources.length ? <SourcesBrowser sources={sources} /> : <p className="text-sm text-ink-mute">No sources have been added yet.</p>}
        </div>

        <p className="mt-10 text-sm text-ink-soft">
          Know a source we should include? <Link href="/suggest" className="font-medium text-oxblood underline underline-offset-2">Suggest a source</Link>.
          {' '}Sources belong to their publishers and keep their own terms.
        </p>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
    </>
  );
}
