import Archive from '@/components/public/Archive';
import { DemoNotice, SITE_DESCRIPTION, SITE_NAME, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getArchiveData } from '@/lib/data';

export const dynamic = 'force-dynamic'; // always fresh from the database

export default async function Home() {
  const data = await getArchiveData();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    hasPart: data.events.slice(0, 100).map((e) => ({ '@type': 'Event', name: e.title, startDate: e.event_date, location: e.location ?? undefined, description: e.short_description ?? undefined })),
  };

  return (
    <>
      <SiteHeader active="timeline" />
      <DemoNotice show={data.events.some((e) => e.is_demo)} />
      <main id="timeline" className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <section className="pb-7 pt-8 sm:pt-11">
          <h1 className="font-serif text-[36px] font-medium leading-[1.05] tracking-tight text-ink sm:text-5xl">{SITE_NAME}</h1>
          <p className="mt-2.5 max-w-[58ch] text-[16.5px] leading-relaxed text-ink-soft">{SITE_DESCRIPTION}</p>
        </section>
        <Archive data={data} />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
