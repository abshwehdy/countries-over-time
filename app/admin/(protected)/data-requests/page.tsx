import { requireStaff } from '@/lib/auth';
import { ROLES } from '@/lib/data-roles';
import { dbError } from '@/lib/data';
import ConfirmButton from '@/components/admin/ConfirmButton';
import { deleteDataRequest } from '@/app/admin/actions';

const roleLabel = (v: string) => ROLES.find((r) => r.value === v)?.label ?? v;
const fmt = (ts: string) => new Date(ts).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tripoli' });

export default async function DataRequests() {
  const { supabase, role } = await requireStaff();
  const { data, error } = await supabase
    .from('data_requests')
    .select('id,name,email,organisation,role,country,purpose,wants_updates,download_count,last_downloaded_at,created_at')
    .order('created_at', { ascending: false })
    .limit(1000);

  if (error) {
    const missing = error.code === 'PGRST205' || error.code === '42P01';
    return (
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-3xl font-medium">Data requests</h1>
        <p className="mt-4 rounded-md border border-oxblood/30 bg-oxblood-soft p-4 text-sm text-oxblood">
          {missing ? 'The data_requests table does not exist yet: run supabase/migrations/0003_data_requests.sql in the Supabase SQL Editor.' : dbError(error, 'data requests').message}
        </p>
      </div>
    );
  }

  const rows = data ?? [];
  const monthAgo = Date.now() - 30 * 864e5;
  const stats = [
    ['Requests', rows.length],
    ['Last 30 days', rows.filter((r) => Date.parse(r.created_at) > monthAgo).length],
    ['Downloads', rows.reduce((n, r) => n + r.download_count, 0)],
    ['Want updates', rows.filter((r) => r.wants_updates).length],
  ] as const;
  const byRole = ROLES.map((r) => ({ ...r, n: rows.filter((x) => x.role === r.value).length })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-medium">Data requests</h1>
          <p className="mt-1 text-sm text-ink-mute">People who filled in the form on the public <a href="/data" target="_blank" rel="noopener" className="underline">Download the data</a> page.</p>
        </div>
        {rows.length > 0 && <a href="/admin/data-requests/export" className="btn-ghost">Export list (CSV)</a>}
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="card px-4 py-3"><dt className="text-xs text-ink-mute">{k}</dt><dd className="mt-0.5 font-serif text-2xl font-medium">{v}</dd></div>
        ))}
      </dl>
      {byRole.length > 0 && (
        <p className="mt-3 text-sm text-ink-soft">{byRole.map((r) => `${r.label}: ${r.n}`).join(' · ')}</p>
      )}

      {rows.length === 0 ? (
        <p className="card mt-6 p-6 text-sm text-ink-mute">No requests yet.</p>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-tint text-xs text-ink-mute">
              <tr>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium">Requester</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Purpose</th>
                <th className="px-3 py-2 font-medium">Downloads</th>
                {role === 'admin' && <th className="px-3 py-2" />}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink-mute">{fmt(r.created_at)}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-ink">{r.name}</div>
                    <a href={`mailto:${r.email}`} className="text-ink-soft hover:underline">{r.email}</a>
                    {(r.organisation || r.country) && <div className="text-xs text-ink-mute">{[r.organisation, r.country].filter(Boolean).join(' · ')}</div>}
                    {r.wants_updates && <span className="mt-1 inline-block rounded-full bg-pine-soft px-2 py-0.5 text-[11px] font-medium text-pine">Wants updates</span>}
                  </td>
                  <td className="px-3 py-2.5 text-ink-soft">{roleLabel(r.role)}</td>
                  <td className="max-w-md px-3 py-2.5 text-ink-soft"><p className="whitespace-pre-line">{r.purpose}</p></td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink-soft">
                    {r.download_count}
                    {r.last_downloaded_at && <div className="text-xs text-ink-mute">last {fmt(r.last_downloaded_at)}</div>}
                  </td>
                  {role === 'admin' && (
                    <td className="px-3 py-2.5 text-right">
                      <ConfirmButton action={deleteDataRequest.bind(null, r.id)} label="Delete" confirmLabel="Delete" className="btn-ghost !px-2.5 !py-1 !text-xs" />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-ink-mute">Delete a request when someone asks for their details to be removed. Only admins can delete.</p>
    </div>
  );
}
