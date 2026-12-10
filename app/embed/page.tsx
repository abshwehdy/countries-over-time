import { SITE as CONFIG } from '@/site.config';
import type { Metadata } from 'next';
import EmbedTimeline from '@/components/public/EmbedTimeline';
import LogoMark from '@/components/LogoMark';
import { getArchiveData } from '@/lib/data';
import { parseEmbedOptions, selectEmbed } from '@/lib/embed';
import { SITE_NAME } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Embedded timeline', robots: { index: false, follow: true } };

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');
const UTM = 'utm_source=embed&utm_medium=referral';

/**
 * The timeline for other websites to show in an <iframe>. No site header, cookie banner or
 * analytics. Options come from the address: period, category, from, to, theme, title
 * (see /embed-timeline for the builder).
 */
export default async function EmbedPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const opts = parseEmbedOptions(await searchParams);
  const data = await getArchiveData();
  const { events, heading, span, period } = selectEmbed(data, opts);
  const full = `${SITE}${period?.slug ? `/periods/${period.slug}` : '/'}?${UTM}`;

  return (
    <div className="flex min-h-screen flex-col bg-paper px-3 py-3 sm:px-4">
      <header className="mb-2 flex items-center justify-between gap-3">
        <a href={`${SITE}/?${UTM}`} target="_blank" rel="noopener" className="flex min-w-0 items-center gap-1.5 font-serif text-[17px] font-medium text-ink">
          <LogoMark size={24} className="shrink-0" />
          <span className="truncate">{SITE_NAME}</span>
        </a>
        <span className="truncate text-right text-[13px] text-ink-mute">{heading}{span && <span className="tabular-nums"> · {span}</span>}</span>
      </header>
      {events.length ? (
        <EmbedTimeline events={events} periods={data.periods} categories={data.categories} periodId={period?.id} />
      ) : (
        <p className="py-16 text-center text-sm text-ink-mute">No events match this selection.</p>
      )}
      <footer className="mt-2 flex items-center justify-between gap-3 text-[12px] text-ink-mute">
        <span>{events.length} events · Text CC BY 4.0</span>
        <a href={full} target="_blank" rel="noopener" className="font-medium text-oxblood hover:underline">Explore on {CONFIG.domain} ↗</a>
      </footer>
    </div>
  );
}
