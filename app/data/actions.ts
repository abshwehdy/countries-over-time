'use server';

import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabasePublic } from '@/lib/supabase/server';
import { ROLES } from '@/lib/data-roles';

export type DataRequestState =
  | { ok: true; token: string }
  | { ok?: false; error?: string; fieldErrors?: Record<string, string> }
  | null;


const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(120, 'Keep your name under 120 characters.'),
  email: z.string().trim().max(254).regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'Enter a valid email address.'),
  organisation: z.string().trim().max(200, 'Keep this under 200 characters.'),
  role: z.enum(ROLES.map((r) => r.value) as [string, ...string[]], { message: 'Choose the option that describes you best.' }),
  country: z.string().trim().max(100, 'Keep this under 100 characters.'),
  purpose: z.string().trim().min(10, 'Tell us briefly how you plan to use the data (at least 10 characters).').max(2000, 'Keep this under 2,000 characters.'),
  wants_updates: z.boolean(),
  agree: z.literal(true, { message: 'Please accept the licence and privacy terms.' }),
});

export async function requestData(_: DataRequestState, form: FormData): Promise<DataRequestState> {
  // Honeypot: real visitors never see or fill this field.
  if (String(form.get('website') ?? '') !== '') return { error: 'Your request could not be submitted.' };

  const parsed = schema.safeParse({
    name: String(form.get('name') ?? ''),
    email: String(form.get('email') ?? ''),
    organisation: String(form.get('organisation') ?? ''),
    role: String(form.get('role') ?? ''),
    country: String(form.get('country') ?? ''),
    purpose: String(form.get('purpose') ?? ''),
    wants_updates: form.get('wants_updates') === 'on',
    agree: form.get('agree') === 'on',
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] ?? 'form');
      fieldErrors[k] ??= issue.message;
    }
    return { error: 'Please check the highlighted fields.', fieldErrors };
  }

  // Without a database (local demo) there is nothing to record.
  if (!isSupabaseConfigured()) return { ok: true, token: 'demo' };

  const { agree: _agree, ...payload } = parsed.data;
  const { data, error } = await createSupabasePublic().rpc('request_data_download', { payload });
  if (error) {
    if (/too many requests/i.test(error.message)) return { error: 'Too many requests from this address. Please try again in an hour.' };
    if (error.code === 'PGRST202' || /could not find the function/i.test(error.message))
      return { error: 'Downloads are not set up yet (run supabase/migrations/0003_data_requests.sql).' };
    console.error('request_data_download failed', error);
    return { error: 'Something went wrong. Please try again, or email us.' };
  }
  return { ok: true, token: String(data) };
}
