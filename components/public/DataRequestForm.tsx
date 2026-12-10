'use client';

import { SITE } from '@/site.config';
import Link from 'next/link';
import { useActionState } from 'react';
import { requestData, type DataRequestState } from '@/app/data/actions';
import { ROLES } from '@/lib/data-roles';

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label !text-[13px]">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-mute">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-oxblood">{error}</p>}
    </div>
  );
}

export default function DataRequestForm({ count, fileName }: { count: number; fileName: string }) {
  const [state, action, pending] = useActionState<DataRequestState, FormData>(requestData, null);

  if (state && state.ok) {
    const href = `/data/download?token=${encodeURIComponent(state.token)}`;
    return (
      <div className="card p-6" role="status">
        <h3 className="font-serif text-2xl font-medium">Your download is ready</h3>
        <p className="mt-2 text-[15px] text-ink-soft">
          Thank you. The file contains {count.toLocaleString('en-GB')} entries. The link below works for 7 days.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a href={href} download={fileName} className="btn-primary !px-5 !py-2.5">Download CSV</a>
          <span className="text-sm text-ink-mute">{fileName}</span>
        </div>
        <p className="mt-5 text-sm text-ink-soft">
          Please credit <strong className="font-medium text-ink">{SITE.name.en}</strong> and link to the{' '}
          <Link href="/about#licence" className="underline underline-offset-2 hover:text-ink">licence</Link> when you reuse the data.
        </p>
      </div>
    );
  }

  const fe = (state && !state.ok && state.fieldErrors) || {};
  const aria = (k: string) => (fe[k] ? { 'aria-invalid': true, 'aria-describedby': `${k}-error` } : {});
  const inputCls = (k: string) => `input ${fe[k] ? '!border-oxblood' : ''}`;

  return (
    <form action={action} className="card space-y-4 p-5 sm:p-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="name" label="Name" error={fe.name}>
          <input id="name" name="name" autoComplete="name" required maxLength={120} className={inputCls('name')} {...aria('name')} />
        </Field>
        <Field id="email" label="Email" error={fe.email}>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className={inputCls('email')} {...aria('email')} />
        </Field>
        <Field id="role" label="You are" error={fe.role}>
          <select id="role" name="role" required defaultValue="" className={inputCls('role')} {...aria('role')}>
            <option value="" disabled>Choose one</option>
            {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </Field>
        <Field id="organisation" label="Organisation (optional)" error={fe.organisation}>
          <input id="organisation" name="organisation" autoComplete="organization" maxLength={200} className={inputCls('organisation')} {...aria('organisation')} />
        </Field>
        <Field id="country" label="Country (optional)" error={fe.country}>
          <input id="country" name="country" autoComplete="country-name" maxLength={100} className={inputCls('country')} {...aria('country')} />
        </Field>
      </div>
      <Field id="purpose" label="How will you use the data?" hint="For example: a thesis on the 2011 transition, a news graphic, a classroom exercise." error={fe.purpose}>
        <textarea id="purpose" name="purpose" required rows={3} maxLength={2000} className={inputCls('purpose')} {...aria('purpose')} />
      </Field>

      {/* Honeypot for bots; hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="space-y-2.5 text-sm text-ink-soft">
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="wants_updates" className="mt-0.5 h-4 w-4 accent-ink" />
          <span>Email me occasionally when the dataset has a major update.</span>
        </label>
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="agree" required className="mt-0.5 h-4 w-4 accent-ink" {...aria('agree')} />
          <span>
            I will credit {SITE.name.en} under the{' '}
            <Link href="/about#licence" className="underline underline-offset-2 hover:text-ink" target="_blank">CC BY 4.0 licence</Link>, and I agree that my
            details are stored as described in the{' '}
            <Link href="/about#privacy" className="underline underline-offset-2 hover:text-ink" target="_blank">privacy notice</Link>.
          </span>
        </label>
        {fe.agree && <p id="agree-error" className="text-xs text-oxblood">{fe.agree}</p>}
      </div>

      {state && !state.ok && state.error && <p className="text-sm text-oxblood" role="alert">{state.error}</p>}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" className="btn-primary !px-5 !py-2.5" disabled={pending}>{pending ? 'Submitting…' : 'Get the data'}</button>
        <span className="text-xs text-ink-mute">CSV · {count.toLocaleString('en-GB')} entries · UTF-8</span>
      </div>
    </form>
  );
}
