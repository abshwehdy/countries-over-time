'use client';

import { useActionState, useRef, useState } from 'react';
import { saveTranslation, type TrState } from '@/app/admin/translation-actions';

const FIELDS = [
  { key: 'title', label: 'Title', rows: 1, hint: '' },
  { key: 'date_label', label: 'Date label', rows: 1, hint: 'Optional. Leave empty to show the date automatically. If you fill it, use Western digits: 17 فبراير 2011.' },
  { key: 'location', label: 'Location', rows: 1, hint: '' },
  { key: 'short_description', label: 'Short description', rows: 3, hint: '' },
  { key: 'full_description', label: 'Full description', rows: 12, hint: 'Keep paragraph breaks as in the English.' },
  { key: 'contested_notes', label: 'Contested points', rows: 5, hint: '' },
  { key: 'image_caption', label: 'Image caption', rows: 2, hint: '' },
] as const;

type Props = {
  event: Record<string, any>;
  initial: Record<string, any> | null;
  hasDraft: boolean;
  isLive: boolean;
  canPublish: boolean;
  englishPublished: boolean;
};

export default function TranslationForm({ event, initial, hasDraft, isLive, canPublish, englishPublished }: Props) {
  const [state, action, pending] = useActionState<TrState, FormData>(saveTranslation, null);
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  // Only show fields that have English text (title and date label always).
  const fields = FIELDS.filter((f) => f.key === 'title' || f.key === 'date_label' || event[f.key] || initial?.[f.key]);

  const confirmThen = (msg: string) => (e: React.MouseEvent) => { if (!confirm(msg)) e.preventDefault(); };

  return (
    <form ref={formRef} action={(fd) => { setDirty(false); return action(fd); }} onChange={() => setDirty(true)} className="mt-6">
      <input type="hidden" name="event_id" value={event.id} />
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center gap-2 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur">
        <span className="me-auto text-sm text-ink-mute">
          {isLive ? (hasDraft ? 'Live in Arabic · editing a newer draft' : 'Live in Arabic') : hasDraft ? 'Draft · not yet on the Arabic site' : 'Not translated yet'}
          {dirty && <span className="ms-2 text-oxblood">· unsaved changes</span>}
        </span>
        {state?.error && <span role="alert" className="text-sm text-oxblood">{state.error}</span>}
        {state?.ok && !dirty && <span role="status" className="text-sm text-pine">{state.ok}</span>}
        {hasDraft && <button name="action" value="discard" disabled={pending} className="btn-ghost" onClick={confirmThen('Discard this draft? The published version, if any, is not affected.')}>Discard draft</button>}
        {canPublish && isLive && <button name="action" value="unpublish" disabled={pending} className="btn-ghost" onClick={confirmThen('Take the Arabic offline? The Arabic site will show the English text again. The translation is kept as a draft.')}>Unpublish</button>}
        <button name="action" value="save" disabled={pending} className="btn-ghost">{pending ? 'Saving…' : 'Save draft'}</button>
        {canPublish && (
          <button name="action" value="publish" disabled={pending} className="btn-primary" title={englishPublished ? '' : 'The English entry is not published, so the Arabic will appear only once it is.'}>
            Publish Arabic
          </button>
        )}
      </div>

      <div className="hidden grid-cols-2 gap-6 pb-2 text-xs font-semibold uppercase tracking-wider text-ink-mute lg:grid">
        <div>English (read only)</div><div>العربية</div>
      </div>
      <div className="space-y-5">
        {fields.map((f) => (
          <div key={f.key} className="grid gap-2 lg:grid-cols-2 lg:gap-6">
            <div>
              <div className="label">{f.label}</div>
              <div className="whitespace-pre-wrap rounded-md border border-line bg-tint px-3 py-2 text-sm text-ink-soft">{event[f.key] || <span className="italic text-ink-mute">{f.key === 'date_label' ? 'Automatic' : 'Empty'}</span>}</div>
            </div>
            <div>
              <label htmlFor={`ar-${f.key}`} className="label lg:invisible">{f.label} · Arabic</label>
              <textarea
                id={`ar-${f.key}`} name={f.key} dir="rtl" lang="ar" rows={f.rows}
                defaultValue={initial?.[f.key] ?? ''}
                className="input font-sans !text-[16px] leading-relaxed"
                style={{ fieldSizing: 'content', minHeight: f.rows === 1 ? undefined : `${f.rows * 1.6}em` } as React.CSSProperties}
              />
              {f.hint && <p className="mt-1 text-xs text-ink-mute">{f.hint}</p>}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-xs text-ink-mute">
        Use Western digits (1, 2, 3) and the month names يناير، فبراير، مارس، أبريل، مايو، يونيو، يوليو، أغسطس، سبتمبر، أكتوبر، نوفمبر، ديسمبر.
        Source titles and links are not translated. Publishing needs at least the Arabic title; a field left empty is shown in English on the Arabic site, with a note.
      </p>
    </form>
  );
}
