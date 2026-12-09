import Link from 'next/link';
import { requireTeam } from '@/lib/auth';
import ContributorArabicRow from '@/components/admin/ContributorArabicRow';

export default async function ContributorTranslations({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { supabase } = await requireTeam();
  const sp = await searchParams;
  const { data, error } = await supabase.from('contributors')
    .select('id,name,name_ar,role,role_ar,consent,anonymous,contributions(id,description,description_ar,position)')
    .order('updated_at', { ascending: false });
  const rows = (data ?? []).filter((r: any) => r.consent && !r.anonymous).map((r: any) => ({
    ...r,
    contributions: [...(r.contributions ?? [])].sort((a: any, b: any) => a.position - b.position),
    missing: !r.name_ar || (r.role && !r.role_ar) || (r.contributions ?? []).some((k: any) => !k.description_ar),
  }));
  const all = sp.show === 'all';
  const list = all ? rows : rows.filter((r) => r.missing);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/admin/translations" className="text-sm text-ink-mute hover:text-ink">← Translations</Link>
      <div>
        <h1 className="font-serif text-3xl font-medium">Contributors in Arabic</h1>
        <p className="mt-1 text-sm text-ink-mute">Names, roles and contributions for <a href="/ar/contributors" target="_blank" rel="noopener" className="underline">/ar/contributors</a>. Each person saves on their own and goes live straight away. Anything left empty shows in English.</p>
      </div>
      {error && <p className="rounded-md bg-oxblood-soft px-3 py-2 text-sm text-oxblood">Run supabase/migrations/0006_contributors.sql first.</p>}
      <div className="flex gap-2">
        <Link href="?show=missing" className={`rounded-full border px-3 py-1 text-sm ${!all ? 'border-ink bg-ink text-sand-50' : 'border-sand-300 text-ink-soft hover:bg-tint'}`}>Missing Arabic <span className="opacity-70">{rows.filter((r) => r.missing).length}</span></Link>
        <Link href="?show=all" className={`rounded-full border px-3 py-1 text-sm ${all ? 'border-ink bg-ink text-sand-50' : 'border-sand-300 text-ink-soft hover:bg-tint'}`}>All <span className="opacity-70">{rows.length}</span></Link>
      </div>
      <div className="space-y-4">
        {list.map((r) => <ContributorArabicRow key={r.id} item={r} />)}
        {!list.length && <p className="card p-8 text-center text-sm text-ink-mute">{all ? 'No contributors yet.' : 'Everything is translated.'}</p>}
      </div>
    </div>
  );
}
