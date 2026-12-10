import { SITE } from '@/site.config';
import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { dbError } from '@/lib/data';
import { SUBMISSION_STATUSES, kindLabel } from '@/lib/suggest';
import { safeUrl } from '@/lib/url';
import ConfirmButton from '@/components/admin/ConfirmButton';
import { deleteSubmission, updateSubmission } from '@/app/admin/actions';

const fmt = (ts: string) =>
  new Date(ts).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tripoli' });

const STATUS_STYLE: Record<string, string> = {
  new: 'bg-oxblood-soft text-oxblood',
  in_progress: 'bg-olive-soft text-olive',
  done: 'bg-pine-soft text-pine',
  dismissed: 'bg-tint text-ink-mute',
};

/** Turns bare links in visitor text into safe, clickable links. */
function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(/(https?:\/\/[^\s<>"]+)/g).map((part, i) =>
        i % 2 && safeUrl(part)
          ? <a key={i} href={safeUrl(part)!} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-oxblood underline">{part}</a>
          : <span key={i}>{part}</span>,
      )}
    </>
  );
}

export default async function Submissions({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { supabase, role } = await requireStaff();
  const { status: filter = 'open' } = await searchParams;

  const { data, error } = await supabase
    .from('submissions')
    .select('id,kind,event_id,event_title,name,email,title,event_date,location,message,sources,credit_ok,status,staff_notes,created_at,updated_at,events(slug)')
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) {
    const missing = error.code === 'PGRST205' || error.code === '42P01';
    return (
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-3xl font-medium">Suggestions</h1>
        <p className="mt-4 rounded-md border border-oxblood/30 bg-oxblood-soft p-4 text-sm text-oxblood">
          {missing ? 'The submissions table does not exist yet: run supabase/migrations/0004_submissions.sql in the Supabase SQL Editor.' : dbError(error, 'suggestions').message}
        </p>
      </div>
    );
  }

  const all = data ?? [];
  const count = (s: string) => all.filter((r) => r.status === s).length;
  const tabs = [
    { key: 'open', label: 'Open', n: count('new') + count('in_progress') },
    ...SUBMISSION_STATUSES.map((s) => ({ key: s.value as string, label: s.label, n: count(s.value) })),
    { key: 'all', label: 'All', n: all.length },
  ];
  const rows = all.filter((r) => filter === 'all' || (filter === 'open' ? ['new', 'in_progress'].includes(r.status) : r.status === filter));

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl font-medium">Suggestions</h1>
      <p className="mt-1 text-sm text-ink-mute">
        Sent through the public <a href="/suggest" target="_blank" rel="noopener" className="underline">Suggest an event or correction</a> form.
        Each one is also emailed to the contact address; reply from your inbox.
      </p>

      <nav className="mt-5 flex flex-wrap gap-1 border-b border-line text-sm">
        {tabs.map((t) => (
          <Link key={t.key} href={`/admin/submissions?status=${t.key}`}
            className={`-mb-px border-b-2 px-3 py-2 ${filter === t.key ? 'border-ink font-medium text-ink' : 'border-transparent text-ink-mute hover:text-ink'}`}>
            {t.label} <span className="text-xs text-ink-mute">{t.n}</span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="card mt-6 p-6 text-sm text-ink-mute">Nothing here.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {rows.map((r) => {
            const slug = (r.events as any)?.slug as string | undefined;
            return (
              <article key={r.id} className="card p-5">
                <header className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-full px-2 py-0.5 font-medium ${STATUS_STYLE[r.status]}`}>{SUBMISSION_STATUSES.find((s) => s.value === r.status)?.label}</span>
                  <span className="rounded-full border border-line px-2 py-0.5 font-medium text-ink-soft">{kindLabel(r.kind)}</span>
                  <span className="text-ink-mute">{fmt(r.created_at)}</span>
                </header>

                <h2 className="mt-3 font-serif text-xl font-medium">
                  {r.kind === 'correction' && r.event_title ? (
                    <>Correction to{' '}
                      {r.event_id ? <Link href={`/admin/events/${r.event_id}`} className="underline-offset-2 hover:underline">{r.event_title}</Link> : <>&ldquo;{r.event_title}&rdquo;</>}
                    </>
                  ) : r.title || kindLabel(r.kind)}
                </h2>
                {(r.event_date || r.location) && <p className="mt-1 text-sm text-ink-soft">{[r.event_date, r.location].filter(Boolean).join(' · ')}</p>}
                {slug && <p className="mt-1 text-xs"><a href={`/events/${slug}`} target="_blank" rel="noopener" className="text-ink-mute hover:underline">View public entry ↗</a></p>}

                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink"><Linkified text={r.message} /></p>
                {r.sources && (
                  <div className="mt-3 rounded-md bg-tint px-3 py-2 text-sm">
                    <span className="text-xs font-medium text-ink-mute">Sources</span>
                    <p className="mt-0.5 whitespace-pre-line text-ink-soft"><Linkified text={r.sources} /></p>
                  </div>
                )}

                <p className="mt-3 text-sm text-ink-soft">
                  From {r.name ? <strong className="font-medium text-ink">{r.name}</strong> : 'an unnamed visitor'} ·{' '}
                  <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: your suggestion to ${SITE.name.en}`)}`} className="text-oxblood hover:underline">{r.email}</a>
                  {r.credit_ok && <span className="ml-2 rounded-full bg-pine-soft px-2 py-0.5 text-[11px] font-medium text-pine">Happy to be credited</span>}
                  {r.credit_ok && <Link href={`/admin/contributors/new?from=${r.id}`} className="ml-2 text-[12px] font-medium text-oxblood underline underline-offset-2">Credit this person</Link>}
                </p>

                <form action={updateSubmission.bind(null, r.id)} className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
                  <div>
                    <label className="label" htmlFor={`status-${r.id}`}>Status</label>
                    <select id={`status-${r.id}`} name="status" defaultValue={r.status} className="input !w-auto !py-1.5">
                      {SUBMISSION_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  <div className="min-w-[14rem] flex-1">
                    <label className="label" htmlFor={`notes-${r.id}`}>Editorial notes (staff only)</label>
                    <input id={`notes-${r.id}`} name="staff_notes" defaultValue={r.staff_notes ?? ''} maxLength={3000} className="input !py-1.5" placeholder="e.g. checked against UN report, entry updated" />
                  </div>
                  <button className="btn-primary !py-1.5">Save</button>
                  {role === 'admin' && (
                    <ConfirmButton action={deleteSubmission.bind(null, r.id)} label="Delete" confirmLabel="Delete" className="btn-ghost !py-1.5" />
                  )}
                </form>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
