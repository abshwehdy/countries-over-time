'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import type { ActionState } from '@/app/admin/actions';
import { bulkDeleteActors, bulkSaveActors } from '@/app/admin/actions';
import ReferenceEditor from './ReferenceEditor';

type Actor = { id: string; name: string; description: string | null };
type Edit = { name: string; description: string };

/**
 * The actors list: edit any number of rows and save them together, or tick
 * rows and delete them together. Adding a new actor stays a one-row form.
 */
export default function ActorsManager({ actors, usage, save }: {
  actors: Actor[]; usage: Record<string, number>; save: (s: ActionState, f: FormData) => Promise<ActionState>;
}) {
  const [q, setQ] = useState('');
  const [use, setUse] = useState<'' | 'used' | 'unused'>('');
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const allBox = useRef<HTMLInputElement>(null);

  // Drop edits and selections for actors that no longer exist; drop edits that now match what was saved.
  useEffect(() => {
    const byId = new Map(actors.map((a) => [a.id, a]));
    setSelected((s) => new Set([...s].filter((id) => byId.has(id))));
    setEdits((e) => Object.fromEntries(Object.entries(e).filter(([id, v]) => {
      const a = byId.get(id);
      return a && (v.name !== a.name || v.description !== (a.description ?? ''));
    })));
  }, [actors]);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return actors.filter((a) => (!t || `${a.name} ${a.description ?? ''}`.toLowerCase().includes(t))
      && (!use || (use === 'used' ? (usage[a.id] ?? 0) > 0 : !(usage[a.id] ?? 0))));
  }, [actors, q, use, usage]);

  const shownSelected = rows.filter((a) => selected.has(a.id)).length;
  const allShown = rows.length > 0 && shownSelected === rows.length;
  useEffect(() => { if (allBox.current) allBox.current.indeterminate = shownSelected > 0 && !allShown; }, [shownSelected, allShown]);
  const changed = Object.keys(edits);
  const plural = (n: number) => `${n} actor${n === 1 ? '' : 's'}`;
  const val = (a: Actor): Edit => edits[a.id] ?? { name: a.name, description: a.description ?? '' };
  const edit = (a: Actor, patch: Partial<Edit>) => setEdits((e) => {
    const next = { ...val(a), ...patch };
    const copy = { ...e };
    if (next.name === a.name && next.description === (a.description ?? '')) delete copy[a.id]; else copy[a.id] = next;
    return copy;
  });
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setSelected((s) => { const n = new Set(s); rows.forEach((a) => (allShown ? n.delete(a.id) : n.add(a.id))); return n; });

  const saveAll = () => start(async () => {
    setMsg(null);
    try {
      const r = await bulkSaveActors(changed.map((id) => ({ id, ...edits[id] })));
      setErrors(r.errors);
      const failed = Object.keys(r.errors).length;
      setMsg(failed ? { error: `${plural(r.saved)} saved. ${plural(failed)} not saved: see the rows marked in red.` } : { ok: `${plural(r.saved)} saved.` });
    } catch (e: any) { setMsg({ error: e?.message ?? 'Something went wrong.' }); }
  });
  const deleteAll = () => start(async () => {
    setMsg(null);
    try {
      const r = await bulkDeleteActors([...selected]);
      setSelected(new Set()); setConfirmDelete(false);
      setMsg({ ok: `${plural(r.deleted)} deleted.` });
    } catch (e: any) { setMsg({ error: e?.message ?? 'Something went wrong.' }); }
  });
  const usedSelected = [...selected].reduce((n, id) => n + (usage[id] ?? 0), 0);

  return (
    <div className="space-y-4">
      <ReferenceEditor items={[]} save={save} remove={async () => {}} newLabel="Add an actor" hideEmpty
        fields={[{ name: 'name', label: 'Name', required: true, span: 4 }, { name: 'description', label: 'Description (optional)', span: 8 }]} />

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-sand-300 p-3">
          <input type="search" className="input max-w-xs" placeholder="Search names and descriptions…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search actors" />
          <select className="input w-64" value={use} onChange={(e) => setUse(e.target.value as typeof use)} aria-label="Usage">
            <option value="">All actors ({actors.length})</option>
            <option value="used">Linked to events ({actors.filter((a) => (usage[a.id] ?? 0) > 0).length})</option>
            <option value="unused">Not linked to any event ({actors.filter((a) => !(usage[a.id] ?? 0)).length})</option>
          </select>
          <span className="ms-auto text-xs text-ink-mute">{rows.length} shown {pending && '· working…'}</span>
        </div>

        {(selected.size > 0 || changed.length > 0 || msg) && (
          <div role="region" aria-label="Bulk actions" className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-sand-300 bg-ink px-3 py-2 text-sm text-sand-50">
            {changed.length > 0 && (<>
              <span className="font-medium">{plural(changed.length)} edited</span>
              <button className="rounded bg-sand-50 px-2.5 py-1 text-xs font-medium text-ink hover:bg-white disabled:opacity-50" disabled={pending} onClick={saveAll}>Save all changes</button>
              <button className="rounded px-2 py-1 text-xs underline" disabled={pending} onClick={() => { setEdits({}); setErrors({}); }}>Undo changes</button>
            </>)}
            {changed.length > 0 && selected.size > 0 && <span aria-hidden="true" className="mx-1 h-4 w-px bg-sand-50/30" />}
            {selected.size > 0 && (<>
              <span className="font-medium">{plural(selected.size)} selected</span>
              {selected.size > shownSelected && <span className="text-xs opacity-75">({selected.size - shownSelected} hidden by the search or filter)</span>}
              {confirmDelete ? (
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-xs">Delete {plural(selected.size)}{usedSelected ? `, removing them from ${usedSelected} event link${usedSelected === 1 ? '' : 's'}` : ''}?</span>
                  <button className="rounded bg-oxblood px-2.5 py-1 text-xs font-medium text-paper hover:bg-oxblood/90 disabled:opacity-50" disabled={pending} onClick={deleteAll}>Yes, delete</button>
                  <button className="rounded px-2 py-1 text-xs underline" onClick={() => setConfirmDelete(false)}>Cancel</button>
                </span>
              ) : (
                <button className="rounded border border-sand-50/40 px-2.5 py-1 text-xs font-medium hover:bg-white/10 disabled:opacity-50" disabled={pending} onClick={() => setConfirmDelete(true)}>Delete…</button>
              )}
              <button className="text-xs underline" onClick={() => { setSelected(new Set()); setConfirmDelete(false); }}>Clear selection</button>
            </>)}
            {msg && <span role={msg.error ? 'alert' : 'status'} className="ms-auto text-xs">{msg.error ?? msg.ok} <button className="ms-1 underline" onClick={() => setMsg(null)}>Dismiss</button></span>}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-tint text-xs text-ink-mute">
              <tr>
                <th className="w-8 px-3 py-2"><input ref={allBox} type="checkbox" aria-label="Select all shown actors" checked={allShown} onChange={toggleAll} className="h-4 w-4 accent-ink" /></th>
                <th className="w-[32%] px-3 py-2 text-start font-medium">Name</th>
                <th className="px-3 py-2 text-start font-medium">Description</th>
                <th className="w-20 px-3 py-2 text-end font-medium">Events</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-200 bg-paper">
              {rows.map((a) => {
                const v = val(a);
                const dirty = !!edits[a.id];
                return (
                  <tr key={a.id} className={`align-top ${selected.has(a.id) ? 'bg-tint' : ''} ${dirty ? 'bg-olive-soft/40' : ''}`}>
                    <td className="px-3 py-2.5"><input type="checkbox" aria-label={`Select ${a.name}`} checked={selected.has(a.id)} onChange={() => toggle(a.id)} className="mt-2 h-4 w-4 accent-ink" /></td>
                    <td className="px-3 py-2">
                      <input aria-label={`Name of ${a.name}`} className={`input ${errors[a.id] ? '!border-oxblood' : ''}`} value={v.name} maxLength={200} onChange={(e) => edit(a, { name: e.target.value })} />
                      {errors[a.id] && <p className="mt-1 text-xs text-oxblood">{errors[a.id]}</p>}
                    </td>
                    <td className="px-3 py-2">
                      <textarea aria-label={`Description of ${a.name}`} rows={1} className="input" style={{ fieldSizing: 'content' } as React.CSSProperties} value={v.description} maxLength={2000} onChange={(e) => edit(a, { description: e.target.value })} />
                    </td>
                    <td className="px-3 py-2.5 text-end tabular-nums text-ink-soft">{usage[a.id] ?? 0}</td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={4} className="px-3 py-8 text-center text-ink-mute">No actors found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
