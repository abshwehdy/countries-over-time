'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRefreshOnReturn } from './useRefreshOnReturn';
import type { Category, Period, TimelineEvent } from '@/lib/types';
import { VERIFICATION } from '@/lib/types';
import { formatShortDate, formatTimestamp, periodFor } from '@/lib/dates';
import { bulkDeleteEvents, bulkSetEventStatus, deleteEvent, duplicateEvent, setEventStatus } from '@/app/admin/actions';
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
  const refresh = useRefreshOnReturn(); // fresh data when coming back from an edit tab or changing a filter
  const [verif, setVerif] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'event_date', dir: -1 });
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const allBox = useRef<HTMLInputElement>(null);
  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? '—';

  const rows = useMemo(() => {
    const t = q.toLowerCase();
    return events
      .filter((e) => (!status || e.status === status) && (!verif || e.verification_status === verif) &&
        (!t || [e.title, e.short_description, e.location, e.actors.map((a) => a.name).join(' '), e.event_date].join(' ').toLowerCase().includes(t)))
      .sort((a, b) => {
        const va = sort.key === 'category' ? catName(a.category_id) : String(a[sort.key] ?? '');
        const vb = sort.key === 'category' ? catName(b.category_id) : String(b[sort.key] ?? '');
        return va.localeCompare(vb) * sort.dir;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, q, status, verif, sort]);

  // Forget selected events that no longer exist (e.g. after a delete).
  useEffect(() => {
    setSelected((s) => { const ids = new Set(events.map((e) => e.id)); const n = new Set([...s].filter((id) => ids.has(id))); return n.size === s.size ? s : n; });
  }, [events]);

  const shownSelected = rows.filter((e) => selected.has(e.id)).length;
  const allShown = rows.length > 0 && shownSelected === rows.length;
  useEffect(() => { if (allBox.current) allBox.current.indeterminate = shownSelected > 0 && !allShown; }, [shownSelected, allShown]);
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setSelected((s) => {
    const n = new Set(s);
    if (allShown) rows.forEach((e) => n.delete(e.id)); else rows.forEach((e) => n.add(e.id));
    return n;
  });
  const ids = [...selected];
  const plural = (n: number) => `${n} event${n === 1 ? '' : 's'}`;
  const run = (fn: () => Promise<string>) => start(async () => {
    setMsg(null);
    try { setMsg({ ok: await fn() }); setConfirmDelete(false); } catch (e: any) { setMsg({ error: e?.message ?? 'Something went wrong.' }); }
  });
  const setAll = (status: 'draft' | 'published' | 'archived', verb: string) =>
    run(async () => { const r = await bulkSetEventStatus(ids, status); return `${plural(r.changed)} ${verb}.`; });
  const deleteAll = () => run(async () => { const r = await bulkDeleteEvents(ids); setSelected(new Set()); return `${plural(r.deleted)} deleted.`; });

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
        <select className="input w-40" value={status} onChange={(e) => { setStatus(e.target.value); refresh(); }}>
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select className="input w-48" aria-label="Verification" value={verif} onChange={(e) => { setVerif(e.target.value); refresh(); }}>
          <option value="">Any verification</option>
          <option value="needs_review">Needs review ({events.filter((e) => e.verification_status === 'needs_review').length})</option>
          <option value="verified">Verified ({events.filter((e) => e.verification_status === 'verified').length})</option>
          <option value="placeholder">Placeholder ({events.filter((e) => e.verification_status === 'placeholder').length})</option>
        </select>
        <span className="ml-auto self-center text-xs text-ink-mute">{rows.length} shown {pending && '· updating…'}</span>
      </div>
      {(selected.size > 0 || msg) && (
        <div role="region" aria-label="Selected events" className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-sand-300 bg-ink px-3 py-2 text-sm text-sand-50">
          {selected.size > 0 ? (<>
            <span className="me-1 font-medium">{plural(selected.size)} selected</span>
            {selected.size > shownSelected && <span className="text-xs opacity-75">({selected.size - shownSelected} hidden by the search or filter)</span>}
            <button className="rounded bg-sand-50 px-2.5 py-1 text-xs font-medium text-ink hover:bg-white disabled:opacity-50" disabled={pending} onClick={() => setAll('published', 'published')}>Publish</button>
            <button className="rounded bg-sand-50 px-2.5 py-1 text-xs font-medium text-ink hover:bg-white disabled:opacity-50" disabled={pending} onClick={() => setAll('draft', 'moved to draft')}>Move to draft</button>
            <button className="rounded bg-sand-50 px-2.5 py-1 text-xs font-medium text-ink hover:bg-white disabled:opacity-50" disabled={pending} onClick={() => setAll('archived', 'archived')}>Archive</button>
            {isAdmin && (confirmDelete ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="text-xs">Delete {plural(selected.size)} for good?</span>
                <button className="rounded bg-oxblood px-2.5 py-1 text-xs font-medium text-paper hover:bg-oxblood/90 disabled:opacity-50" disabled={pending} onClick={deleteAll}>Yes, delete</button>
                <button className="rounded px-2 py-1 text-xs underline" onClick={() => setConfirmDelete(false)}>Cancel</button>
              </span>
            ) : (
              <button className="rounded border border-sand-50/40 px-2.5 py-1 text-xs font-medium hover:bg-white/10 disabled:opacity-50" disabled={pending} onClick={() => setConfirmDelete(true)}>Delete…</button>
            ))}
            <button className="ms-auto text-xs underline" onClick={() => { setSelected(new Set()); setConfirmDelete(false); }}>Clear selection</button>
          </>) : <span className="me-auto" />}
          {msg && <span role={msg.error ? 'alert' : 'status'} className={`text-xs ${msg.error ? 'text-oxblood-soft' : ''}`}>{msg.error ?? msg.ok}{!selected.size && <button className="ms-2 underline" onClick={() => setMsg(null)}>Dismiss</button>}</span>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-tint text-xs text-ink-mute">
            <tr>
              <th className="w-8 px-3 py-2"><input ref={allBox} type="checkbox" aria-label="Select all shown events" checked={allShown} onChange={toggleAll} className="h-4 w-4 accent-ink" /></th>
              {th('event_date', 'Date')}
              {th('title', 'Title')}
              {th('category', 'Category')}
              <th className="px-3 py-2 text-left font-medium">Period</th>
              {th('status', 'Status')}
              {th('updated_at', 'Updated')}
              <th className="px-3 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-200 bg-paper">
            {rows.map((e) => (
              <tr key={e.id} className={`align-top hover:bg-tint ${selected.has(e.id) ? 'bg-tint' : ''}`}>
                <td className="px-3 py-2.5"><input type="checkbox" aria-label={`Select ${e.title}`} checked={selected.has(e.id)} onChange={() => toggle(e.id)} className="h-4 w-4 accent-ink" /></td>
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
                    <Link className="btn-ghost !px-2 !py-1 !text-xs" href={`/admin/events/${e.id}`} target="_blank" rel="noopener" title="Opens in a new tab">View<span className="sr-only"> (opens in a new tab)</span></Link>
                    <Link className="btn-ghost !px-2 !py-1 !text-xs" href={`/admin/events/${e.id}/edit`} target="_blank" rel="noopener" title="Opens in a new tab">Edit<span className="sr-only"> (opens in a new tab)</span></Link>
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
            {rows.length === 0 && <tr><td colSpan={8} className="px-3 py-8 text-center text-ink-mute">No events found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
