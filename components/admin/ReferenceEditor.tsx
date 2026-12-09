'use client';

import { useActionState, useEffect, useRef } from 'react';
import type { ActionState } from '@/app/admin/actions';
import ConfirmButton from './ConfirmButton';

export type Field = { name: string; label: string; type?: 'text' | 'number' | 'color' | 'textarea'; required?: boolean; placeholder?: string; span?: number };
type Item = Record<string, any> & { id: string };

export default function ReferenceEditor({ items, fields, save, remove, usage, canEdit = true, newLabel, hideEmpty }: {
  items: Item[]; fields: Field[];
  save: (s: ActionState, f: FormData) => Promise<ActionState>;
  remove: (id: string) => Promise<void>;
  usage?: Record<string, number>; canEdit?: boolean; newLabel: string; hideEmpty?: boolean;
}) {
  return (
    <div className="space-y-3">
      {canEdit && (
        <div className="card border-dashed p-4">
          <h2 className="eyebrow mb-3">{newLabel}</h2>
          <RowForm fields={fields} save={save} reset />
        </div>
      )}
      {items.map((item) => (
        <div key={item.id} className="card p-4">
          <RowForm fields={fields} save={save} item={item} disabled={!canEdit}
            extra={
              <div className="flex items-center gap-2">
                {usage && <span className="text-xs text-ink-mute">{usage[item.id] ?? 0} event{usage[item.id] === 1 ? '' : 's'}</span>}
                {canEdit && <ConfirmButton action={() => remove(item.id)} label="Delete" confirmLabel="Delete" className="btn-danger !py-1.5" />}
              </div>
            } />
        </div>
      ))}
      {items.length === 0 && !hideEmpty && <p className="text-sm text-ink-mute">Nothing here yet.</p>}
    </div>
  );
}

function RowForm({ fields, save, item, reset, extra, disabled }: {
  fields: Field[]; save: (s: ActionState, f: FormData) => Promise<ActionState>; item?: Item; reset?: boolean; extra?: React.ReactNode; disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(save, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && reset) ref.current?.reset(); }, [state, reset]);
  return (
    <form ref={ref} action={action}>
      <input type="hidden" name="id" value={item?.id ?? ''} />
      <fieldset disabled={disabled} className="grid gap-3 md:grid-cols-12">
        {fields.map((f) => (
          <div key={f.name} className={`md:col-span-${f.span ?? 3}`}>
            <label className="label">{f.label}</label>
            {f.type === 'textarea' ? (
              <textarea name={f.name} className="input" rows={2} defaultValue={item?.[f.name] ?? ''} placeholder={f.placeholder} />
            ) : f.type === 'color' ? (
              <div className="flex gap-2">
                <input name={f.name} className="input font-mono" defaultValue={item?.[f.name] ?? ''} placeholder="#7a2e2a" pattern="#[0-9a-fA-F]{6}" />
                {item?.[f.name] && <span className="h-9 w-9 shrink-0 rounded border border-sand-300" style={{ background: item[f.name] }} />}
              </div>
            ) : (
              <input name={f.name} type={f.type ?? 'text'} className="input" required={f.required} defaultValue={item?.[f.name] ?? ''} placeholder={f.placeholder} />
            )}
          </div>
        ))}
      </fieldset>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs">
          {state?.error && <span className="text-oxblood">{state.error}</span>}
          {state?.ok && <span className="text-pine">Saved.</span>}
        </div>
        <div className="flex items-center gap-2">
          {extra}
          {!disabled && <button className="btn-primary !py-1.5" disabled={pending}>{pending ? 'Saving…' : item ? 'Save' : 'Add'}</button>}
        </div>
      </div>
    </form>
  );
}
