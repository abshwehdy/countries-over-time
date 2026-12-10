import Link from 'next/link';
import { lp, type Lang } from '@/lib/i18n';

export type View = 'timeline' | 'scroll';
const LABEL = { en: { view: 'View', timeline: 'Timeline', scroll: 'Scroll' }, ar: { view: 'طريقة العرض', timeline: 'الخط الزمني', scroll: 'تمرير' } };

/**
 * Timeline (sideways, best on wide screens) / Scroll (downwards, best on phones).
 * Drawn as editorial tabs on a hairline, like the rest of the site, not as a toggle.
 */
export default function ViewSwitch({ lang, view, className = '' }: { lang: Lang; view: View; className?: string }) {
  const L = LABEL[lang];
  const tab = (v: View, href: string, icon: React.ReactNode, label: string) => {
    const on = view === v;
    return (
      <Link href={href} aria-current={on ? 'page' : undefined} scroll={false}
        className={`relative -mb-px inline-flex min-h-[44px] items-center gap-2 border-b-2 px-1 text-[15px] transition-colors ${on ? 'border-oxblood font-medium text-ink' : 'border-transparent text-ink-mute hover:border-sand-300 hover:text-ink'}`}>
        {icon}{label}
      </Link>
    );
  };
  return (
    <nav aria-label={L.view} className={`flex gap-7 border-b border-line ${className}`}>
      {tab('timeline', lp(lang, '/'), (
        <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M2 10h16" /><circle cx="5" cy="10" r="1.7" fill="currentColor" stroke="none" /><circle cx="10.5" cy="10" r="1.7" fill="currentColor" stroke="none" /><circle cx="15.5" cy="10" r="1.7" fill="currentColor" stroke="none" />
        </svg>
      ), L.timeline)}
      {tab('scroll', `${lp(lang, '/')}?view=scroll`, (
        <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 2v16" /><circle cx="10" cy="5" r="1.7" fill="currentColor" stroke="none" /><circle cx="10" cy="10.5" r="1.7" fill="currentColor" stroke="none" /><circle cx="10" cy="15.5" r="1.7" fill="currentColor" stroke="none" />
        </svg>
      ), L.scroll)}
    </nav>
  );
}
