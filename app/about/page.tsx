import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import CookieSettingsLink from '@/components/public/CookieSettingsLink';
import { CONTACT_EMAIL, LICENCE, SITE_NAME, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { abs, langAlternates, ldJson } from '@/lib/seo';
import AboutAr from '@/components/public/AboutAr';
import { getLang } from '@/lib/lang-server';
import { lp, t } from '@/lib/i18n';
import { SITE } from '@/site.config';

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return lang === 'ar'
    ? { title: 'من نحن', description: '«ليبيا عبر الزمن» أرشيف تاريخي رقمي مستقل يوثّق تاريخ ليبيا الحديث: مبادئنا التحريرية ومنهجيتنا وترخيصنا وكيفية التواصل معنا.', alternates: langAlternates('/about', lang) }
    : {
        title: 'About us',
        description: "Libya Over Time is an independent digital historical archive documenting Libya's modern history: our editorial principles, methodology, licence and how to contact us.",
        alternates: langAlternates('/about', lang),
      };
}

const H2 = ({ id, children }: { id?: string; children: React.ReactNode }) => (
  <h2 id={id} className="mt-12 scroll-mt-24 font-serif text-[26px] font-medium leading-tight">{children}</h2>
);
const P = ({ children }: { children: React.ReactNode }) => <p className="mt-3 text-[16.5px] leading-relaxed text-ink-soft">{children}</p>;

export default async function AboutPage() {
  const lang = await getLang();
  const L = t(lang);
  const attribution = `"[Entry title]" by ${SITE_NAME}, ${abs('/events/…')}, licensed under ${LICENCE.name}.`;
  return (
    <>
      <SiteHeader active="about" />
      <main className="mx-auto max-w-3xl px-4 pb-8 sm:px-6">
        <div className="pt-8"><Breadcrumbs items={[{ name: L.crumbTimeline, href: lp(lang, '/') }, { name: L.footer.aboutUs }]} /></div>
        {lang === 'ar' ? <AboutAr /> : (<>
        <h1 className="mt-5 font-serif text-[36px] font-medium leading-[1.05] tracking-tight sm:text-5xl">About us</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-ink">
          Libya Over Time is an independent digital historical archive dedicated to documenting and exploring Libya&rsquo;s modern history.
          It brings together significant events, key historical figures, and documentary resources in one accessible platform, encouraging
          learning, research, and a deeper understanding of Libya&rsquo;s past.
        </p>

        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-5 gap-y-1 border-y border-line py-3 text-sm">
          <a href="#principles" className="text-ink-soft hover:text-ink">Editorial principles</a>
          <a href="#methodology" className="text-ink-soft hover:text-ink">Methodology</a>
          <a href="#cite" className="text-ink-soft hover:text-ink">How to cite</a>
          <a href="#licence" className="text-ink-soft hover:text-ink">Licence and reuse</a>
          <a href="#privacy" className="text-ink-soft hover:text-ink">Privacy and cookies</a>
          <a href="#contact" className="text-ink-soft hover:text-ink">Corrections and contact</a>
          <a href="#open-source" className="text-ink-soft hover:text-ink">Open source</a>
        </nav>

        <H2 id="principles">Editorial principles</H2>
        <P>The archive aims to be a credible historical reference, not a platform for political opinion.</P>
        <ul className="mt-4 space-y-3 text-[16px] leading-relaxed text-ink-soft">
          <li><strong className="font-medium text-ink">Neutrality.</strong> Events are described in neutral terms, without taking sides in political or historical disputes.</li>
          <li><strong className="font-medium text-ink">Facts and interpretations kept apart.</strong> Where facts or their meaning are contested, this is stated in a separate &ldquo;Disputed points&rdquo; section of the entry, with sources for the different perspectives.</li>
          <li><strong className="font-medium text-ink">Sources for significant claims.</strong> Each entry lists the references it relies on, with links where available.</li>
          <li><strong className="font-medium text-ink">Honest dates.</strong> When a date is uncertain or disputed, it is marked as approximate or shown as a month or year, never presented as exact.</li>
          <li><strong className="font-medium text-ink">Nothing invented.</strong> Events, dates, people and references are not fabricated. Unverified information is not presented as established fact.</li>
        </ul>
        <P>Every entry carries one of three labels:</P>
        <dl className="mt-3 grid gap-2 text-[15px] sm:grid-cols-[11rem_minmax(0,1fr)]">
          <dt><span className="inline-flex rounded-full bg-pine-soft px-2.5 py-0.5 text-[13px] font-medium text-pine">Referenced</span></dt>
          <dd className="text-ink-soft">Checked against the references listed in the entry.</dd>
          <dt><span className="inline-flex rounded-full bg-olive-soft px-2.5 py-0.5 text-[13px] font-medium text-olive">Under editorial review</span></dt>
          <dd className="text-ink-soft">Published, but still being checked or awaiting fuller sources.</dd>
          <dt><span className="inline-flex rounded-full bg-oxblood-soft px-2.5 py-0.5 text-[13px] font-medium text-oxblood">Placeholder</span></dt>
          <dd className="text-ink-soft">Sample content showing how the archive works. Not a historical event.</dd>
        </dl>

        <H2 id="methodology">Methodology</H2>
        <P>
          Events are organised chronologically and documented using historical records, academic publications, official documents, and
          credible media sources. The platform aims to maintain historical accuracy, distinguish documented facts from contested
          interpretations, and provide references wherever possible.
        </P>
        <P>
          Sources are grouped by type on each entry: academic research, news and historical archives, official government documents, United
          Nations documents, books, and photographs or video. Entries are reviewed and updated as new evidence comes to light, and each shows
          when it was last updated.{' '}All references are gathered in the{' '}
          <Link href="/sources" className="text-oxblood underline underline-offset-2">sources library</Link>.
        </P>
        <P>
          Entries are translated into Arabic and reviewed by our editorial team before they are published in{' '}
          <Link href="/ar" lang="ar" className="text-oxblood underline underline-offset-2">العربية</Link>. Until an entry is translated, the
          Arabic site shows its English text with a note. Source titles stay in their original language.
        </P>

        <H2 id="cite">How to cite</H2>
        <P>Every event page ends with a ready-made citation you can copy. The general form is:</P>
        <p className="mt-3 rounded-lg border border-line bg-tint p-4 text-[15px] text-ink">
          &ldquo;Entry title.&rdquo; {SITE_NAME}. Last modified [date]. Accessed [date]. {abs('/events/…')}.
        </p>

        <H2 id="licence">Licence and reuse</H2>
        <P>
          Unless stated otherwise, the text written for {SITE_NAME} (event descriptions, summaries and notes on disputed points) is licensed
          under the{' '}
          <a href={LICENCE.url} rel="license noopener" target="_blank" className="text-oxblood underline underline-offset-2">{LICENCE.title} licence ({LICENCE.name})</a>.
        </P>
        <P>This means you may copy, share, translate and adapt it, for any purpose, including commercially, as long as you:</P>
        <ul className="mt-3 list-disc space-y-1.5 ps-6 text-[16px] text-ink-soft">
          <li>credit {SITE_NAME} and link to the entry you used;</li>
          <li>link to the licence;</li>
          <li>say if you changed anything;</li>
          <li>don&rsquo;t suggest that {SITE_NAME} endorses you or your use.</li>
        </ul>
        <P>
          This also applies to the dataset you can{' '}
          <Link href="/data" className="text-oxblood underline underline-offset-2">download as a CSV file</Link>.
        </P>
        <P>A suitable credit looks like this:</P>
        <p className="mt-3 rounded-lg border border-line bg-tint p-4 text-[15px] text-ink">{attribution}</p>
        <P>
          <strong className="font-medium text-ink">Not covered by this licence:</strong> quotations, images, documents and other material from
          third parties, including everything on the websites we link to. These belong to their authors and publishers and keep their own
          terms. The {SITE_NAME} name may not be used to imply endorsement.
        </P>
        <P>
          The archive is provided for learning and research. We work hard to be accurate, but we can&rsquo;t guarantee that every entry is
          complete or free of error, so please check the cited sources for anything important. If you&rsquo;re unsure whether your use is
          covered, write to us.
        </P>

        <H2 id="privacy">Privacy and cookies</H2>
        <P>
          {SITE_NAME} has no adverts, no user accounts for visitors, and does not sell or share personal data.
        </P>
        <ul className="mt-3 list-disc space-y-1.5 ps-6 text-[16px] text-ink-soft">
          <li>
            <strong className="font-medium text-ink">Visitor statistics, only with your consent.</strong> If you click &ldquo;Accept&rdquo;
            on the cookie banner, we use Google Analytics (through Google Tag Manager) to count visits and see which pages are read. Google
            sets cookies to do this. If you decline, no analytics scripts or cookies are loaded.
          </li>
          <li>
            <strong className="font-medium text-ink">Your choice is remembered</strong> in your browser, and you can change it at any time:{' '}
            <CookieSettingsLink className="text-oxblood underline underline-offset-2" />.
          </li>
          <li>
            <strong className="font-medium text-ink">Hosting.</strong> The site is served by Cloudflare and its content is stored with
            Supabase. Like any web host, they process technical data such as IP addresses to deliver and protect the site.
          </li>
          <li>
            <strong className="font-medium text-ink">Light or dark mode.</strong> If you switch themes, your choice is saved in your own
            browser (local storage) so the site remembers it. It is not a cookie and is never sent to us.
          </li>
          <li>
            <strong className="font-medium text-ink">Data downloads.</strong> When you{' '}
            <Link href="/data" className="text-oxblood underline underline-offset-2">request the dataset</Link>, we store the name, email,
            role, organisation, country and purpose you give us, so we know who uses the archive and, if you ask, can tell you about major
            updates. We don&rsquo;t use it for anything else. Write to us to have your details deleted.
          </li>
          <li>
            <strong className="font-medium text-ink">Suggestions and emails.</strong> What you send through the suggestion form or by
            email is used only to review your suggestion and reply to you. Your email address is never published, and your name is mentioned
            only if you allow it. The form&rsquo;s messages are delivered to us through Resend, an email service.
          </li>
        </ul>

        <H2 id="contact">Corrections and contact</H2>
        <P>
          History is an ongoing conversation. If you identify an error, have additional historical evidence, or wish to suggest an event or
          resource, we welcome your contribution. Contact us to submit corrections, recommendations, or feedback.
        </P>
        <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link href="/suggest" className="btn-primary !px-5 !py-2.5">Suggest an event or correction</Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className="border-b border-oxblood/30 text-[17px] font-medium text-oxblood hover:border-oxblood">{CONTACT_EMAIL}</a>
        </p>
        <P>The people and organisations who research, translate, correct and support the archive are thanked on the <Link href="/contributors" className="text-oxblood underline underline-offset-2">contributors and supporters</Link> page.</P>

        <H2 id="open-source">Start a timeline for your country</H2>
        <P>
          The code behind {SITE_NAME} is open source. Anyone can use it, free of charge, to build a referenced, neutral and bilingual
          timeline of another country&rsquo;s history, with the same editorial dashboard, translation tools and open data. It is
          released under the GNU AGPL-3.0 licence; please give your site its own name and logo.
        </P>
        <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a href={`${SITE.sourceCodeUrl}#start-your-own-country-timeline`} target="_blank" rel="noopener" className="btn-ghost !px-5 !py-2.5 inline-flex items-center gap-2">
            <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
            Get the code on GitHub
          </a>
          <a href={SITE.sourceCodeUrl} target="_blank" rel="noopener" dir="ltr" className="text-[15px] text-ink-soft underline underline-offset-2 hover:text-ink">{SITE.sourceCodeUrl.replace(/^https:\/\//, '')}</a>
        </p>
        <p className="mt-10 text-sm"><Link href="/" className="text-ink-soft hover:text-ink">← Back to the timeline</Link></p>
        </>)}
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson({
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: lang === 'ar' ? 'من نحن' : 'About us', url: abs(lp(lang, '/about')), inLanguage: lang,
        isPartOf: { '@id': abs('/#website') },
        about: { '@id': abs('/#organization') },
      }) }} />
    </>
  );
}
