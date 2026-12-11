import Link from 'next/link';
import CookieSettingsLink from './CookieSettingsLink';
import LogoMark from '@/components/LogoMark';
import ThemeToggle from '@/components/ThemeToggle';
import { getLang, getRequestPath } from '@/lib/lang-server';
import { lp, switchPath, t } from '@/lib/i18n';

import { CONTACT_EMAIL, LICENCE, SITE, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

export { CONTACT_EMAIL, LICENCE, SITE_DESCRIPTION, SITE_NAME };

export async function SiteHeader({ active }: { active?: 'timeline' | 'events' | 'data' | 'about' }) {
  const lang = await getLang();
  const L = t(lang);
  const here = await getRequestPath();
  const other = switchPath(lang, here);
  const link = (href: string, label: string, on: boolean) => (
    <Link
      href={href}
      aria-current={on ? 'page' : undefined}
      className={`rounded-md px-2.5 py-2 text-sm sm:px-3 ${on ? 'bg-tint font-medium text-ink' : 'text-ink-soft hover:text-ink'}`}
    >
      {label}
    </Link>
  );
  return (
    <header className="sticky top-0 z-30 print:hidden border-b border-line border-t-[3px] border-t-oxblood bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-x-2 px-4 pt-3 sm:min-h-[60px] sm:px-6 sm:py-0">
        {/* The mark's outer ring starts about 8/64 in from its box, hence the small negative margin. */}
        <Link href={lp(lang, '/')} className="order-1 -ms-[4px] flex items-center gap-2 font-serif text-[21px] font-medium leading-none tracking-tight text-ink sm:text-[22px]" aria-label={`${L.siteName}, ${L.home}`}>
          <LogoMark size={36} className="shrink-0" />
          <span>{L.siteName}</span>
        </Link>
        <div className="order-2 flex items-center gap-2 sm:order-3 sm:ms-3">
          {/* The other language, written in that language, so readers recognise it. */}
          <a href={other} lang={L.switchToLang} hrefLang={L.switchToLang} title={L.switchLabel}
            className="rounded-md px-2 py-1.5 text-sm font-medium text-ink-soft hover:bg-tint hover:text-ink">
            {L.switchTo}
          </a>
          <ThemeToggle />
        </div>
        <nav className="order-3 -mx-2.5 mt-2 flex w-[calc(100%+20px)] gap-0.5 pb-1 sm:order-2 sm:mx-0 sm:ms-auto sm:mt-0 sm:w-auto sm:gap-1 sm:pb-0" aria-label={L.nav.main}>
          {link(lp(lang, '/'), L.nav.timeline, active === 'timeline')}
          {link(lp(lang, '/events'), L.nav.events, active === 'events')}
          {lang === 'en' && link('/data', L.nav.data, active === 'data')}
          {link(lp(lang, '/about'), L.nav.about, active === 'about')}
        </nav>
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const lang = await getLang();
  const L = t(lang);
  const F = L.footer;
  const en = L.englishOnly; // " (بالإنجليزية)" after links to pages that exist only in English
  const col = (title: string, links: { href: string; label: string }[]) => (
    <nav aria-label={title}>
      <h2 className="eyebrow !text-ink-soft">{title}</h2>
      <ul className="mt-3 space-y-2 text-[14.5px]">
        {links.map((l) => (
          <li key={l.href}><Link href={l.href} className="text-ink-soft hover:text-ink hover:underline hover:underline-offset-2">{l.label}</Link></li>
        ))}
      </ul>
    </nav>
  );
  return (
    <footer id="site-footer" className="mt-24 print:hidden scroll-mt-20 border-t border-line bg-tint">
      <div className="mx-auto grid max-w-[1180px] grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 lg:grid-cols-12">
        <div className="col-span-2 lg:col-span-4">
          <Link href={lp(lang, '/')} className="inline-flex items-center gap-2 font-serif text-xl font-medium tracking-tight text-ink" aria-label={`${L.siteName}, ${L.home}`}>
            <LogoMark size={34} />
            <span>{L.siteName}</span>
          </Link>
          <p className="mt-3 max-w-[34ch] text-[14.5px] leading-relaxed text-ink-soft">{L.footerBlurb}</p>
        </div>
        <div className="lg:col-span-2">
          {col(F.explore, [
            { href: lp(lang, '/'), label: L.nav.timeline },
            { href: lp(lang, '/events'), label: L.nav.events },
            { href: '/sources', label: F.sources + en },
            { href: '/data', label: F.data + en },
            { href: '/embed-timeline', label: F.embed + en },
          ])}
        </div>
        <div className="lg:col-span-3">
          {col(F.about, [
            { href: lp(lang, '/about'), label: F.aboutUs },
            { href: lp(lang, '/about#principles'), label: F.principles },
            { href: lp(lang, '/about#methodology'), label: F.methodology },
            { href: lp(lang, '/about#cite'), label: F.cite },
            { href: lp(lang, '/about#licence'), label: F.licence },
            { href: lp(lang, '/contributors'), label: F.contributors },
          ])}
        </div>
        <div className="col-span-2 lg:col-span-3">
          <h2 className="eyebrow !text-ink-soft">{F.contribute}</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">{F.contributeText}</p>
          <Link href="/suggest" className="btn-ghost mt-3 !text-[13.5px]">{F.suggest}{en}</Link>
          <p className="mt-3 text-[14px]">
            <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="border-b border-oxblood/30 font-medium text-oxblood hover:border-oxblood">{CONTACT_EMAIL}</a>
          </p>
          {SITE.sourceCodeUrl && (
            <p className="mt-5 border-t border-line pt-4 text-[13.5px] leading-relaxed text-ink-soft">
              {F.ownCountry}{' '}
              <a href={`${SITE.sourceCodeUrl}#start-your-own-country-timeline`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-medium text-ink underline underline-offset-2 hover:text-oxblood">
                <svg className="shrink-0" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>{F.ownCountryLink}
              </a>
            </p>
          )}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-[13px] text-ink-soft sm:px-6">
          <span>
            &copy; {new Date().getFullYear()} {L.siteName} · {F.licensedUnder}{' '}
            <a href={LICENCE.url} rel="license noopener" target="_blank" className="underline underline-offset-2 hover:text-ink">{LICENCE.name}</a>
            . <Link href={`${lp(lang, '/about')}#licence`} className="hover:text-ink hover:underline hover:underline-offset-2">{F.notCovered}</Link>
          </span>
          <nav aria-label={F.legal} className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href={lp(lang, '/about#privacy')} className="hover:text-ink hover:underline hover:underline-offset-2">{F.privacy}</Link>
            <CookieSettingsLink className="hover:text-ink hover:underline hover:underline-offset-2" />
            {SITE.sourceCodeUrl && <a href={SITE.sourceCodeUrl} target="_blank" rel="noopener" className="hover:text-ink hover:underline hover:underline-offset-2">{F.sourceCode}</a>}
          </nav>
        </div>
      </div>
    </footer>
  );
}

export async function DemoNotice({ show }: { show: boolean }) {
  if (!show) return null;
  const L = t(await getLang());
  return (
    <div className="border-b border-line bg-cream print:hidden">
      <p className="mx-auto max-w-[1180px] px-4 py-2 text-[12.5px] text-ink-soft sm:px-6">{L.demoNotice}</p>
    </div>
  );
}
