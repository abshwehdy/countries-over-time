'use server';

import { SITE } from '@/site.config';
import { z } from 'zod';
import { CONTACT_EMAIL } from '@/lib/site';
import { escapeHtml, sendEmail, suggestionsInbox } from '@/lib/email';
import { abs } from '@/lib/seo';
import { UUID_RE } from '@/lib/slug';
import { SUGGESTION_KINDS, kindLabel } from '@/lib/suggest';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabasePublic } from '@/lib/supabase/server';

export type SuggestState = { ok: true } | { ok?: false; error?: string; fieldErrors?: Record<string, string> } | null;

const opt = (max: number, msg: string) => z.string().trim().max(max, msg);

const schema = z
  .object({
    kind: z.enum(SUGGESTION_KINDS.map((k) => k.value) as [string, ...string[]], { message: 'Choose what you are suggesting.' }),
    event_id: z.string().trim().refine((v) => v === '' || UUID_RE.test(v), 'Invalid entry.'),
    event_title: opt(200, 'Too long.'),
    name: opt(120, 'Keep your name under 120 characters.'),
    email: z.string().trim().max(254).regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'Enter a valid email address, so we can reply.'),
    title: opt(200, 'Keep the title under 200 characters.'),
    event_date: opt(80, 'Keep the date under 80 characters.'),
    location: opt(200, 'Keep the location under 200 characters.'),
    message: z.string().trim().min(10, 'Please give a few details (at least 10 characters).').max(5000, 'Keep this under 5,000 characters.'),
    sources: opt(3000, 'Keep sources under 3,000 characters.'),
    credit_ok: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'new_event' && !v.title) ctx.addIssue({ code: 'custom', path: ['title'], message: 'Give the event a short title.' });
    if (v.kind === 'new_event' && !v.event_date) ctx.addIssue({ code: 'custom', path: ['event_date'], message: 'Give a date, even an approximate one.' });
  });

export async function submitSuggestion(_: SuggestState, form: FormData): Promise<SuggestState> {
  if (String(form.get('website') ?? '') !== '') return { error: 'Your message could not be sent.' }; // honeypot

  const parsed = schema.safeParse({
    kind: String(form.get('kind') ?? ''),
    event_id: String(form.get('event_id') ?? ''),
    event_title: String(form.get('event_title') ?? ''),
    name: String(form.get('name') ?? ''),
    email: String(form.get('email') ?? ''),
    title: String(form.get('title') ?? ''),
    event_date: String(form.get('event_date') ?? ''),
    location: String(form.get('location') ?? ''),
    message: String(form.get('message') ?? ''),
    sources: String(form.get('sources') ?? ''),
    credit_ok: form.get('credit_ok') === 'on',
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? 'form')] ??= i.message;
    return { error: 'Please check the highlighted fields.', fieldErrors };
  }
  const s = parsed.data;
  if (s.kind !== 'correction') { s.event_id = ''; s.event_title = ''; }

  // 1. Save it (the dashboard keeps every submission, even if the email fails).
  let saved = false;
  let id: string | null = null;
  if (isSupabaseConfigured()) {
    const { data, error } = await createSupabasePublic().rpc('submit_suggestion', { payload: s });
    if (error) {
      if (/too many requests/i.test(error.message)) return { error: 'Too many messages from this address. Please try again in an hour.' };
      console.error('submit_suggestion failed', error);
    } else {
      saved = true;
      id = String(data);
    }
  }

  // 2. Email it to the contact address; "Reply" goes straight to the visitor.
  const rows: [string, string][] = [
    ['Type', kindLabel(s.kind)],
    ...(s.event_title ? [['Entry', `${s.event_title}${s.event_id ? `\n${abs(`/events/${s.event_id}`)}` : ''}`] as [string, string]] : []),
    ...(s.title ? [['Proposed title', s.title] as [string, string]] : []),
    ...(s.event_date ? [['Date', s.event_date] as [string, string]] : []),
    ...(s.location ? [['Location', s.location] as [string, string]] : []),
    ['Details', s.message],
    ...(s.sources ? [['Sources', s.sources] as [string, string]] : []),
    ['From', `${s.name || '(no name given)'} <${s.email}>`],
    ['Credit by name', s.credit_ok ? 'Yes' : 'No'],
  ];
  const subjectBits = s.kind === 'correction' && s.event_title ? `: ${s.event_title}` : s.title ? `: ${s.title}` : '';
  const footer = saved ? `Saved in the dashboard: ${abs('/admin/submissions')}` : 'Not saved in the dashboard (database unavailable).';
  const mail = await sendEmail({
    to: await suggestionsInbox(CONTACT_EMAIL),
    replyTo: s.email,
    subject: `[${SITE.name.en}] ${kindLabel(s.kind)}${subjectBits}`.slice(0, 180),
    text: rows.map(([k, v]) => `${k}:\n${v}`).join('\n\n') + `\n\n—\n${footer}`,
    html:
      `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">` +
      rows.map(([k, v]) => `<tr><td style="vertical-align:top;color:#72767c;white-space:nowrap">${escapeHtml(k)}</td><td style="white-space:pre-wrap">${escapeHtml(v)}</td></tr>`).join('') +
      `</table><p style="font-family:Arial,sans-serif;font-size:12px;color:#72767c">${escapeHtml(footer)}</p>`,
  });
  if (!mail.sent) console.warn('suggestion email not sent:', mail.reason, id ?? '');

  if (saved || mail.sent || !isSupabaseConfigured()) return { ok: true };
  return { error: `Sorry, your message could not be sent. Please email it to ${CONTACT_EMAIL}.` };
}
