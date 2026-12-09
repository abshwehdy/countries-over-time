import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { GROUP_LABEL, type Group } from '@/lib/contributors';
import { formatTimestamp } from '@/lib/dates';

export default async function Contributors({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; group?: string }> }) {
  const { supabase } = await requireStaff();
  const sp = await searchParams;
  const { data, error } = await supabase.from('contributors')
    .select('id,name,name_ar,grp,role,role_ar,photo_url,consent,anonymous,visible,updated_at,contributions(happened_on,description_ar)')
    .order('updated_at', { ascending: false });
  const rows = (data ?? []).map((r: any) => {
    const latest = (r.contributions ?? []).map((k: any) => k.happened_on ?? '').sort().pop() || '';
    const arMissing = !r.name_ar || (r.role && !r.role_ar) || (r.contributions ?? []).some((k: any) => !k.description_ar);
    const status = !r.consent ? ['No permission', 'bg-olive-soft text-olive'] : r.anonymous ? ['Anonymous', 'bg-tint text-ink-soft'] : !r.visible ? ['Hidden', 'bg-tint text-ink-soft'] : ['Shown', 'bg-pine-soft text-pine'];
    return { ...r, latest, arMissing, status };
  }).sort((a, b) => b.latest.localeCompare(a.latest));
  const group = sp.group as Group | undefined;
  const list = group ? rows.filter((r) => r.grp === group) : rows;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium">Contributors and supporters</h1>
          <p className="mt-1 text-sm text-ink-mute">Shown on <a href="/contributors" target="_blank" rel="noopener" className="underline">/contributors</a>, newest contribution first. Only people with permission are shown.</p>
        </div>
        <Link href="/admin/contributors/new" className="btn-primary">Add a contributor</Link>
      </div>
      {error && <p className="rounded-md bg-oxblood-soft px-3 py-2 text-sm text-oxblood">Run supabase/migrations/0006_contributors.sql in Supabase to start adding contributors.</p>}
      {sp.saved && <p role="status" className="rounded-md bg-pine-soft px-3 py-2 text-sm text-pine">Saved.</p>}
      {sp.deleted && <p role="status" className="rounded-md bg-pine-soft px-3 py-2 text-sm text-pine">Deleted.</p>}
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/contributors" className={`rounded-full border px-3 py-1 text-sm ${!group ? 'border-ink bg-ink text-sand-50' : 'border-sand-300 text-ink-soft hover:bg-tint'}`}>All <span className="opacity-70">{rows.length}</span></Link>
        {(Object.keys(GROUP_LABEL) as Group[]).map((g) => (
          <Link key={g} href={`/admin/contributors?group=${g}`} className={`rounded-full border px-3 py-1 text-sm ${group === g ? 'border-ink bg-ink text-sand-50' : 'border-sand-300 text-ink-soft hover:bg-tint'}`}>
            {GROUP_LABEL[g]} <span className="opacity-70">{rows.filter((r) => r.grp === g).length}</span>
          </Link>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line bg-tint text-xs text-ink-mute">
            <tr><th className="px-4 py-2 text-start font-medium">Name</th><th className="px-4 py-2 text-start font-medium">Group</th><th className="px-4 py-2 text-start font-medium">Contributions</th><th className="px-4 py-2 text-start font-medium">On the page</th><th className="px-4 py-2 text-start font-medium">Arabic</th><th className="px-4 py-2 text-start font-medium">Updated</th></tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0 hover:bg-tint/60">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.photo_url ? <img src={r.photo_url} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="h-8 w-8 rounded-full border border-sand-300 bg-tint" />}
                    <div>
                      <Link href={`/admin/contributors/${r.id}`} className="font-medium text-ink hover:underline">{r.name}</Link>
                      {r.role && <div className="text-xs text-ink-mute">{r.role}</div>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-ink-soft">{GROUP_LABEL[r.grp as Group]}</td>
                <td className="px-4 py-2.5 text-ink-soft">{(r.contributions ?? []).length}{r.latest && <span className="text-xs text-ink-mute"> · latest {r.latest.slice(0, 7)}</span>}</td>
                <td className="px-4 py-2.5"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.status[1]}`}>{r.status[0]}</span></td>
                <td className="px-4 py-2.5 text-xs">{r.arMissing ? <span className="text-oxblood">Missing</span> : <span className="text-pine">Complete</span>}</td>
                <td className="px-4 py-2.5 text-xs text-ink-mute">{formatTimestamp(r.updated_at)}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-mute">No contributors yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
