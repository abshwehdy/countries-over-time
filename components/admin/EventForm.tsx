'use client';

import { useActionState, useMemo, useState } from 'react';
import type { Actor, Category, Period, Resource, TimelineEvent } from '@/lib/types';
import { DATE_PRECISIONS, RESOURCE_TYPES } from '@/lib/types';
import { formatTimestamp } from '@/lib/dates';
import { saveEvent, type ActionState } from '@/app/admin/actions';
import EventModal from '@/components/public/EventModal';

type Draft = {
  id: string; title: string; event_date: string; date_precision: TimelineEvent['date_precision']; date_label: string;
  short_description: string; full_description: string; contested_notes: string;
  period_id: string; category_id: string; location: string; tags: string[]; actors: string[];
  resources: (Omit<Resource, 'publisher' | 'publication_date'> & { publisher: string; publication_date: string })[];
  image_url: string; image_caption: string; image_attribution: string;
  verification_status: TimelineEvent['verification_status']; is_demo: boolean; is_featured: boolean;
  status: TimelineEvent['status']; editorial_notes: string; source_notes: string;
};

export default function EventForm({ event, notes, periods, categories, knownActors, saved }: {
  event?: TimelineEvent; notes?: { notes: string | null; source_notes: string | null };
  periods: Period[]; categories: Category[]; knownActors: Actor[]; saved?: string;
}) {
  const [d, setD] = useState<Draft>(() => ({
    id: event?.id ?? '',
    title: event?.title ?? '',
    event_date: event?.event_date ?? '',
    date_precision: event?.date_precision ?? 'exact',
    date_label: event?.date_label ?? '',
    short_description: event?.short_description ?? '',
    full_description: event?.full_description ?? '',
    contested_notes: event?.contested_notes ?? '',
    period_id: event?.period_id ?? '',
    category_id: event?.category_id ?? '',
    location: event?.location ?? '',
    tags: event?.tags ?? [],
    actors: event?.actors.map((a) => a.name) ?? [],
    resources: (event?.resources ?? []).map((r) => ({ title: r.title, url: r.url, resource_type: r.resource_type, publisher: r.publisher ?? '', publication_date: r.publication_date ?? '' })),
    image_url: event?.image_url ?? '',
    image_caption: event?.image_caption ?? '',
    image_attribution: event?.image_attribution ?? '',
    verification_status: event?.verification_status ?? 'needs_review',
    is_demo: event?.is_demo ?? false,
    is_featured: event?.is_featured ?? false,
    status: event?.status ?? 'draft',
    editorial_notes: notes?.notes ?? '',
    source_notes: notes?.source_notes ?? '',
  }));
  const [state, action, pending] = useActionState<ActionState, FormData>(saveEvent, null);
  const [actorInput, setActorInput] = useState('');
  const [tagInput, setTagInput] = useState(d.tags.join(', '));
  const [preview, setPreview] = useState(false);
  const [localImage, setLocalImage] = useState<string | null>(null);
  const fe = state?.fieldErrors ?? {};
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  // Accept "1951", "1951-12" or full dates and normalise to YYYY-MM-DD.
  const normaliseDate = (v: string) => {
    if (/^\d{4}$/.test(v)) return `${v}-01-01`;
    if (/^\d{4}-\d{2}$/.test(v)) return `${v}-01`;
    return v;
  };
  const onDate = (v: string) => {
    setD((p) => {
      const next = { ...p, event_date: v };
      const y = Number(v.slice(0, 4));
      if (!p.period_id && y > 0) {
        const match = periods.find((pp) => y >= pp.start_year && y < (pp.end_year ?? 99999));
        if (match) next.period_id = match.id;
      }
      return next;
    });
  };

  const addActor = (name: string) => {
    const n = name.trim();
    if (n && !d.actors.some((a) => a.toLowerCase() === n.toLowerCase())) set('actors', [...d.actors, n]);
    setActorInput('');
  };

  const payload = useMemo(() => JSON.stringify({ ...d, event_date: normaliseDate(d.event_date), tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean) }), [d, tagInput]);

  const previewEvent: TimelineEvent = {
    ...d,
    id: d.id || 'preview',
    event_date: normaliseDate(d.event_date) || '2000-01-01',
    date_label: d.date_label || null,
    short_description: d.short_description || null,
    full_description: d.full_description || null,
    contested_notes: d.contested_notes || null,
    period_id: d.period_id || null,
    category_id: d.category_id || null,
    location: d.location || null,
    tags: tagInput.split(',').map((t) => t.trim()).filter(Boolean),
    image_url: localImage ?? (d.image_url || null),
    image_caption: d.image_caption || null,
    image_attribution: d.image_attribution || null,
    created_at: event?.created_at ?? new Date().toISOString(),
    updated_at: new Date().toISOString(),
    actors: d.actors.map((name, i) => ({ id: `a${i}`, name })),
    resources: d.resources.map((r) => ({ ...r, publisher: r.publisher || null, publication_date: r.publication_date || null })),
  };

  const err = (k: string) => fe[k] && <p className="mt-1 text-xs text-oxblood">{fe[k]}</p>;

  return (
    <form action={action} className="space-y-8" encType="multipart/form-data">
      <input type="hidden" name="payload" value={payload} />

      {saved && !state && (
        <p className="rounded-md bg-pine-soft px-3 py-2 text-sm text-pine" role="status">
          Saved{saved === 'published' ? ' and published – the public timeline has been updated.' : ' as ' + saved + '.'}
        </p>
      )}
      {state?.error && <p className="rounded-md bg-oxblood-soft px-3 py-2 text-sm text-oxblood" role="alert">{state.error}</p>}

      <Section title="Basic information">
        <div className="md:col-span-2">
          <label className="label" htmlFor="title">Event title *</label>
          <input id="title" className="input" required maxLength={200} value={d.title} onChange={(e) => set('title', e.target.value)} />
          {err('title')}
        </div>
        <div>
          <label className="label" htmlFor="date">Event date * <span className="font-normal text-ink-mute">(YYYY, YYYY-MM or YYYY-MM-DD)</span></label>
          <input id="date" className="input tabular-nums" required placeholder="1951-12-24" value={d.event_date} onChange={(e) => onDate(e.target.value)} />
          {err('event_date')}
        </div>
        <div>
          <label className="label" htmlFor="precision">Date precision</label>
          <select id="precision" className="input" value={d.date_precision} onChange={(e) => set('date_precision', e.target.value as Draft['date_precision'])}>
            {DATE_PRECISIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="date_label">Custom date label <span className="font-normal text-ink-mute">(optional – e.g. “Night of 10–11 September 2023”, “Mid-August 1551”)</span></label>
          <input id="date_label" className="input" maxLength={80} value={d.date_label} onChange={(e) => set('date_label', e.target.value)} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="short">Short description <span className="font-normal text-ink-mute">({d.short_description.length}/600)</span></label>
          <textarea id="short" className="input" rows={3} maxLength={600} value={d.short_description} onChange={(e) => set('short_description', e.target.value)} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="full">Detailed description <span className="font-normal text-ink-mute">(blank line = new paragraph)</span></label>
          <textarea id="full" className="input" rows={7} value={d.full_description} onChange={(e) => set('full_description', e.target.value)} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="contested">Disputed points & differing interpretations <span className="font-normal text-ink-mute">(shown publicly in a separate box)</span></label>
          <textarea id="contested" className="input" rows={3} value={d.contested_notes} onChange={(e) => set('contested_notes', e.target.value)} />
        </div>
      </Section>

      <Section title="Historical context">
        <div>
          <label className="label" htmlFor="period">Historical period</label>
          <select id="period" className="input" value={d.period_id} onChange={(e) => set('period_id', e.target.value)}>
            <option value="">— infer from date —</option>
            {periods.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.start_year}–{p.end_year ?? 'present'})</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="category">Event category</label>
          <select id="category" className="input" value={d.category_id} onChange={(e) => set('category_id', e.target.value)}>
            <option value="">— none —</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="actor">Main actors <span className="font-normal text-ink-mute">(people, institutions, groups – press Enter to add)</span></label>
          <div className="flex flex-wrap gap-1.5 rounded-md border border-sand-300 bg-paper p-2">
            {d.actors.map((a) => (
              <span key={a} className="inline-flex items-center gap-1 rounded bg-sand-200 px-2 py-0.5 text-sm">
                {a}
                <button type="button" aria-label={`Remove ${a}`} className="text-ink-mute hover:text-oxblood" onClick={() => set('actors', d.actors.filter((x) => x !== a))}>×</button>
              </span>
            ))}
            <input id="actor" list="known-actors" className="min-w-[12rem] flex-1 px-1 text-sm outline-none" value={actorInput}
              onChange={(e) => setActorInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addActor(actorInput); } }}
              onBlur={() => actorInput && addActor(actorInput)} placeholder="Add actor…" />
            <datalist id="known-actors">{knownActors.map((a) => <option key={a.id} value={a.name} />)}</datalist>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="location">Location</label>
          <input id="location" className="input" value={d.location} onChange={(e) => set('location', e.target.value)} placeholder="City or region" />
        </div>
        <div>
          <label className="label" htmlFor="tags">Keywords / tags <span className="font-normal text-ink-mute">(comma separated)</span></label>
          <input id="tags" className="input" value={tagInput} onChange={(e) => setTagInput(e.target.value)} />
        </div>
      </Section>

      <Section title="References and resources" aside={<button type="button" className="btn-ghost" onClick={() => set('resources', [...d.resources, { title: '', url: '', resource_type: 'academic', publisher: '', publication_date: '' }])}>+ Add resource</button>}>
        <div className="space-y-3 md:col-span-2">
          {d.resources.length === 0 && <p className="text-sm text-ink-mute">No resources yet. Significant claims should be supported by at least one reference.</p>}
          {d.resources.map((r, i) => {
            const upd = (patch: Partial<Draft['resources'][number]>) => set('resources', d.resources.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="grid gap-2 rounded-md border border-sand-300 bg-paper p-3 md:grid-cols-12">
                <div className="md:col-span-5">
                  <label className="label">Resource title</label>
                  <input className="input" value={r.title} onChange={(e) => upd({ title: e.target.value })} />
                  {err(`resources.${i}.title`)}
                </div>
                <div className="md:col-span-7">
                  <label className="label">URL</label>
                  <input className="input" type="url" placeholder="https://" value={r.url} onChange={(e) => upd({ url: e.target.value })} />
                  {err(`resources.${i}.url`)}
                </div>
                <div className="md:col-span-3">
                  <label className="label">Type</label>
                  <select className="input" value={r.resource_type} onChange={(e) => upd({ resource_type: e.target.value as Resource['resource_type'] })}>
                    {RESOURCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="md:col-span-4">
                  <label className="label">Publisher / source</label>
                  <input className="input" value={r.publisher} onChange={(e) => upd({ publisher: e.target.value })} />
                </div>
                <div className="md:col-span-3">
                  <label className="label">Publication date</label>
                  <input className="input" type="date" value={r.publication_date} onChange={(e) => upd({ publication_date: e.target.value })} />
                </div>
                <div className="flex items-end justify-end gap-1 md:col-span-2">
                  <button type="button" className="btn-ghost !px-2" disabled={i === 0} aria-label="Move up" onClick={() => { const a = [...d.resources]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('resources', a); }}>↑</button>
                  <button type="button" className="btn-danger !px-2" onClick={() => set('resources', d.resources.filter((_, j) => j !== i))}>Remove</button>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Media">
        <div>
          <label className="label" htmlFor="image_file">Upload image <span className="font-normal text-ink-mute">(JPEG/PNG/WebP, max 5 MB)</span></label>
          <input id="image_file" name="image_file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="input"
            onChange={(e) => { const f = e.target.files?.[0]; setLocalImage(f ? URL.createObjectURL(f) : null); }} />
        </div>
        <div>
          <label className="label" htmlFor="image_url">…or external image URL</label>
          <input id="image_url" className="input" type="url" placeholder="https://" value={d.image_url} onChange={(e) => set('image_url', e.target.value)} />
          {err('image_url')}
        </div>
        <div>
          <label className="label" htmlFor="caption">Image caption</label>
          <input id="caption" className="input" value={d.image_caption} onChange={(e) => set('image_caption', e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="attr">Image source & attribution</label>
          <input id="attr" className="input" value={d.image_attribution} onChange={(e) => set('image_attribution', e.target.value)} placeholder="Photographer / archive, licence" />
        </div>
        {(localImage || d.image_url) && (
          <div className="md:col-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={localImage ?? d.image_url} alt="" className="max-h-48 rounded border border-sand-300" />
            {d.image_url && !localImage && <button type="button" className="mt-2 text-xs text-oxblood underline" onClick={() => set('image_url', '')}>Remove image</button>}
          </div>
        )}
      </Section>

      <Section title="Editorial (internal – never shown publicly)">
        <div>
          <label className="label" htmlFor="verif">Verification status</label>
          <select id="verif" className="input" value={d.verification_status} onChange={(e) => set('verification_status', e.target.value as Draft['verification_status'])}>
            <option value="verified">Verified – checked against references</option>
            <option value="needs_review">Needs review</option>
            <option value="placeholder">Placeholder – not historical content</option>
          </select>
        </div>
        <div className="flex flex-col justify-end gap-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={d.is_featured} onChange={(e) => set('is_featured', e.target.checked)} /> Feature on homepage</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={d.is_demo} onChange={(e) => set('is_demo', e.target.checked)} /> Demonstration entry</label>
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="notes">Editorial notes</label>
          <textarea id="notes" className="input" rows={3} value={d.editorial_notes} onChange={(e) => set('editorial_notes', e.target.value)} placeholder="Open questions, verification log, reviewer comments…" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="source_notes">Source information</label>
          <textarea id="source_notes" className="input" rows={3} value={d.source_notes} onChange={(e) => set('source_notes', e.target.value)} placeholder="Archival references, interviews, how information was obtained…" />
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand-300 bg-sand-100/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-lg sm:border">
        <div className="flex items-center gap-3 text-xs text-ink-mute">
          <label className="flex items-center gap-2">
            Status
            <select className="input !w-auto !py-1" value={d.status} onChange={(e) => set('status', e.target.value as Draft['status'])}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          {event && <span>Last updated {formatTimestamp(event.updated_at)}</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => setPreview(true)}>Preview</button>
          <button className="btn-ghost" name="intent" value="draft" disabled={pending}>Save as draft</button>
          <button className="btn-ghost" name="intent" value="save" disabled={pending}>Save ({d.status})</button>
          <button className="btn-primary" name="intent" value="publish" disabled={pending}>{pending ? 'Saving…' : 'Publish'}</button>
        </div>
      </div>

      {preview && <EventModal event={previewEvent} periods={periods} categories={categories} onClose={() => setPreview(false)} showPermalink={false} />}
    </form>
  );
}

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl font-medium">{title}</h2>
        {aside}
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}
