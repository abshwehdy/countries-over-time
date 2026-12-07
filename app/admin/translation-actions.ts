'use server';

import { revalidatePath } from 'next/cache';
import { requireTeam } from '@/lib/auth';

export type TrState = { ok?: string; error?: string } | null;

const FIELDS = ['title', 'date_label', 'short_description', 'full_description', 'contested_notes', 'location', 'image_caption'] as const;
const ACTIONS = ['save', 'publish', 'unpublish', 'discard'] as const;

const FIELD_AR: Record<string, string> = {
  title: 'Title', short_description: 'Short description', full_description: 'Full description',
  contested_notes: 'Contested points', location: 'Location', image_caption: 'Image caption',
};

function friendly(msg: string) {
  const m = /Missing Arabic text: (.+)/.exec(msg);
  if (m) return `Add the Arabic for: ${m[1].split(', ').map((f) => FIELD_AR[f] ?? f).join(', ')}.`;
  if (/editors and admins/i.test(msg)) return 'Only editors and admins can publish or unpublish. Save a draft and ask an editor to publish it.';
  if (/not authorised|permission denied|42501/i.test(msg)) return 'You do not have permission to do that.';
  if (/function .* does not exist|event_translations/i.test(msg)) return 'The Arabic database update (0005_arabic.sql) has not been run yet.';
  return msg;
}

export async function saveTranslation(_: TrState, form: FormData): Promise<TrState> {
  const { supabase } = await requireTeam();
  const id = String(form.get('event_id') ?? '');
  const action = String(form.get('action') ?? 'save') as (typeof ACTIONS)[number];
  if (!id || !ACTIONS.includes(action)) return { error: 'Malformed submission.' };
  const fields: Record<string, string> = {};
  for (const f of FIELDS) fields[f] = String(form.get(f) ?? '').slice(0, 20000);
  const { data, error } = await supabase.rpc('save_event_translation', { p_event: id, p_lang: 'ar', p_fields: fields, p_action: action });
  if (error) return { error: friendly(error.message) };
  revalidatePath('/admin/translations');
  revalidatePath(`/admin/translations/${id}`);
  if (action === 'publish' || action === 'unpublish') {
    revalidatePath('/ar', 'layout');
    revalidatePath('/sitemap.xml');
  }
  const msg = { save: 'Draft saved.', publish: 'Published. It is now live on the Arabic site.', unpublish: 'Unpublished. The Arabic site shows the English text again; the translation was kept as a draft.', discard: 'Draft discarded.' }[action];
  return { ok: `${msg}${data === 'published+draft' && action === 'save' ? ' The published version stays live until the draft is published.' : ''}` };
}

export async function saveNameTranslation(_: TrState, form: FormData): Promise<TrState> {
  const { supabase } = await requireTeam();
  const kind = String(form.get('kind') ?? '');
  const id = String(form.get('id') ?? '');
  if (!['actor', 'period', 'category'].includes(kind) || !id) return { error: 'Malformed submission.' };
  const { error } = await supabase.rpc('save_name_translation', {
    p_kind: kind, p_id: id,
    p_name: String(form.get('name_ar') ?? '').slice(0, 300),
    p_description: String(form.get('description_ar') ?? '').slice(0, 5000),
  });
  if (error) return { error: friendly(error.message) };
  revalidatePath('/admin/translations/names');
  revalidatePath('/ar', 'layout');
  return { ok: 'Saved.' };
}
