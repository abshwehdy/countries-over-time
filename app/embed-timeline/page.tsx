import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import EmbedBuilder from '@/components/public/EmbedBuilder';
import { SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getArchiveData } from '@/lib/data';
import { slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Embed the timeline',
  description: `Add the interactive ${SITE.name.en} timeline to your own website, article or course page: choose a period or topic and copy the code. Free under CC BY 4.0.`,
  alternates: { canonical: '/embed-timeline' },
};

export default async function EmbedTimelinePage() {
  const data = await getArchiveData();
  const periods = [...data.periods].filter((p) => p.slug).sort((a, b) => b.start_year - a.start_year)
    .map((p) => ({ slug: p.slug!, name: p.name, span: `${p.start_year}–${p.end_year ?? 'present'}` }));
  const categories = data.categories.map((c) => ({ slug: slugify(c.name), name: c.name }));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 pb-8 sm:px-6">
        <div className="pt-8"><Breadcrumbs items={[{ name: 'Timeline', href: '/' }, { name: 'Embed the timeline' }]} /></div>
        <h1 className="mt-5 font-serif text-[36px] font-medium leading-[1.05] tracking-tight sm:text-5xl">Embed the timeline</h1>
        <p className="mb-8 mt-4 max-w-[65ch] text-[17px] leading-relaxed text-ink-soft">
          Show the interactive timeline on your own website, blog post or course page. Pick a period or topic, check the preview, then copy
          the code into your page. Readers can scroll and zoom, and each event opens its full, referenced entry here. It&rsquo;s free to use
          under CC BY 4.0, with the credit line included in the code.
        </p>
        <EmbedBuilder periods={periods} categories={categories} />
        <section className="mt-12 max-w-[65ch] text-[15px] leading-relaxed text-ink-soft">
          <h2 className="font-serif text-2xl font-medium text-ink">Tips</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li><strong className="font-medium text-ink">WordPress:</strong> add a &ldquo;Custom HTML&rdquo; block and paste the code.</li>
            <li><strong className="font-medium text-ink">Other sites:</strong> paste it wherever your editor accepts HTML or &ldquo;embed&rdquo; code.</li>
            <li>The timeline always shows the archive&rsquo;s current entries, so corrections and new events appear automatically.</li>
            <li>The embedded timeline sets no cookies and loads no analytics.</li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
