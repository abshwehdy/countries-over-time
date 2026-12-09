'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServer } from '@/lib/supabase/server';
import { actorSchema, categorySchema, eventSchema, periodSchema } from '@/lib/validation';

export type ActionState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | null;

const refreshPublic = (id?: string) => {
  revalidatePath('/');
  revalidatePath('/sitemap.xml');
  if (id) revalidatePath(`/events/${id}`);
};

const friendly = (msg: string) =>
  /row-level security|not authorised|permission denied/i.test(msg)
    ? 'You do not have permission to perform this action.'
    : msg;

/* ------------------------------------------------------------------ auth */

export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return { error: 'Supabase is not configured. See README.' };
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.' };
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: 'Invalid email or password.' };
  const { data: staff } = await supabase.from('staff').select('role').eq('user_id', data.user.id).maybeSingle();
  if (!staff) {
    await supabase.auth.signOut();
    return { error: 'This account is not authorised to access the dashboard.' };
  }
  const next = String(form.get('next') ?? '/admin');
  redirect(next.startsWith('/admin') && !next.startsWith('/admin/login') ? next : '/admin');
}

export async function signOut() {
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  redirect('/admin/login');
}

/* ------------------------------------------------------------------ events */

const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };

export async function saveEvent(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireStaff('editor');

  let raw: any;
  try {
    raw = JSON.parse(String(form.get('payload') ?? '{}'));
  } catch {
    return { error: 'Malformed submission.' };
  }
  const intent = String(form.get('intent') ?? 'save');
  if (intent === 'draft') raw.status = 'draft';
  if (intent === 'publish') raw.status = 'published';

  // Optional image upload to Supabase Storage
  const file = form.get('image_file');
  if (file instanceof File && file.size > 0) {
    const ext = IMAGE_TYPES[file.type];
    if (!ext) return { error: 'Image must be JPEG, PNG, WebP or AVIF.' };
    if (file.size > 5 * 1024 * 1024) return { error: 'Image must be smaller than 5 MB.' };
    const path = `${new Date().getFullYear()}/${randomUUID()}.${ext}`;
    const up = await supabase.storage.from('event-images').upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) return { error: `Image upload failed: ${friendly(up.error.message)}` };
    raw.image_url = supabase.storage.from('event-images').getPublicUrl(path).data.publicUrl;
  }

  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join('.')] ??= issue.message;
    return { error: 'Please correct the highlighted fields.', fieldErrors };
  }

  const { data: id, error } = await supabase.rpc('save_event', { payload: parsed.data });
  if (error) return { error: friendly(error.message) };

  refreshPublic(id as string);
  revalidatePath('/admin');
  redirect(`/admin/events/${id}/edit?saved=${parsed.data.status}`);
}

export async function setEventStatus(id: string, status: 'draft' | 'published' | 'archived') {
  const { supabase } = await requireStaff('editor');
  const { error } = await supabase.from('events').update({ status }).eq('id', id);
  if (error) throw new Error(friendly(error.message));
  refreshPublic(id);
  revalidatePath('/admin');
}

export async function deleteEvent(id: string) {
  const { supabase } = await requireStaff('admin');
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw new Error(friendly(error.message));
  refreshPublic(id);
  revalidatePath('/admin');
}

export async function deleteEventAndReturn(id: string) {
  await deleteEvent(id);
  redirect('/admin');
}

/* Bulk actions from the events table. Up to 500 events at a time. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cleanIds = (ids: unknown) => {
  const list = Array.isArray(ids) ? [...new Set(ids.filter((x): x is string => typeof x === 'string' && UUID.test(x)))] : [];
  if (!list.length) throw new Error('Nothing selected.');
  if (list.length > 500) throw new Error('Select 500 or fewer at a time.');
  return list;
};
const refreshAfterBulk = () => {
  revalidatePath('/', 'layout'); // every public page, English and Arabic
  revalidatePath('/admin');
};

export async function bulkSetEventStatus(ids: string[], status: 'draft' | 'published' | 'archived') {
  const { supabase } = await requireStaff('editor');
  if (!['draft', 'published', 'archived'].includes(status)) throw new Error('Unknown status.');
  const list = cleanIds(ids);
  const { data, error } = await supabase.from('events').update({ status }).in('id', list).select('id');
  if (error) throw new Error(friendly(error.message));
  refreshAfterBulk();
  return { changed: data?.length ?? 0 };
}

export async function bulkDeleteEvents(ids: string[]) {
  const { supabase } = await requireStaff('admin');
  const list = cleanIds(ids);
  const { data, error } = await supabase.from('events').delete().in('id', list).select('id');
  if (error) throw new Error(friendly(error.message));
  refreshAfterBulk();
  return { deleted: data?.length ?? 0 };
}

export async function duplicateEvent(id: string) {
  const { supabase } = await requireStaff('editor');
  const { data, error } = await supabase.rpc('duplicate_event', { source: id });
  if (error) throw new Error(friendly(error.message));
  revalidatePath('/admin');
  redirect(`/admin/events/${data}/edit`);
}

export async function deleteDemoEvents() {
  const { supabase } = await requireStaff('admin');
  const { error } = await supabase.from('events').delete().eq('is_demo', true);
  if (error) throw new Error(friendly(error.message));
  refreshPublic();
  revalidatePath('/admin');
}

/* ------------------------------------------------------------------ periods / categories / actors */

const formObj = (f: FormData) => Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === 'string'));

export async function savePeriod(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireStaff('admin');
  const p = periodSchema.safeParse(formObj(form));
  if (!p.success) return { error: p.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
  const { id, ...v } = p.data;
  const row = { ...v, end_year: v.end_year === '' ? null : v.end_year, color: v.color || null, description: v.description || null };
  if (row.end_year !== null && row.end_year < row.start_year) return { error: 'End year must be after start year.' };
  const { error } = id ? await supabase.from('historical_periods').update(row).eq('id', id) : await supabase.from('historical_periods').insert(row);
  if (error) return { error: friendly(error.message) };
  refreshPublic();
  revalidatePath('/admin/periods');
  return { ok: true };
}

export async function deletePeriod(id: string) {
  const { supabase } = await requireStaff('admin');
  const { error } = await supabase.from('historical_periods').delete().eq('id', id);
  if (error) throw new Error(friendly(error.message));
  refreshPublic();
  revalidatePath('/admin/periods');
}

export async function saveCategory(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireStaff('admin');
  const p = categorySchema.safeParse(formObj(form));
  if (!p.success) return { error: p.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
  const { id, ...v } = p.data;
  const row = { ...v, color: v.color || null, description: v.description || null };
  const { error } = id ? await supabase.from('categories').update(row).eq('id', id) : await supabase.from('categories').insert(row);
  if (error) return { error: friendly(error.message) };
  refreshPublic();
  revalidatePath('/admin/categories');
  return { ok: true };
}

export async function deleteCategory(id: string) {
  const { supabase } = await requireStaff('admin');
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new Error(friendly(error.message));
  refreshPublic();
  revalidatePath('/admin/categories');
}

export async function saveActor(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireStaff('editor');
  const p = actorSchema.safeParse(formObj(form));
  if (!p.success) return { error: p.error.issues.map((i) => i.message).join('; ') };
  const { id, ...v } = p.data;
  const row = { name: v.name, description: v.description || null };
  const { error } = id ? await supabase.from('actors').update(row).eq('id', id) : await supabase.from('actors').insert(row);
  if (error) return { error: error.code === '23505' ? 'An actor with this name already exists.' : friendly(error.message) };
  refreshPublic();
  revalidatePath('/admin/actors');
  return { ok: true };
}

/* Bulk editing of actors from the actors page. */
export async function bulkSaveActors(rows: { id: string; name: string; description: string }[]) {
  const { supabase } = await requireStaff('editor');
  if (!Array.isArray(rows) || !rows.length) return { saved: 0, errors: {} as Record<string, string> };
  if (rows.length > 500) throw new Error('Save 500 actors or fewer at a time.');
  const errors: Record<string, string> = {};
  let saved = 0;
  for (const r of rows) {
    const p = actorSchema.safeParse({ id: r?.id, name: r?.name, description: r?.description });
    if (!p.success || !p.data.id) { errors[String(r?.id)] = p.success ? 'Missing id.' : p.error.issues.map((i) => i.message).join('; '); continue; }
    const { error } = await supabase.from('actors').update({ name: p.data.name, description: p.data.description || null }).eq('id', p.data.id);
    if (error) errors[p.data.id] = error.code === '23505' ? 'Another actor already has this name.' : friendly(error.message);
    else saved++;
  }
  refreshPublic();
  revalidatePath('/', 'layout');
  revalidatePath('/admin/actors');
  return { saved, errors };
}

export async function bulkDeleteActors(ids: string[]) {
  const { supabase } = await requireStaff('editor');
  const list = cleanIds(ids);
  const { data, error } = await supabase.from('actors').delete().in('id', list).select('id');
  if (error) throw new Error(friendly(error.message));
  refreshPublic();
  revalidatePath('/', 'layout');
  revalidatePath('/admin/actors');
  return { deleted: data?.length ?? 0 };
}

export async function deleteActor(id: string) {
  const { supabase } = await requireStaff('editor');
  const { error } = await supabase.from('actors').delete().eq('id', id);
  if (error) throw new Error(friendly(error.message));
  refreshPublic();
  revalidatePath('/admin/actors');
}

/* ------------------------------------------------------------------ spreadsheet import */

export type ImportResult = { row: number; ok: boolean; id?: string; error?: string };

/** Saves a batch of already-parsed rows. Every row is re-validated here; RLS still applies. */
export async function importEvents(rows: { row: number; payload: unknown }[]): Promise<ImportResult[]> {
  const { supabase } = await requireStaff('editor');
  if (!Array.isArray(rows) || rows.length > 25) throw new Error('Send at most 25 rows at a time.');
  const results: ImportResult[] = [];
  for (const { row, payload } of rows) {
    const parsed = eventSchema.safeParse({ ...(payload as object), id: '' });
    if (!parsed.success) {
      results.push({ row, ok: false, error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
      continue;
    }
    const { data, error } = await supabase.rpc('save_event', { payload: parsed.data });
    results.push(error ? { row, ok: false, error: friendly(error.message) } : { row, ok: true, id: data as string });
  }
  refreshPublic();
  revalidatePath('/admin');
  return results;
}

/* ------------------------------------------------------------------ data requests */

export async function deleteDataRequest(id: string) {
  const { supabase } = await requireStaff('admin');
  const { error } = await supabase.from('data_requests').delete().eq('id', id);
  if (error) throw new Error(friendly(error.message));
  revalidatePath('/admin/data-requests');
}

/* ------------------------------------------------------------------ suggestions */

const SUBMISSION_STATUS = ['new', 'in_progress', 'done', 'dismissed'];

export async function updateSubmission(id: string, form: FormData) {
  const { supabase } = await requireStaff();
  const status = String(form.get('status') ?? '');
  const staff_notes = String(form.get('staff_notes') ?? '').trim().slice(0, 3000) || null;
  if (!SUBMISSION_STATUS.includes(status)) throw new Error('Invalid status');
  const { error } = await supabase.from('submissions').update({ status, staff_notes }).eq('id', id);
  if (error) throw new Error(friendly(error.message));
  revalidatePath('/admin/submissions');
  revalidatePath('/admin');
}

export async function deleteSubmission(id: string) {
  const { supabase } = await requireStaff('admin');
  const { error } = await supabase.from('submissions').delete().eq('id', id);
  if (error) throw new Error(friendly(error.message));
  revalidatePath('/admin/submissions');
  revalidatePath('/admin');
}
