import Link from 'next/link';
import { requireTeam } from '@/lib/auth';
import { getTranslationOverview, STATUS_LABEL, type TrStatus } from '@/lib/translation-data';
import { formatTimestamp } from '@/lib/dates';

const TABS: { key: TrStatus | 'all'; label: string }[] = [
  { key: 'none', label: STATUS_LABEL.none },
  { key: 'draft', label: STATUS_LABEL.draft },
  { key: 'stale', label: STATUS_LABEL.stale },
  { key: 'published', label: STATUS_LABEL.published },
  { key: 'all', label: 'All' },
];
const TONE: Record<TrStatus, string> = {
  none: 'bg-sand-200 text-ink-soft', draft: 'bg-olive-soft text-olive', stale: 'bg-oxblood-soft text-oxblood', published: 'bg-pine-soft text-pine',
};

export default async function Translations({ searchParams }: { searchParams: Promise<{ show?: string; q?: string }> }) {
  const { supabase, canPublish } = await requireTeam();
  const sp = await searchParams;
  const { rows, missingTable } = await getTranslationOverview(supabase);
  const counts = Object.fromEntries(TABS.map((t) => [t.key, t.key === 'all' ? rows.length : rows.filter((r) => r.status_ar === t.key).length]));
  const show = (TABS.some((t) => t.key === sp.show) ? sp.show : counts.draft ? 'draft' : 'none') as TrStatus | 'all';
  const q = (sp.q ?? '').trim().toLowerCase();
  const list = rows.filter((r) => (show === 'all' || r.status_ar === show) && (!q || `${r.title} ${r.ar_title ?? ''}`.toLowerCase().includes(q)));
  const done = rows.filter((r) => r.live && r.status === 'published').length;
  const pub = rows.filter((r) => r.status === 'published').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium">Arabic translations</h1>
          <p className="mt-1 text-sm text-ink-mute">
            {done} of {pub} published entries are live in Arabic. Untranslated entries appear on <a href="/ar" target="_blank" rel="noopener" className="underline">/ar</a> in English with the note لم تُترجم بعد.
            {!canPublish && ' You can save drafts; an editor publishes them.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/translations/names" className="btn-ghost">Names of people, periods and categories →</Link>
          <Link href="/admin/translations/contributors" className="btn-ghost">Contributors →</Link>
        </div>
      </div>
      {missingTable && <p className="rounded-md bg-oxblood-soft px-3 py-2 text-sm text-oxblood">The Arabic database update (supabase/migrations/0005_arabic.sql) has not been run yet, so translations cannot be saved.</p>}

      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/translations?show=${t.key}`} className={`rounded-full border px-3 py-1 text-sm ${show === t.key ? 'border-ink bg-ink text-sand-50' : 'border-sand-300 text-ink-soft hover:bg-tint'}`}>
            {t.label} <span className="tabular-nums opacity-70">{counts[t.key]}</span>
          </Link>
        ))}
        <form className="ms-auto"><input type="hidden" name="show" value={show} /><input name="q" defaultValue={sp.q} placeholder="Search titles" className="input !w-56" /></form>
      </div>
      {show === 'stale' && <p className="text-sm text-ink-mute">The English text of these entries changed after the Arabic was published. The old Arabic stays live until you update and publish it again.</p>}

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-tint text-start text-xs text-ink-mute">
            <tr><th className="px-4 py-2 text-start font-medium">Entry</th><th className="px-4 py-2 text-start font-medium">Arabic</th><th className="px-4 py-2 text-start font-medium">Status</th><th className="px-4 py-2 text-start font-medium">Updated</th></tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0 hover:bg-tint/60">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/translations/${r.id}`} className="font-medium text-ink hover:underline">{r.title}</Link>
                  <div className="text-xs text-ink-mute">{r.event_date?.slice(0, 4)}{r.status !== 'published' && ` · English ${r.status}`}</div>
                </td>
                <td className="px-4 py-2.5 font-serif text-[15px]" dir="rtl" lang="ar">{r.ar_title ?? <span className="text-ink-mute">—</span>}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONE[r.status_ar as TrStatus]}`}>{STATUS_LABEL[r.status_ar as TrStatus]}</span>
                  {r.status_ar === 'draft' && r.live && <span className="ms-1.5 text-xs text-ink-mute">{r.stale ? '(live version out of date)' : '(older version live)'}</span>}
                </td>
                <td className="px-4 py-2.5 text-xs text-ink-mute">{r.ar_updated ? formatTimestamp(r.ar_updated) : '—'}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={4} className="px-4 py-10 text-center text-ink-mute">Nothing here.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
