'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { submitSuggestion, type SuggestState } from '@/app/suggest/actions';
import { SUGGESTION_KINDS, type SuggestionKind } from '@/lib/suggest';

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

const MESSAGE_LABEL: Record<SuggestionKind, { label: string; hint: string }> = {
  correction: { label: 'What should be corrected?', hint: 'Quote the part that is wrong if you can, and say what it should be.' },
  new_event: { label: 'What happened?', hint: 'A few sentences are enough. Note anything that is disputed.' },
  source: { label: 'What is the source, and what does it document?', hint: 'For example: a report, archive file, book chapter or recording, and which events it covers.' },
  other: { label: 'Your message', hint: '' },
};

export default function SuggestForm({ event }: { event: { id: string; title: string; url: string } | null }) {
  const [state, action, pending] = useActionState<SuggestState, FormData>(submitSuggestion, null);
  const [kind, setKind] = useState<SuggestionKind>(event ? 'correction' : 'new_event');

  if (state && state.ok) {
    return (
      <div className="card p-6" role="status">
        <h2 className="font-serif text-2xl font-medium">Thank you</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
          Your suggestion has reached the editorial team. We check every submission against the sources before changing the archive, so it
          may take a little while. We&rsquo;ll reply by email if we have questions.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {event && <Link href={event.url} className="btn-ghost">Back to the entry</Link>}
          <Link href="/" className="btn-ghost">Back to the timeline</Link>
          <a href="/suggest" className="btn-ghost">Suggest something else</a>
        </div>
      </div>
    );
  }

  const fe = (state && !state.ok && state.fieldErrors) || {};
  const aria = (k: string) => (fe[k] ? { 'aria-invalid': true, 'aria-describedby': `${k}-error` } : {});
  const cls = (k: string) => `input ${fe[k] ? '!border-oxblood' : ''}`;
  const msg = MESSAGE_LABEL[kind];

  return (
    <form action={action} className="card space-y-5 p-5 sm:p-6" noValidate>
      <fieldset>
        <legend className="label !text-[13px]">I&rsquo;d like to suggest</legend>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {SUGGESTION_KINDS.map((k) => (
            <label key={k.value}
              className={`flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm transition-colors ${kind === k.value ? 'border-ink bg-tint text-ink' : 'border-sand-300 text-ink-soft hover:bg-tint'}`}>
              <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="h-4 w-4 accent-ink" />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>

      {kind === 'correction' && (
        event ? (
          <div className="rounded-md border border-line bg-tint px-4 py-3 text-sm">
            <span className="text-ink-mute">Entry: </span>
            <Link href={event.url} className="font-medium text-ink underline-offset-2 hover:underline" target="_blank">{event.title}</Link>
            <input type="hidden" name="event_id" value={event.id} />
            <input type="hidden" name="event_title" value={event.title} />
          </div>
        ) : (
          <Field id="event_title" label="Which entry?" hint="The title of the entry, or paste its address." error={fe.event_title}>
            <input id="event_title" name="event_title" maxLength={200} className={cls('event_title')} {...aria('event_title')} />
          </Field>
        )
      )}

      {kind === 'new_event' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field id="title" label="Event title" error={fe.title}>
              <input id="title" name="title" maxLength={200} className={cls('title')} {...aria('title')} />
            </Field>
          </div>
          <Field id="event_date" label="Date" hint="Exact or approximate, e.g. “17 Dec 2015” or “spring 1912”." error={fe.event_date}>
            <input id="event_date" name="event_date" maxLength={80} className={cls('event_date')} {...aria('event_date')} />
          </Field>
          <Field id="location" label="Location (optional)" error={fe.location}>
            <input id="location" name="location" maxLength={200} className={cls('location')} {...aria('location')} />
          </Field>
        </div>
      )}

      <Field id="message" label={msg.label} hint={msg.hint || undefined} error={fe.message}>
        <textarea id="message" name="message" rows={5} maxLength={5000} className={cls('message')} {...aria('message')} />
      </Field>

      {kind !== 'other' && (
        <Field id="sources" label={kind === 'source' ? 'Link or reference' : 'Sources (recommended)'}
          hint="Links, book titles with page numbers, archive references. One per line." error={fe.sources}>
          <textarea id="sources" name="sources" rows={3} maxLength={3000} className={cls('sources')} {...aria('sources')} />
        </Field>
      )}

      <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <Field id="name" label="Your name (optional)" error={fe.name}>
          <input id="name" name="name" autoComplete="name" maxLength={120} className={cls('name')} {...aria('name')} />
        </Field>
        <Field id="email" label="Your email" hint="Only used to reply to you. Never published." error={fe.email}>
          <input id="email" name="email" type="email" autoComplete="email" maxLength={254} className={cls('email')} {...aria('email')} />
        </Field>
      </div>

      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="flex items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" name="credit_ok" className="mt-0.5 h-4 w-4 accent-ink" />
        <span>You may thank me by name if my suggestion is used.</span>
      </label>

      {state && !state.ok && state.error && <p className="text-sm text-oxblood" role="alert">{state.error}</p>}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" className="btn-primary !px-5 !py-2.5" disabled={pending}>{pending ? 'Sending…' : 'Send suggestion'}</button>
        <span className="text-xs text-ink-mute">
          By sending, you agree to our <Link href="/about#privacy" className="underline underline-offset-2" target="_blank">privacy notice</Link>.
        </span>
      </div>
    </form>
  );
}
