import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import EventDetail, { citationFor } from '@/components/public/EventDetail';
import PrintButton from '@/components/public/PrintButton';
import PrintMasthead from '@/components/public/PrintMasthead';
import { SiteHeader } from '@/components/public/SiteChrome';
import { getPublicPeriod } from '@/lib/data';
import { formatShortDate } from '@/lib/dates';
import { LICENCE, SITE_NAME } from '@/lib/site';
import { periodPath } from '@/lib/slug';

export const dynamic = 'force-dynamic';
type Params = { params: Promise<{ slug: string }> };

const span = (p: { start_year: number; end_year: number | null }) => `${p.start_year}–${p.end_year ?? 'present'}`;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const found = await getPublicPeriod((await params).slug);
  if (!found) return { title: 'Period not found', robots: { index: false } };
  // A print version of the period page: not indexed, points search engines to the original.
  return { title: `${found.period.name}: printable edition`, robots: { index: false, follow: true }, alternates: { canonical: periodPath(found.period)! } };
}

/** Every entry of one period in full, laid out for printing or saving as a PDF. */
export default async function PeriodPrint({ params }: Params) {
  const found = await getPublicPeriod((await params).slug);
  if (!found) notFound();
  if (found.redirectTo) permanentRedirect(`${found.redirectTo}/print`);
  const { period, data } = found;
  const events = found.events.filter((e) => e.verification_status !== 'placeholder');
  const printed = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const sources = events.reduce((n, e) => n + e.resources.length, 0);

  return (
    <>
    <SiteHeader />
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-tint px-4 py-3 print:hidden">
        <p className="text-sm text-ink-soft">
          Printable edition of <Link href={periodPath(period)!} className="font-medium text-ink underline underline-offset-2">{period.name}</Link>:{' '}
          {events.length} entries. Use &ldquo;Save as PDF&rdquo; in the print dialog for a PDF.
        </p>
        <PrintButton label="Print or save as PDF" className="btn-primary !py-1.5" />
      </div>

      <PrintMasthead path={periodPath(period)!} />

      <header className="print-keep">
        <p className="text-sm tabular-nums text-ink-mute">{span(period)} · {events.length} entries · {sources} references</p>
        <h1 className="mt-2 font-serif text-[40px] font-medium leading-[1.05] tracking-tight print:text-[28pt]">{period.name}</h1>
        {period.description && <p className="mt-3 text-[17px] leading-relaxed text-ink-soft print:text-[11pt]">{period.description}</p>}
        <p className="mt-4 text-xs text-ink-mute">
          From {SITE_NAME}, a referenced archive of {SITE.country.enPossessive} modern history. Printed {printed}. Text licensed under {LICENCE.name}.
        </p>
      </header>

      {events.length > 0 && (
        <nav aria-label="Contents" className="print-keep mt-8 border-y border-line py-4">
          <h2 className="eyebrow">Contents</h2>
          <ol className="mt-2 space-y-1 text-sm">
            {events.map((e) => (
              <li key={e.id} className="flex gap-3">
                <span className="w-24 shrink-0 tabular-nums text-ink-mute">{formatShortDate(e)}</span>
                <a href={`#e-${e.id}`} className="text-ink hover:underline">{e.title}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mt-10">
        {events.map((e) => (
          <div key={e.id} id={`e-${e.id}`} className="print-entry pb-10 print:pb-0">
            <EventDetail event={e} periods={data.periods} categories={data.categories} headingLevel="h2" />
            <p className="mt-4 text-[12px] leading-relaxed text-ink-mute print:text-[8.5pt]">Cite as: {citationFor(e)}</p>
          </div>
        ))}
        {events.length === 0 && <p className="text-sm text-ink-mute">No published entries in this period yet.</p>}
      </div>
    </main>
    </>
  );
}
