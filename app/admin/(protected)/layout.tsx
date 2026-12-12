import { SITE } from '@/site.config';
import type { Metadata } from 'next';
import { requireTeam } from '@/lib/auth';
import AdminHeader, { type NavItem } from '@/components/admin/AdminHeader';
import { signOut } from '../actions';

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, role } = await requireTeam();
  const translator = role === 'translator';
  // New suggestions waiting, shown as a badge on the tab.
  const { count: newSuggestions } = translator ? { count: 0 }
    : await supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('status', 'new');
  const groups: NavItem[][] = translator ? [[
    { href: '/admin/translations', label: 'Translations' },
    { href: '/admin/translations/names', label: 'Names' },
    { href: '/admin/translations/contributors', label: 'Contributors' },
  ]] : [
    [{ href: '/admin', label: 'Overview' }],
    [{ href: '/admin/actors', label: 'Actors' }, { href: '/admin/periods', label: 'Periods' }, { href: '/admin/categories', label: 'Categories' }],
    [{ href: '/admin/submissions', label: 'Suggestions', count: newSuggestions ?? 0 }, { href: '/admin/data-requests', label: 'Data requests' }],
    [{ href: '/admin/translations', label: 'Arabic' }],
  ];
  const more: NavItem[] = translator ? [] : [
    { href: '/admin/import', label: 'Import' },
    { href: '/admin/contributors', label: 'Contributors' },
    { href: '/admin/graphics', label: 'Social graphics' },
  ];
  return (
    <div className="min-h-screen">
      <AdminHeader siteName={SITE.name.en} home={translator ? '/admin/translations' : '/admin'} groups={groups} more={more}
        newEvent={!translator} email={user.email ?? ''} role={role} signOut={signOut} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
