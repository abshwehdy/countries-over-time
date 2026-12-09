'use client';

import { useActionState } from 'react';
import { saveContributorArabic, type CState } from '@/app/admin/contributor-actions';

type Item = { id: string; name: string; name_ar: string | null; role: string | null; role_ar: string | null; contributions: { id: string; description: string; description_ar: string | null }[] };

export default function ContributorArabicRow({ item }: { item: Item }) {
  const [state, action, pending] = useActionState<CState, FormData>(saveContributorArabic, null);
  const row = (label: string, en: string, field: React.ReactNode) => (
    <div className="grid gap-2 lg:grid-cols-2 lg:gap-6">
      <div><div className="label">{label}</div><div className="rounded-md border border-line bg-tint px-3 py-2 text-sm text-ink-soft">{en}</div></div>
      <div><div className="label lg:invisible">{label} · Arabic</div>{field}</div>
    </div>
  );
  return (
    <form action={action} className="card space-y-3 p-5">
      <input type="hidden" name="id" value={item.id} />
      {row('Name', item.name, <input aria-label={`Arabic name for ${item.name}`} name="name_ar" dir="rtl" lang="ar" defaultValue={item.name_ar ?? ''} className="input !text-[15px]" />)}
      {item.role && row('Role', item.role, <input aria-label={`Arabic role for ${item.name}`} name="role_ar" dir="rtl" lang="ar" defaultValue={item.role_ar ?? ''} className="input !text-[15px]" />)}
      {item.contributions.map((k, i) => row(`Contribution ${i + 1}`, k.description,
        <textarea key={k.id} aria-label={`Arabic for contribution ${i + 1}`} name={`k:${k.id}`} rows={2} dir="rtl" lang="ar" defaultValue={k.description_ar ?? ''} className="input !text-[15px]" />))}
      <div className="flex items-center justify-end gap-3">
        {state?.error && <span role="alert" className="text-sm text-oxblood">{state.error}</span>}
        {state?.ok && <span role="status" className="text-sm text-pine">{state.ok}</span>}
        <button disabled={pending} className="btn-ghost">{pending ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  );
}
