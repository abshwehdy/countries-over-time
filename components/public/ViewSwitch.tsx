import Link from 'next/link';
import { lp, type Lang } from '@/lib/i18n';

export type View = 'timeline' | 'scroll';
const LABEL = { en: { view: 'View', timeline: 'Timeline', scroll: 'Scroll' }, ar: { view: 'طريقة العرض', timeline: 'الخط الزمني', scroll: 'تمرير' } };

/** Timeline (sideways, best on wide screens) / Scroll (downwards, best on phones). */
export default function ViewSwitch({ lang, view, className = '' }: { lang: Lang; view: View; className?: string }) {
  const L = LABEL[lang];
  const item = (v: View, href: string, icon: React.ReactNode, label: string) => {
    const on = view === v;
    return (
      <Link href={href} aria-current={on ? 'page' : undefined} scroll={false}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${on ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'}`}>
        {icon}{label}
      </Link>
    );
  };
  return (
    <div role="group" aria-label={L.view} className={`inline-flex shrink-0 rounded-full border border-line bg-paper p-0.5 ${className}`}>
      {item('timeline', lp(lang, '/'), (
        <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M2 10h16" /><circle cx="5" cy="10" r="1.8" fill="currentColor" /><circle cx="10.5" cy="10" r="1.8" fill="currentColor" /><circle cx="15.5" cy="10" r="1.8" fill="currentColor" />
        </svg>
      ), L.timeline)}
      {item('scroll', `${lp(lang, '/')}?view=scroll`, (
        <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="2.5" width="12" height="5" rx="1.2" /><rect x="4" y="9.5" width="12" height="5" rx="1.2" /><path d="m7.5 17 2.5 1.8 2.5-1.8" />
        </svg>
      ), L.scroll)}
    </div>
  );
}
