import Archive from '@/components/public/Archive';
import OnThisDay from '@/components/public/OnThisDay';
import { DemoNotice, SITE_DESCRIPTION, SITE_NAME, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getArchiveData } from '@/lib/data';
import { ldJson, websiteLd } from '@/lib/seo';
import type { Metadata } from 'next';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export const dynamic = 'force-dynamic'; // always fresh from the database

export default async function Home() {
  const data = await getArchiveData();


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
        <OnThisDay events={data.events} categories={data.categories} />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(websiteLd()) }} />
    </>
  );
}
