import Link from 'next/link';
import CookieSettingsLink from './CookieSettingsLink';
import LogoMark from '@/components/LogoMark';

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
    <header className="sticky top-0 z-30 border-b border-line border-t-[3px] border-t-oxblood bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-[60px] max-w-[1180px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="-ml-1 flex items-center gap-2 font-serif text-xl font-medium tracking-tight text-ink" aria-label={`${SITE_NAME}, home`}>
          <LogoMark size={34} className="shrink-0" />
          <span>{SITE_NAME}</span>
        </Link>
        <nav className="flex gap-1" aria-label="Main">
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
  return (
    <footer id="site-footer" className="mt-24 scroll-mt-20 border-t border-line bg-tint">
      <div className="mx-auto grid max-w-[1180px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <h2 className="font-serif text-xl font-medium">About</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">
            Libya Over Time is an independent digital historical archive dedicated to documenting and exploring Libya&rsquo;s modern history.
            It brings together significant events, key historical figures, and documentary resources in one accessible platform, encouraging
            learning, research, and a deeper understanding of Libya&rsquo;s past.
          </p>
        </div>
        <div>
          <h2 className="font-serif text-xl font-medium">Methodology</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">
            Events are organised chronologically and documented using historical records, academic publications, official documents, and
            credible media sources. The platform aims to maintain historical accuracy, distinguish documented facts from contested
            interpretations, and provide references wherever possible.
          </p>
        </div>
        <div>
          <h2 className="font-serif text-xl font-medium">Corrections and Contact</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">
            History is an ongoing conversation. If you identify an error, have additional historical evidence, or wish to suggest an event or
            resource, we welcome your contribution. Contact us to submit corrections, recommendations, or feedback.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/suggest" className="btn-ghost !text-[13.5px]">Suggest an event or correction</Link>
            <a href={`mailto:${CONTACT_EMAIL}`} className="border-b border-oxblood/30 text-[14px] font-medium text-oxblood hover:border-oxblood">
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-[13px] text-ink-mute sm:px-6">
          <span>
            {SITE_NAME} · Text licensed under{' '}
            <a href={LICENCE.url} rel="license noopener" target="_blank" className="underline-offset-2 hover:text-ink hover:underline">{LICENCE.name}</a>
          </span>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/about" className="hover:text-ink">About us</Link>
            <Link href="/data" className="hover:text-ink">Download the data</Link>
            <Link href="/suggest" className="hover:text-ink">Suggest a correction</Link>
            <Link href="/about#licence" className="hover:text-ink">Licence and reuse</Link>
            <Link href="/about#privacy" className="hover:text-ink">Privacy and cookies</Link>
            <CookieSettingsLink />
          </nav>
        </div>
      </div>
    </footer>
  );
}

export function DemoNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="border-b border-line bg-cream">
      <p className="mx-auto max-w-[1180px] px-4 py-2 text-[12.5px] text-ink-soft sm:px-6">
        Some entries are demonstration content awaiting editorial review.
      </p>
    </div>
  );
}
