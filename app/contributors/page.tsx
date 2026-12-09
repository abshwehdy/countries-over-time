import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/public/Breadcrumbs';
import { CONTACT_EMAIL, SiteFooter, SiteHeader } from '@/components/public/SiteChrome';
import { getPublicContributors, type ShownContributor, type ShownContribution, type Group } from '@/lib/contributors';
import { getLang } from '@/lib/lang-server';
import { abs, langAlternates, ldJson } from '@/lib/seo';
import { lp, t, type Lang } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const C = t(lang).contributors;
  return { title: C.title, description: C.description, alternates: langAlternates('/contributors', lang) };
}

/** Text in a language other than the page's is marked, so it reads the right way round. */
const tl = (textLang: Lang, page: Lang) => (textLang === page ? {} : { lang: textLang, dir: textLang === 'ar' ? 'rtl' : 'ltr' });

function Photo({ c, size }: { c: ShownContributor; size: 'lg' | 'sm' }) {
  const box = size === 'lg' ? 'h-16 w-16' : 'h-11 w-11';
  if (c.photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.photo} alt="" width={size === 'lg' ? 64 : 44} height={size === 'lg' ? 64 : 44} loading="lazy" className={`${box} shrink-0 rounded-full border border-line object-cover`} />;
  return (
    <span aria-hidden="true" className={`${box} flex shrink-0 items-center justify-center rounded-full border border-sand-300 bg-tint text-ink-mute`}>
      <svg viewBox="0 0 24 24" width={size === 'lg' ? 24 : 18} height={size === 'lg' ? 24 : 18} fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="8.5" r="3.5" /><path d="M5 19.5c1.2-3.3 3.9-5 7-5s5.8 1.7 7 5" strokeLinecap="round" /></svg>
    </span>
  );
}

function Name({ c, lang, className }: { c: ShownContributor; lang: Lang; className: string }) {
  const C = t(lang).contributors;
  if (!c.main) return <span className={className} {...tl(c.nameLang, lang)}>{c.name}</span>;
  return (
    <a href={c.main} target="_blank" rel="noopener" className={`${className} border-b border-sand-300 hover:border-ink`}>
      <span {...tl(c.nameLang, lang)}>{c.name}</span>
      <span aria-hidden="true" className="ms-1 text-[0.8em] font-normal text-ink-mute">↗</span>
      <span className="sr-only"> {C.opens}</span>
    </a>
  );
}

function Links({ c }: { c: ShownContributor }) {
  if (c.links.length < 2 && !(c.links.length === 1 && c.links[0].platform !== 'Website')) return null;
  return (
    <p className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[13.5px]" dir="ltr">
      {c.links.map((l, i) => (
        <a key={i} href={l.url} target="_blank" rel="noopener" className="text-oxblood underline-offset-2 hover:underline">{l.platform}</a>
      ))}
    </p>
  );
}

function Work({ k, lang }: { k: ShownContribution; lang: Lang }) {
  const C = t(lang).contributors;
  return (
    <li>
      <span {...tl(k.textLang, lang)}>{k.text}</span>
      {k.href && k.linkText && (<> <Link href={k.href} className="text-oxblood underline underline-offset-2 hover:no-underline" {...tl(k.linkLang, lang)}>{k.linkText}</Link></>)}
      {k.href && k.external && (<> <a href={k.href} target="_blank" rel="noopener" className="text-oxblood underline underline-offset-2 hover:no-underline">↗</a></>)}
      {k.kind === 'offline' && <span className="ms-1.5 inline-block rounded-full bg-cream px-2 py-px align-[1px] text-[12px] font-medium text-ink-soft">{C.offline}</span>}
      {k.when && <span className="ms-1.5 text-[13px] text-ink-mute">· {k.when}</span>}
    </li>
  );
}

function Card({ c, lang }: { c: ShownContributor; lang: Lang }) {
  return (
    <article className="card flex gap-4 p-5 sm:p-6">
      <Photo c={c} size="lg" />
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-semibold leading-snug"><Name c={c} lang={lang} className="text-ink" /></h3>
        {c.role && <p className="mt-0.5 text-sm text-ink-soft" {...tl(c.roleLang, lang)}>{c.role}</p>}
        {c.contributions.length > 0 && <ul className="mt-2.5 list-disc space-y-1.5 ps-5 text-[14.5px] leading-normal text-ink-soft">{c.contributions.map((k, i) => <Work key={i} k={k} lang={lang} />)}</ul>}
        <Links c={c} />
      </div>
    </article>
  );
}

function Row({ c, lang }: { c: ShownContributor; lang: Lang }) {
  return (
    <li className="flex flex-wrap items-start gap-x-5 gap-y-2 border-b border-line py-4">
      <Photo c={c} size="sm" />
      <div className="min-w-0 basis-48">
        <Name c={c} lang={lang} className="text-[16px] font-semibold text-ink" />
        {c.role && <p className="mt-0.5 text-[13.5px] text-ink-mute" {...tl(c.roleLang, lang)}>{c.role}</p>}
        <Links c={c} />
      </div>
      <ul className="min-w-0 flex-[1_1_380px] list-disc space-y-1 ps-5 text-[15px] leading-normal text-ink-soft">{c.contributions.map((k, i) => <Work key={i} k={k} lang={lang} />)}</ul>
    </li>
  );
}

function Partner({ c, lang }: { c: ShownContributor; lang: Lang }) {
  const inner = (
    <>
      {c.photo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={c.photo} alt="" loading="lazy" className="h-14 w-full object-contain" />
        : <span className="font-serif text-[19px] font-medium text-ink" {...tl(c.nameLang, lang)}>{c.name}</span>}
      {c.photo && <span className="mt-3 block text-[14px] font-medium text-ink" {...tl(c.nameLang, lang)}>{c.name}</span>}
      {c.role && <span className="mt-0.5 block text-[13px] text-ink-mute" {...tl(c.roleLang, lang)}>{c.role}</span>}
    </>
  );
  return c.main
    ? <a href={c.main} target="_blank" rel="noopener" className="card block p-5 text-center hover:border-sand-300 hover:bg-tint">{inner}</a>
    : <div className="card p-5 text-center">{inner}</div>;
}

export default async function ContributorsPage() {
  const lang = await getLang();
  const L = t(lang);
  const C = L.contributors;
  const { groups, stats, total } = await getPublicContributors(lang);
  const order: Group[] = ['team', 'translator', 'community', 'supporter', 'partner'];
  const present = order.filter((g) => groups[g].length);
  const head = (g: Group) => (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={g} className="scroll-mt-24 font-serif text-[28px] font-medium leading-tight">{C.groups[g][0]}</h2>
      <p className="text-sm text-ink-mute">{C.groups[g][1]}</p>
    </div>
  );
  const mail = (subject: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;

  return (
    <>
      <SiteHeader active="about" />
      <main className="mx-auto max-w-[1180px] px-4 pb-8 sm:px-6">
        <div className="pt-8"><Breadcrumbs items={[{ name: L.crumbTimeline, href: lp(lang, '/') }, { name: L.footer.aboutUs, href: lp(lang, '/about') }, { name: C.title }]} /></div>

        <section className="flex flex-wrap items-end gap-x-12 gap-y-8 border-b border-line pb-10 pt-5">
          <div className="min-w-0 flex-[999_1_520px]">
            <p className="eyebrow">{C.eyebrow}</p>
            <h1 className="mt-2 font-serif text-[38px] font-medium leading-[1.08] tracking-tight sm:text-[52px]">{C.title}</h1>
            <p className="mt-4 max-w-[640px] text-[18px] leading-relaxed text-ink-soft">{C.intro}</p>
          </div>
          {stats.contributors > 0 && (
            <dl className="grid flex-[1_1_320px] grid-cols-3 rounded-[10px] border border-line">
              {[[C.statContributors, stats.contributors], [C.statContributions, stats.contributions], [C.statTranslations, stats.translations]].map(([k, v], i) => (
                <div key={i} className={`px-4 py-4 sm:px-5 ${i < 2 ? 'border-e border-line' : ''}`}>
                  <dt className="text-[12.5px] text-ink-mute">{k}</dt>
                  <dd className="mt-1 font-serif text-[30px] font-medium tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {present.length > 1 && (
          <nav aria-label={C.jump} className="mt-6 flex flex-wrap gap-2">
            {present.map((g) => <a key={g} href={`#${g}`} className="rounded-full border border-sand-300 px-3.5 py-2 text-sm font-medium text-ink-soft hover:bg-tint hover:text-ink">{C.groups[g][0]}</a>)}
          </nav>
        )}

        {!total && <p className="mt-10 text-ink-soft">{C.empty}</p>}

        {(['team', 'translator'] as Group[]).filter((g) => groups[g].length).map((g) => (
          <section key={g} className="mt-14">
            {head(g)}
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{groups[g].map((c) => <Card key={c.id} c={c} lang={lang} />)}</div>
          </section>
        ))}

        {(groups.community.length > 0 || stats.anonymous > 0) && (
          <section className="mt-14">
            {head('community')}
            <ul className="mt-5 border-t border-line">{groups.community.map((c) => <Row key={c.id} c={c} lang={lang} />)}</ul>
            {stats.anonymous > 0 && <p className="mt-4 text-sm text-ink-soft">{C.anonymous(stats.anonymous)}</p>}
          </section>
        )}

        {groups.supporter.length > 0 && (
          <section className="mt-14">
            {head('supporter')}
            <ul className="mt-5 border-t border-line">{groups.supporter.map((c) => <Row key={c.id} c={c} lang={lang} />)}</ul>
          </section>
        )}

        {groups.partner.length > 0 && (
          <section className="mt-14">
            {head('partner')}
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{groups.partner.map((c) => <Partner key={c.id} c={c} lang={lang} />)}</div>
          </section>
        )}

        {(groups.supporter.length > 0 || groups.partner.length > 0) && (
          <div className="mt-6 flex max-w-[900px] items-start gap-3.5 rounded-[10px] bg-tint px-5 py-4">
            <span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-pine" />
            <p className="text-[15px] leading-relaxed text-ink-soft">
              <strong className="font-semibold text-ink">{C.independence}</strong> {C.independenceText}{' '}
              <Link href={lp(lang, '/about#principles')} className="text-oxblood underline underline-offset-2">{C.principles}</Link>{C.independenceEnd}
            </p>
          </div>
        )}

        <section className="mt-16 border-t border-line pt-10">
          <h2 className="font-serif text-[28px] font-medium">{C.join}</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[
              [...C.joinSuggest, '/suggest', true],
              [...C.joinTranslate, mail(C.translateSubject), false],
              [...C.joinSupport, mail(C.supportSubject), false],
            ].map(([h, p, b, href, primary], i) => (
              <div key={i} className="card flex flex-col gap-2.5 p-5 sm:p-6">
                <h3 className="font-serif text-[21px] font-medium">{h as string}</h3>
                <p className="flex-1 text-[15px] leading-relaxed text-ink-soft">{p as string}</p>
                <a href={href as string} className={`${primary ? 'btn-primary' : 'btn-ghost'} self-start`}>{b as string}</a>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-ink-mute">
            {C.permission} <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="text-oxblood underline underline-offset-2">{CONTACT_EMAIL}</a>.
          </p>
        </section>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson({ '@context': 'https://schema.org', '@type': 'WebPage', name: C.title, url: abs(lp(lang, '/contributors')), inLanguage: lang }) }} />
    </>
  );
}
