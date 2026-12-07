import Link from 'next/link';
import { requireTeam } from '@/lib/auth';
import NameRow from '@/components/admin/NameTranslationRow';

export default async function NameTranslations({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { supabase } = await requireTeam();
  const sp = await searchParams;
  const kind = (['actor', 'period', 'category'].includes(sp.kind ?? '') ? sp.kind : 'actor') as 'actor' | 'period' | 'category';
  const table = { actor: 'actors', period: 'historical_periods', category: 'categories' }[kind];
  const order = kind === 'period' ? 'start_year' : 'name';
  let res: any = await supabase.from(table).select('id,name,description,name_ar,description_ar').order(order);
  const missing = !!res.error;
  if (missing) res = await supabase.from(table).select('id,name,description').order(order);
  const items: any[] = res.data ?? [];
  const todo = items.filter((i) => !i.name_ar).length;
  const tabs = [{ k: 'actor', l: 'People and groups' }, { k: 'period', l: 'Periods' }, { k: 'category', l: 'Categories' }];
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/admin/translations" className="text-sm text-ink-mute hover:text-ink">← Translations</Link>
      <div>
        <h1 className="font-serif text-3xl font-medium">Arabic names</h1>
        <p className="mt-1 text-sm text-ink-mute">These names are used across the Arabic site. Each saves on its own and goes live straight away. A name left empty shows in English.</p>
      </div>
      {missing && <p className="rounded-md bg-oxblood-soft px-3 py-2 text-sm text-oxblood">Run supabase/migrations/0005_arabic.sql before translating names.</p>}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => <Link key={t.k} href={`?kind=${t.k}`} className={`rounded-full border px-3 py-1 text-sm ${kind === t.k ? 'border-ink bg-ink text-sand-50' : 'border-sand-300 text-ink-soft hover:bg-tint'}`}>{t.l}</Link>)}
        <span className="ms-auto self-center text-sm text-ink-mute">{todo ? `${todo} without Arabic` : 'All translated'}</span>
      </div>
      <div className="card divide-y divide-line">
        {items.map((i) => <NameRow key={i.id} kind={kind} item={i} />)}
        {!items.length && <p className="p-8 text-center text-sm text-ink-mute">Nothing here yet.</p>}
      </div>
    </div>
  );
}
