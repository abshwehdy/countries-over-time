'use client';

import { useActionState, useMemo, useState } from 'react';
import { saveContributor, type CState } from '@/app/admin/contributor-actions';

type Link = { platform: string; url: string };
type Contribution = { kind: 'site' | 'online' | 'offline'; description: string; description_ar: string; event_id: string; url: string; month: string };
export type ContributorInput = {
  id?: string; name: string; name_ar: string; grp: string; role: string; role_ar: string; photo_url: string | null;
  links: Link[]; consent: boolean; consent_note: string; anonymous: boolean; visible: boolean; submission_id?: string | null;
  contributions: Contribution[];
};

const KINDS: { k: Contribution['kind']; label: string }[] = [
  { k: 'site', label: 'On this site' }, { k: 'online', label: 'Elsewhere online' }, { k: 'offline', label: 'Offline' },
];
const GROUP_OPTIONS = [
  ['community', 'Community contributor'], ['team', 'Editorial team'], ['translator', 'Translator'], ['supporter', 'Supporter'], ['partner', 'Partner organisation'],
];
export const emptyContribution = (): Contribution => ({ kind: 'site', description: '', description_ar: '', event_id: '', url: '', month: '' });

export default function ContributorForm({ initial, events, platforms, notice }: {
  initial: ContributorInput; events: { id: string; label: string }[]; platforms: readonly string[]; notice?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState<CState, FormData>(saveContributor, null);
  const [v, setV] = useState(initial);
  const [preview, setPreview] = useState<string | null>(initial.photo_url);
  const [removePhoto, setRemovePhoto] = useState(false);
  const set = <K extends keyof ContributorInput>(k: K, val: ContributorInput[K]) => setV((o) => ({ ...o, [k]: val }));
  const setLink = (i: number, l: Partial<Link>) => set('links', v.links.map((x, j) => (j === i ? { ...x, ...l } : x)));
  const setK = (i: number, c: Partial<Contribution>) => set('contributions', v.contributions.map((x, j) => (j === i ? { ...x, ...c } : x)));
  const move = (i: number, d: number) => {
    const a = [...v.contributions]; const j = i + d; if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; set('contributions', a);
  };
  const payload = useMemo(() => JSON.stringify({ ...v, remove_photo: removePhoto }), [v, removePhoto]);
  const eventTitle = (id: string) => events.find((e) => e.id === id)?.label.replace(/^\S+ · /, '') ?? '';

  return (
    <form action={action} className="mt-6 flex flex-wrap items-start gap-6">
      <input type="hidden" name="payload" value={payload} />
      <div className="min-w-0 flex-[999_1_620px] space-y-5">
        {notice}

        <section className="card p-6">
          <h2 className="font-serif text-xl font-medium">Who</h2>
          <div className="mt-4 flex flex-wrap gap-6">
            <div className="flex w-36 flex-col items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {preview && !removePhoto ? <img src={preview} alt="" className="h-28 w-28 rounded-full border border-line object-cover" />
                : <span className="flex h-28 w-28 items-center justify-center rounded-full border border-dashed border-sand-300 bg-tint text-center text-xs text-ink-mute">No photo</span>}
              <label className="btn-ghost cursor-pointer !px-3 !py-1.5 !text-xs">
                {preview ? 'Replace photo' : 'Upload photo'}
                <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="sr-only"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPreview(URL.createObjectURL(f)); setRemovePhoto(false); } }} />
              </label>
              {preview && !removePhoto && <button type="button" className="text-xs text-ink-mute underline" onClick={() => setRemovePhoto(true)}>Remove photo</button>}
              <p className="text-center text-[11.5px] leading-snug text-ink-mute">Optional. Square, JPEG, PNG or WebP, up to 2 MB. Partners: their logo.</p>
            </div>
            <div className="grid min-w-0 flex-[1_1_320px] gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className="label">Name as it should appear</label>
                <input id="c-name" required maxLength={160} value={v.name} onChange={(e) => set('name', e.target.value)} className="input" />
              </div>
              <div>
                <label htmlFor="c-name-ar" className="label">Name in Arabic</label>
                <input id="c-name-ar" dir="rtl" lang="ar" maxLength={160} value={v.name_ar} onChange={(e) => set('name_ar', e.target.value)} className="input" />
              </div>
              <div>
                <label htmlFor="c-grp" className="label">Group</label>
                <select id="c-grp" value={v.grp} onChange={(e) => set('grp', e.target.value)} className="input">
                  {GROUP_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
              <div />
              <div>
                <label htmlFor="c-role" className="label">Role or short description</label>
                <input id="c-role" maxLength={200} value={v.role} onChange={(e) => set('role', e.target.value)} placeholder="e.g. Local historian, Misrata" className="input" />
              </div>
              <div>
                <label htmlFor="c-role-ar" className="label">Role in Arabic</label>
                <input id="c-role-ar" dir="rtl" lang="ar" maxLength={200} value={v.role_ar} onChange={(e) => set('role_ar', e.target.value)} className="input" />
              </div>
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-serif text-xl font-medium">Links</h2>
          <p className="mt-1 text-sm text-ink-soft">Their website and profiles. The name links to the first one; with no links the name shows without one.</p>
          <div className="mt-4 space-y-2.5">
            {v.links.map((l, i) => (
              <div key={i} className="flex flex-wrap gap-2">
                <label className="sr-only" htmlFor={`l-p-${i}`}>Platform {i + 1}</label>
                <select id={`l-p-${i}`} value={l.platform} onChange={(e) => setLink(i, { platform: e.target.value })} className="input !w-44">
                  {platforms.map((p) => <option key={p}>{p}</option>)}
                </select>
                <label className="sr-only" htmlFor={`l-u-${i}`}>Link {i + 1}</label>
                <input id={`l-u-${i}`} type="url" inputMode="url" dir="ltr" placeholder="https://" value={l.url} onChange={(e) => setLink(i, { url: e.target.value })} className="input min-w-0 flex-1" />
                <button type="button" aria-label={`Remove link ${i + 1}`} className="btn-ghost !px-3" onClick={() => set('links', v.links.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
          </div>
          {v.links.length < 12 && <button type="button" className="btn-ghost mt-3" onClick={() => set('links', [...v.links, { platform: v.links.length ? 'LinkedIn' : 'Website', url: '' }])}>+ Add link</button>}
        </section>

        <section className="card p-6">
          <h2 className="font-serif text-xl font-medium">What they did</h2>
          <p className="mt-1 text-sm text-ink-soft">One line per contribution. Offline work (archive visits, documents, interviews) needs no link. The page lists people by their most recent contribution.</p>
          <div className="mt-4 space-y-3">
            {v.contributions.map((k, i) => (
              <fieldset key={i} className="rounded-lg border border-line bg-tint/40 p-4">
                <legend className="sr-only">Contribution {i + 1}</legend>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="me-1 text-[13px] text-ink-mute">Where</span>
                  {KINDS.map((o) => (
                    <button key={o.k} type="button" aria-pressed={k.kind === o.k} onClick={() => setK(i, { kind: o.k })}
                      className={`rounded-md border px-3 py-1.5 text-[13.5px] font-medium ${k.kind === o.k ? 'border-ink bg-ink text-sand-50' : 'border-sand-300 bg-paper text-ink-soft hover:bg-tint'}`}>{o.label}</button>
                  ))}
                  <span className="ms-auto flex gap-1">
                    <button type="button" aria-label="Move up" className="btn-ghost !px-2.5 !py-1" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                    <button type="button" aria-label="Move down" className="btn-ghost !px-2.5 !py-1" onClick={() => move(i, 1)} disabled={i === v.contributions.length - 1}>↓</button>
                    <button type="button" aria-label={`Remove contribution ${i + 1}`} className="btn-ghost !px-2.5 !py-1" onClick={() => set('contributions', v.contributions.filter((_, j) => j !== i))}>✕</button>
                  </span>
                </div>
                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  <div>
                    <label htmlFor={`k-d-${i}`} className="label">What they did</label>
                    <textarea id={`k-d-${i}`} rows={2} maxLength={600} value={k.description} onChange={(e) => setK(i, { description: e.target.value })}
                      placeholder={k.kind === 'site' ? 'e.g. Corrected the date of' : k.kind === 'online' ? 'e.g. Wrote an article on the 1951 constitution' : 'e.g. Photographed family documents from the 1940s'} className="input" />
                  </div>
                  <div>
                    <label htmlFor={`k-a-${i}`} className="label">In Arabic</label>
                    <textarea id={`k-a-${i}`} rows={2} dir="rtl" lang="ar" maxLength={600} value={k.description_ar} onChange={(e) => setK(i, { description_ar: e.target.value })} className="input" />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-3">
                  <div className="min-w-0 flex-[1_1_280px]">
                    {k.kind === 'site' ? (<>
                      <label htmlFor={`k-e-${i}`} className="label">Entry</label>
                      <select id={`k-e-${i}`} value={k.event_id} onChange={(e) => setK(i, { event_id: e.target.value })} className="input">
                        <option value="">Choose an entry…</option>
                        {events.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
                      </select>
                    </>) : (<>
                      <label htmlFor={`k-u-${i}`} className="label">{k.kind === 'online' ? 'Link to their work' : 'Link (optional)'}</label>
                      <input id={`k-u-${i}`} type="url" dir="ltr" placeholder={k.kind === 'online' ? 'https://' : 'No link needed for offline work'} value={k.url} onChange={(e) => setK(i, { url: e.target.value })} className="input" />
                    </>)}
                  </div>
                  <div className="w-44">
                    <label htmlFor={`k-m-${i}`} className="label">When</label>
                    <input id={`k-m-${i}`} type="month" value={k.month} onChange={(e) => setK(i, { month: e.target.value })} className="input" />
                  </div>
                </div>
                {k.kind === 'site' && k.event_id && <p className="mt-2 text-xs text-ink-mute">Shown as: {k.description || '…'} <span className="text-oxblood">{eventTitle(k.event_id)}</span></p>}
              </fieldset>
            ))}
          </div>
          <button type="button" className="btn-ghost mt-3" onClick={() => set('contributions', [...v.contributions, emptyContribution()])}>+ Add contribution</button>
        </section>

        <section className="card p-6">
          <h2 className="font-serif text-xl font-medium">Permission</h2>
          <label className="mt-3 flex items-start gap-2.5 text-[15px]">
            <input type="checkbox" checked={v.consent} onChange={(e) => set('consent', e.target.checked)} className="mt-1 h-4 w-4 accent-ink" />
            They agreed to be listed with this name, photo and links
          </label>
          <div className="mt-3">
            <label htmlFor="c-cn" className="label">How permission was given</label>
            <input id="c-cn" maxLength={500} value={v.consent_note} onChange={(e) => set('consent_note', e.target.value)} placeholder="e.g. Email of 3 March 2026" className="input" />
          </div>
          <label className="mt-3 flex items-start gap-2.5 text-[15px]">
            <input type="checkbox" checked={v.anonymous} onChange={(e) => set('anonymous', e.target.checked)} className="mt-1 h-4 w-4 accent-ink" />
            List as anonymous (counted on the page, but no name, photo or links)
          </label>
          <label className="mt-3 flex items-start gap-2.5 text-[15px]">
            <input type="checkbox" checked={v.visible} onChange={(e) => set('visible', e.target.checked)} className="mt-1 h-4 w-4 accent-ink" />
            Show on the contributors page
          </label>
          {!v.consent && <p className="mt-3 rounded-md bg-olive-soft px-3 py-2 text-sm text-olive">Without permission, this person is saved but not shown or counted.</p>}
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
          {state?.error && <p role="alert" className="text-sm text-oxblood">{state.error}</p>}
        </div>
      </div>

      <aside className="sticky top-4 min-w-0 flex-[1_1_320px] space-y-3">
        <p className="eyebrow">Preview on the page</p>
        <article className="card flex gap-4 p-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview && !removePhoto ? <img src={preview} alt="" className="h-14 w-14 shrink-0 rounded-full border border-line object-cover" />
            : <span className="h-14 w-14 shrink-0 rounded-full border border-sand-300 bg-tint" />}
          <div className="min-w-0">
            <p className="font-semibold">
              <span className={v.links[0]?.url ? 'border-b border-sand-300' : ''}>{v.name || 'Name'}</span>
              {v.links[0]?.url && <span className="ms-1 text-xs font-normal text-ink-mute">↗</span>}
            </p>
            {v.role && <p className="text-[13.5px] text-ink-soft">{v.role}</p>}
            <ul className="mt-2 list-disc space-y-1 ps-5 text-[14px] text-ink-soft">
              {v.contributions.filter((k) => k.description).map((k, i) => (
                <li key={i}>{k.description}{k.kind === 'site' && k.event_id && <> <span className="text-oxblood underline">{eventTitle(k.event_id)}</span></>}
                  {k.kind === 'online' && k.url && <span className="text-oxblood"> ↗</span>}
                  {k.kind === 'offline' && <span className="ms-1.5 rounded-full bg-cream px-2 text-[11.5px] font-medium">Offline work</span>}</li>
              ))}
            </ul>
            {v.links.filter((l) => l.url).length > 0 && <p className="mt-2 flex flex-wrap gap-3 text-[13px] text-oxblood">{v.links.filter((l) => l.url).map((l, i) => <span key={i}>{l.platform}</span>)}</p>}
          </div>
        </article>
        {(!v.consent || v.anonymous || !v.visible) && <p className="text-xs text-ink-mute">Not shown on the page: {!v.consent ? 'no permission recorded' : v.anonymous ? 'listed as anonymous' : 'hidden'}.</p>}
      </aside>
    </form>
  );
}
