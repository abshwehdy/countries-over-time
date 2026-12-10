import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import Link from 'next/link';
import { requireTeam } from '@/lib/auth';
import LogoMark from '@/components/LogoMark';
import ThemeToggle from '@/components/ThemeToggle';
import { signOut } from '../actions';

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, role } = await requireTeam();
  const nav = role === 'translator' ? [
    { href: '/admin/translations', label: 'Translations' },
    { href: '/admin/translations/names', label: 'Names' },
    { href: '/admin/translations/contributors', label: 'Contributors' },
  ] : [
    { href: '/admin', label: 'Overview' },
    { href: '/admin/events/new', label: 'New event' },
    { href: '/admin/import', label: 'Import' },
    { href: '/admin/actors', label: 'Actors' },
    { href: '/admin/periods', label: 'Periods' },
    { href: '/admin/categories', label: 'Categories' },
    { href: '/admin/submissions', label: 'Suggestions' },
    { href: '/admin/data-requests', label: 'Data requests' },
    { href: '/admin/contributors', label: 'Contributors' },
    { href: '/admin/graphics', label: 'Social graphics' },
    { href: '/admin/translations', label: 'Arabic' },
  ];
  return (
    <div className="min-h-screen">
      <header className="border-b border-line border-t-[3px] border-t-oxblood bg-paper">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href={role === 'translator' ? '/admin/translations' : '/admin'} className="flex items-center gap-1.5 font-serif text-lg font-medium"><LogoMark size={28} />{SITE.name.en} <span className="text-ink-mute">· Editorial</span></Link>
            <nav className="flex flex-wrap gap-1 text-sm">
              {nav.map((n) => <Link key={n.href} href={n.href} className="rounded-md px-2.5 py-1.5 text-ink-soft hover:bg-sand-200 hover:text-ink">{n.label}</Link>)}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-xs text-ink-mute">
            <a href="/" target="_blank" rel="noopener" className="hover:text-ink">View public site ↗</a>
            <span>{user.email} · <span className="font-medium uppercase text-ink-soft">{role}</span></span>
            <ThemeToggle />
            <form action={signOut}><button className="btn-ghost !py-1 !text-xs">Sign out</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
