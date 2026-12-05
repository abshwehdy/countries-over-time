import Link from 'next/link';
import CookieSettingsLink from './CookieSettingsLink';
import LogoMark from '@/components/LogoMark';
import ThemeToggle from '@/components/ThemeToggle';

import { CONTACT_EMAIL, LICENCE, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

export { CONTACT_EMAIL, LICENCE, SITE_DESCRIPTION, SITE_NAME };

export function SiteHeader({ active }: { active?: 'timeline' | 'events' | 'data' | 'about' }) {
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
        {/* The mark's drawing starts 12/64 in from its box, hence the negative margin to align the L with the page edge. */}
        <Link href="/" className="order-1 -ml-[6px] flex items-center gap-1.5 font-serif text-[21px] font-medium leading-none tracking-tight text-ink sm:-ml-[7px] sm:text-[22px]" aria-label={`${SITE_NAME}, home`}>
          <LogoMark size={34} className="shrink-0 -translate-y-[2px]" />
          <span>{SITE_NAME}</span>
        </Link>
        <ThemeToggle className="order-2 sm:order-3 sm:ml-3" />
        <nav className="order-3 -mx-2.5 mt-2 flex w-[calc(100%+20px)] gap-0.5 pb-1 sm:order-2 sm:mx-0 sm:ml-auto sm:mt-0 sm:w-auto sm:gap-1 sm:pb-0" aria-label="Main">
          {link('/', 'Timeline', active === 'timeline')}
          {link('/events', 'All events', active === 'events')}
          {link('/data', 'Data', active === 'data')}
          {link('/about', 'About', active === 'about')}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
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
          <Link href="/" className="inline-flex items-center gap-2 font-serif text-xl font-medium tracking-tight text-ink" aria-label={`${SITE_NAME}, home`}>
            <LogoMark size={34} />
            <span>{SITE_NAME}</span>
          </Link>
          <p className="mt-3 max-w-[34ch] text-[14.5px] leading-relaxed text-ink-soft">
            An independent, referenced archive of Libya&rsquo;s modern history: events, people and turning points, with sources for every entry.
          </p>
        </div>
        <div className="lg:col-span-2">
          {col('Explore', [
            { href: '/', label: 'Timeline' },
            { href: '/events', label: 'All events' },
            { href: '/sources', label: 'Sources library' },
            { href: '/data', label: 'Download the data' },
            { href: '/embed-timeline', label: 'Embed the timeline' },
          ])}
        </div>
        <div className="lg:col-span-3">
          {col('About', [
            { href: '/about', label: 'About us' },
            { href: '/about#principles', label: 'Editorial principles' },
            { href: '/about#methodology', label: 'Methodology' },
            { href: '/about#cite', label: 'How to cite' },
            { href: '/about#licence', label: 'Licence and reuse' },
          ])}
        </div>
        <div className="col-span-2 lg:col-span-3">
          <h2 className="eyebrow !text-ink-soft">Contribute</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">Spotted an error, or know an event or source we&rsquo;re missing?</p>
          <Link href="/suggest" className="btn-ghost mt-3 !text-[13.5px]">Suggest an event or correction</Link>
          <p className="mt-3 text-[14px]">
            <a href={`mailto:${CONTACT_EMAIL}`} className="border-b border-oxblood/30 font-medium text-oxblood hover:border-oxblood">{CONTACT_EMAIL}</a>
          </p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-[13px] text-ink-soft sm:px-6">
          <span>
            &copy; {new Date().getFullYear()} {SITE_NAME} · Text licensed under{' '}
            <a href={LICENCE.url} rel="license noopener" target="_blank" className="underline underline-offset-2 hover:text-ink">{LICENCE.name}</a>
          </span>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/about#privacy" className="hover:text-ink hover:underline hover:underline-offset-2">Privacy and cookies</Link>
            <CookieSettingsLink className="hover:text-ink hover:underline hover:underline-offset-2" />
          </nav>
        </div>
      </div>
    </footer>
  );
}

export function DemoNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="border-b border-line bg-cream print:hidden">
      <p className="mx-auto max-w-[1180px] px-4 py-2 text-[12.5px] text-ink-soft sm:px-6">
        Some entries are demonstration content awaiting editorial review.
      </p>
    </div>
  );
}
