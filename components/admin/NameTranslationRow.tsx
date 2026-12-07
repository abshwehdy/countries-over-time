'use client';

import { useActionState } from 'react';
import { saveNameTranslation, type TrState } from '@/app/admin/translation-actions';

export default function NameTranslationRow({ kind, item }: { kind: string; item: { id: string; name: string; description?: string | null; name_ar?: string | null; description_ar?: string | null } }) {
  const [state, action, pending] = useActionState<TrState, FormData>(saveNameTranslation, null);
  return (
    <form action={action} className="grid gap-3 p-4 lg:grid-cols-2 lg:gap-6">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={item.id} />
      <div>
        <div className="font-medium text-ink">{item.name}</div>
        {item.description && <p className="mt-1 line-clamp-3 text-sm text-ink-mute">{item.description}</p>}
      </div>
      <div className="space-y-2">
        <input name="name_ar" dir="rtl" lang="ar" defaultValue={item.name_ar ?? ''} placeholder="الاسم بالعربية" aria-label={`Arabic name for ${item.name}`} className="input !text-[16px]" />
        {item.description && <textarea name="description_ar" dir="rtl" lang="ar" rows={2} defaultValue={item.description_ar ?? ''} placeholder="الوصف بالعربية" aria-label={`Arabic description for ${item.name}`} className="input !text-[15px]" />}
        <div className="flex items-center justify-end gap-3">
          {state?.error && <span role="alert" className="text-sm text-oxblood">{state.error}</span>}
          {state?.ok && <span role="status" className="text-sm text-pine">{state.ok}</span>}
          <button disabled={pending} className="btn-ghost !py-1 !text-xs">{pending ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
    </form>
  );
}
