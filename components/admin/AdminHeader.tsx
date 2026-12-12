'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import LogoMark from '@/components/LogoMark';
import ThemeToggle from '@/components/ThemeToggle';

export type NavItem = { href: string; label: string; count?: number };

/** Closes an open <details> menu on a click outside it, on Escape, or after following a link. */
function useMenu() {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  useEffect(() => { ref.current?.removeAttribute('open'); }, [pathname]);
  useEffect(() => {
    const close = (e: Event) => {
      const d = ref.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !d.contains(e.target as Node)) d.removeAttribute('open');
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, []);
  return ref;
}

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3 transition-transform group-open:rotate-180"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
);

/**
 * The dashboard header: name, the main action and an account menu on top; the sections
 * as grouped tabs below, with less-used pages under "More".
 */
export default function AdminHeader({ siteName, home, groups, more, newEvent, email, role, signOut }: {
  siteName: string; home: string; groups: NavItem[][]; more: NavItem[]; newEvent: boolean;
  email: string; role: string; signOut: () => Promise<void>;
}) {
  const pathname = usePathname();
  const all = [...groups.flat(), ...more];
  // The most specific tab whose address starts the current one is active.
  const active = all.filter((n) => pathname === n.href || (n.href !== '/admin' && pathname.startsWith(`${n.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href ?? (pathname.startsWith('/admin/events') ? '/admin' : null);
  const moreActive = more.some((n) => n.href === active);
  const account = useMenu();
  const moreMenu = useMenu();
  const tab = (on: boolean) => `-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-2.5 ${on ? 'border-oxblood text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`;

  return (
    <header className="border-b border-line border-t-[3px] border-t-oxblood bg-paper">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-3 py-3">
          <Link href={home} className="flex min-w-0 items-center gap-2 font-serif text-lg font-medium">
            <LogoMark size={26} /><span className="truncate">{siteName} <span className="hidden text-ink-mute sm:inline">· Editorial</span></span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            {newEvent && <Link href="/admin/events/new" className="btn-primary !px-3 !py-1.5 !text-xs">+ New event</Link>}
            <details ref={account} className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md border border-sand-300 px-2 py-1 text-xs text-ink-soft hover:bg-tint [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full bg-sand-200 text-[11px] font-medium uppercase text-ink">{email.slice(0, 1)}</span>
                <span className="capitalize">{role}</span>
                <span className="sr-only">: account menu</span>
                <Chevron />
              </summary>
              <div className="absolute end-0 z-30 mt-1.5 w-60 rounded-md border border-sand-300 bg-paper p-1.5 text-sm shadow-lg">
                <p className="truncate border-b border-line px-2 pb-2 pt-1 text-xs text-ink-mute">{email}<br /><span className="capitalize">{role}</span></p>
                <a href="/" target="_blank" rel="noopener" className="mt-1 block rounded px-2 py-1.5 text-ink hover:bg-tint">View public site ↗<span className="sr-only"> (opens in a new tab)</span></a>
                <div className="flex items-center justify-between rounded px-2 py-1 text-ink">Theme <ThemeToggle /></div>
                <form action={signOut}><button className="block w-full rounded px-2 py-1.5 text-start text-ink hover:bg-tint">Sign out</button></form>
              </div>
            </details>
          </div>
        </div>

        <nav aria-label="Dashboard" className="-mx-1 flex items-center overflow-x-auto text-sm [scrollbar-width:none]">
          {groups.map((g, i) => (
            <div key={i} className="flex items-center">
              {i > 0 && <span aria-hidden="true" className="mx-1.5 h-4 w-px shrink-0 bg-sand-300" />}
              {g.map((n) => (
                <Link key={n.href} href={n.href} aria-current={active === n.href ? 'page' : undefined} className={tab(active === n.href)}>
                  {n.label}
                  {!!n.count && <span className="rounded-full bg-oxblood px-1.5 text-[11px] font-medium leading-4 text-paper">{n.count}<span className="sr-only"> new</span></span>}
                </Link>
              ))}
            </div>
          ))}
          {more.length > 0 && (
            <details ref={moreMenu} className="group relative">
              <summary className={`${tab(moreActive)} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                {moreActive ? all.find((n) => n.href === active)?.label : 'More'} <Chevron />
              </summary>
              <div className="fixed z-30 mt-px w-48 rounded-md border border-sand-300 bg-paper p-1.5 shadow-lg">
                {more.map((n) => (
                  <Link key={n.href} href={n.href} aria-current={active === n.href ? 'page' : undefined}
                    className={`block rounded px-2 py-1.5 hover:bg-tint ${active === n.href ? 'font-medium text-ink' : 'text-ink-soft'}`}>{n.label}</Link>
                ))}
              </div>
            </details>
          )}
        </nav>
      </div>
    </header>
  );
}
