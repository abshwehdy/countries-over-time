import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import SuggestForm from '@/components/public/SuggestForm';
import { CONTACT_EMAIL, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getPublicEvent } from '@/lib/data';
import { eventPath } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Suggest an event or correction',
  description: `Help improve ${SITE.name.en}: suggest a new event, a correction to an entry, or a source the archive should include.`,
  alternates: { canonical: '/suggest' },
};

export default async function SuggestPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event: key } = await searchParams;
  const found = key ? await getPublicEvent(key) : null;
  const event = found && found.event.verification_status !== 'placeholder'
    ? { id: found.event.id, title: found.event.title, url: eventPath(found.event) }
    : null;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 pb-12 sm:px-6">
        <div className="pt-8"><Breadcrumbs items={[{ name: 'Timeline', href: '/' }, { name: 'Suggest an event or correction' }]} /></div>
        <h1 className="mt-5 font-serif text-[34px] font-medium leading-[1.08] tracking-tight sm:text-[44px]">Suggest an event or correction</h1>
        <p className="mb-6 mt-4 text-[17px] leading-relaxed text-ink-soft">
          History is an ongoing conversation. If you have spotted an error, know of an event the archive is missing, or have a source that
          should be included, tell us here. Every suggestion is checked against the sources before anything changes.
        </p>
        <SuggestForm event={event} />
        <p className="mt-6 text-sm text-ink-mute">
          Prefer email? Write to <a href={`mailto:${CONTACT_EMAIL}`} className="text-oxblood underline underline-offset-2">{CONTACT_EMAIL}</a>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
