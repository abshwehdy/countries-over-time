import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { getAdminData } from '@/lib/admin-data';
import { formatTimestamp } from '@/lib/dates';
import EventsTable from '@/components/admin/EventsTable';
import ConfirmButton from '@/components/admin/ConfirmButton';
import { deleteDemoEvents } from '../actions';

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { supabase, role } = await requireStaff();
  const { events, periods, categories } = await getAdminData(supabase);
  const sp = await searchParams;
  // Count of new suggestions (0 if the submissions table hasn't been created yet).
  const { count: newSuggestions } = await supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('status', 'new');
  const published = events.filter((e) => e.status === 'published').length;
  const drafts = events.filter((e) => e.status === 'draft').length;
  const demo = events.filter((e) => e.is_demo).length;
  const review = events.filter((e) => e.verification_status !== 'verified').length;
  const recent = [...events].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 6);

  const stats = [
    { label: 'Total events', value: events.length },
    { label: 'Published', value: published },
    { label: 'Drafts', value: drafts },
    { label: 'Historical periods', value: periods.length },
    { label: 'Need review / placeholder', value: review },
  ];

  return (
    <div className="space-y-10">
      {sp.error === 'admin_only' && <p className="rounded-md bg-oxblood-soft px-3 py-2 text-sm text-oxblood">That section is restricted to administrators.</p>}
      {!!newSuggestions && (
        <Link href="/admin/submissions" className="flex items-center justify-between gap-3 rounded-md border border-oxblood/30 bg-oxblood-soft px-4 py-3 text-sm text-oxblood hover:border-oxblood">
          <span><strong className="font-medium">{newSuggestions} new suggestion{newSuggestions === 1 ? '' : 's'}</strong> from visitors waiting for review.</span>
          <span aria-hidden>→</span>
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium">Overview</h1>
          <p className="text-sm text-ink-mute">Changes to published events appear on the public timeline immediately.</p>
        </div>
        <Link href="/admin/events/new" className="btn-primary">+ New event</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <div className="text-xs text-ink-mute">{s.label}</div>
            <div className="mt-1 font-serif text-3xl tabular-nums">{s.value}</div>
          </div>
        ))}
      </div>

      {demo > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-olive/30 bg-olive-soft/60 px-4 py-3">
          <p className="text-sm text-ink-soft"><strong>{demo} demonstration event{demo === 1 ? '' : 's'}</strong> are in the database. Review them, clear the “demo” flag on any you keep, or remove them all.</p>
          {role === 'admin' && <ConfirmButton action={deleteDemoEvents} label="Remove all demo events" confirmLabel={`Delete ${demo} events`} />}
        </div>
      )}

      <section>
        <h2 className="eyebrow mb-3">Recently added or updated</h2>
        <ul className="grid gap-2 md:grid-cols-3">
          {recent.map((e) => (
            <li key={e.id} className="card p-3">
              <Link href={`/admin/events/${e.id}/edit`} className="block font-medium hover:underline">{e.title}</Link>
              <div className="mt-1 text-xs text-ink-mute">{e.status} · updated {formatTimestamp(e.updated_at)}</div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="eyebrow mb-3">All events</h2>
        <EventsTable events={events} periods={periods} categories={categories} isAdmin={role === 'admin'} />
      </section>
    </div>
  );
}
