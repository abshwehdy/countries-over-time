import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import DataRequestForm from '@/components/public/DataRequestForm';
import { CONTACT_EMAIL, LICENCE, SITE_NAME, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getArchiveData } from '@/lib/data';
import { DATA_COLUMNS, exportFileName, exportableEvents } from '@/lib/export';
import { abs, ldJson } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Download the data',
  description:
    `Download the ${SITE.name.en} archive of events in ${SITE.country.enPossessive} modern history as a CSV file, with dates, people, descriptions and sources. Free to reuse under CC BY 4.0.`,
  alternates: { canonical: '/data' },
};

export default async function DataPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  const data = await getArchiveData();
  const events = exportableEvents(data);
  const years = events.length ? `${events[0].event_date.slice(0, 4)}–${events[events.length - 1].event_date.slice(0, 4)}` : '';
  const latest = events.reduce((m, e) => (e.updated_at > m ? e.updated_at : m), '');
  const sourceCount = events.reduce((n, e) => n + e.resources.length, 0);

  const dataset = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: `${SITE_NAME}: events in ${SITE.country.enPossessive} modern history`,
    description: metadata.description,
    url: abs('/data'),
    license: LICENCE.url,
    isAccessibleForFree: true,
    creator: { '@type': 'Organization', name: SITE_NAME, url: abs('/') },
    ...(latest && { dateModified: latest.slice(0, 10) }),
    ...(years && { temporalCoverage: years.replace('–', '/') }),
    spatialCoverage: { '@type': 'Place', name: SITE.country.en },
    variableMeasured: DATA_COLUMNS.map((c) => c.key),
  };

  return (
    <>
      <SiteHeader active="data" />
      <main className="mx-auto max-w-3xl px-4 pb-8 sm:px-6">
        <div className="pt-8"><Breadcrumbs items={[{ name: 'Timeline', href: '/' }, { name: 'Download the data' }]} /></div>
        <h1 className="mt-5 font-serif text-[36px] font-medium leading-[1.05] tracking-tight sm:text-5xl">Download the data</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-ink">
          The archive is available as a single CSV file for research, teaching and journalism. It opens in Excel, Google Sheets, R, Python or
          any spreadsheet tool.
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-4">
          {[
            ['Entries', events.length.toLocaleString('en-GB')],
            ['Years covered', years || '—'],
            ['References', sourceCount.toLocaleString('en-GB')],
            ['Last updated', latest ? new Date(latest).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'],
          ].map(([k, v]) => (
            <div key={k} className="bg-paper px-4 py-3">
              <dt className="text-xs text-ink-mute">{k}</dt>
              <dd className="mt-0.5 font-serif text-xl font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <h2 id="request" className="mt-10 scroll-mt-24 font-serif text-[26px] font-medium leading-tight">Request the file</h2>
        <p className="mb-5 mt-2 text-[15.5px] leading-relaxed text-ink-soft">
          Tell us a little about yourself and how you&rsquo;ll use the data. This helps us understand who relies on the archive and what to
          improve. The download starts straight after.
        </p>
        {expired && (
          <p className="mb-4 rounded-md border border-olive/30 bg-olive-soft px-4 py-3 text-sm text-ink" role="alert">
            That download link has expired or is not valid. Please fill in the form again to get a new one.
          </p>
        )}
        <DataRequestForm count={events.length} fileName={exportFileName()} />

        <h2 className="mt-12 font-serif text-[26px] font-medium leading-tight">What&rsquo;s in the file</h2>
        <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">
          One row per published entry, oldest first. Placeholder entries are left out. Text is UTF-8; lists within a cell are
          separated by &ldquo; | &rdquo;.
        </p>
        <div className="mt-4 overflow-x-auto rounded-[10px] border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-tint text-xs text-ink-mute">
              <tr><th className="px-3 py-2 font-medium">Column</th><th className="px-3 py-2 font-medium">Description</th></tr>
            </thead>
            <tbody>
              {DATA_COLUMNS.map((c) => (
                <tr key={c.key} className="border-t border-line align-top">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[12.5px] text-ink">{c.key}</td>
                  <td className="px-3 py-2 text-ink-soft">{c.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mt-12 font-serif text-[26px] font-medium leading-tight">Reusing the data</h2>
        <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">
          The data is licensed under{' '}
          <a href={LICENCE.url} rel="license noopener" target="_blank" className="text-oxblood underline underline-offset-2">{LICENCE.title}</a>.
          You may reuse and adapt it, including commercially, as long as you credit {SITE_NAME} and link to the licence. The linked sources
          belong to their publishers and keep their own terms. See{' '}
          <Link href="/about#licence" className="text-oxblood underline underline-offset-2">Licence and reuse</Link> for the full statement.
        </p>
        <p className="mt-3 text-[15.5px] leading-relaxed text-ink-soft">
          Spotted an error, or need the data in another format? Write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-oxblood underline underline-offset-2">{CONTACT_EMAIL}</a>.
        </p>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(dataset) }} />
    </>
  );
}
