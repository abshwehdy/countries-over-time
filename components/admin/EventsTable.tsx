'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import type { Category, Period, TimelineEvent } from '@/lib/types';
import { VERIFICATION } from '@/lib/types';
import { formatShortDate, formatTimestamp, periodFor } from '@/lib/dates';
import { deleteEvent, duplicateEvent, setEventStatus } from '@/app/admin/actions';
import ConfirmButton from './ConfirmButton';

type SortKey = 'event_date' | 'title' | 'status' | 'updated_at' | 'category';

const STATUS_STYLE: Record<string, string> = {
  published: 'bg-pine-soft text-pine',
  draft: 'bg-sand-200 text-ink-soft',
  archived: 'bg-sand-300 text-ink-mute',
};

export default function EventsTable({ events, periods, categories, isAdmin }: {
  events: TimelineEvent[]; periods: Period[]; categories: Category[]; isAdmin: boolean;
}) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'event_date', dir: -1 });
  const [pending, start] = useTransition();
  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? '—';

  const rows = useMemo(() => {
    const t = q.toLowerCase();
    return events
      .filter((e) => (!status || e.status === status) &&
        (!t || [e.title, e.short_description, e.location, e.actors.map((a) => a.name).join(' '), e.event_date].join(' ').toLowerCase().includes(t)))
      .sort((a, b) => {
        const va = sort.key === 'category' ? catName(a.category_id) : String(a[sort.key] ?? '');
        const vb = sort.key === 'category' ? catName(b.category_id) : String(b[sort.key] ?? '');
        return va.localeCompare(vb) * sort.dir;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, q, status, sort]);

  const th = (key: SortKey, label: string) => (
    <th className="px-3 py-2 text-left font-medium">
      <button className="inline-flex items-center gap-1 hover:text-ink" onClick={() => setSort({ key, dir: sort.key === key ? (sort.dir === 1 ? -1 : 1) : 1 })}>
        {label}{sort.key === key && <span>{sort.dir === 1 ? '↑' : '↓'}</span>}
      </button>
    </th>
  );

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap gap-2 border-b border-sand-300 p-3">
        <input className="input max-w-xs" type="search" placeholder="Search title, actor, place, date…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <span className="ml-auto self-center text-xs text-ink-mute">{rows.length} shown {pending && '· updating…'}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-tint text-xs text-ink-mute">
            <tr>
              {th('event_date', 'Date')}
              {th('title', 'Title')}
              {th('category', 'Category')}
              <th className="px-3 py-2 text-left font-medium">Period</th>
              {th('status', 'Status')}
              {th('updated_at', 'Updated')}
              <th className="px-3 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-200 bg-white">
            {rows.map((e) => (
              <tr key={e.id} className="align-top hover:bg-tint">
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink-soft">{formatShortDate(e)}</td>
                <td className="px-3 py-2.5">
                  <div className="font-medium">{e.title}</div>
                  <div className="mt-0.5 flex flex-wrap gap-1 text-[11px] text-ink-mute">
                    <span>{VERIFICATION[e.verification_status]}</span>
                    {e.is_demo && <span className="rounded bg-olive-soft px-1 text-olive">demo</span>}
                    {e.is_featured && <span className="rounded bg-oxblood-soft px-1 text-oxblood">featured</span>}
                    <span>· {e.resources.length} source{e.resources.length === 1 ? '' : 's'}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-ink-soft">{catName(e.category_id)}</td>
                <td className="px-3 py-2.5 text-ink-soft">{periodFor(e, periods)?.name ?? '—'}</td>
                <td className="px-3 py-2.5"><span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_STYLE[e.status]}`}>{e.status}</span></td>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs text-ink-mute">{formatTimestamp(e.updated_at)}</td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap justify-end gap-1">
                    <Link className="btn-ghost !px-2 !py-1 !text-xs" href={`/admin/events/${e.id}`}>View</Link>
                    <Link className="btn-ghost !px-2 !py-1 !text-xs" href={`/admin/events/${e.id}/edit`}>Edit</Link>
                    <button className="btn-ghost !px-2 !py-1 !text-xs" disabled={pending}
                      onClick={() => start(() => setEventStatus(e.id, e.status === 'published' ? 'draft' : 'published'))}>
                      {e.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button className="btn-ghost !px-2 !py-1 !text-xs" disabled={pending} onClick={() => start(() => duplicateEvent(e.id))}>Duplicate</button>
                    {isAdmin && <ConfirmButton action={() => deleteEvent(e.id)} label="Delete" confirmLabel="Delete" className="btn-danger !px-2 !py-1 !text-xs" />}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="px-3 py-8 text-center text-ink-mute">No events found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
