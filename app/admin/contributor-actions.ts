'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaff, requireTeam } from '@/lib/auth';
import { GROUPS, PLATFORMS } from '@/lib/contributors';

export type CState = { ok?: string; error?: string } | null;

const MAX_PHOTO = 2 * 1024 * 1024;
const PHOTO_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const isUrl = (u: unknown) => typeof u === 'string' && /^https?:\/\/[^\s]+$/i.test(u) && u.length <= 1000;
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function friendly(msg: string) {
  if (/not authorised|permission denied|row-level security|42501/i.test(msg)) return 'You do not have permission to do that.';
  if (/save_contributor|contributors|does not exist/i.test(msg)) return 'The contributors database update (supabase/migrations/0006_contributors.sql) has not been run yet.';
  if (/bucket/i.test(msg)) return 'Photo storage is not set up yet: run supabase/migrations/0006_contributors.sql.';
  return msg;
}

const refresh = () => {
  revalidatePath('/admin/contributors');
  revalidatePath('/contributors');
  revalidatePath('/ar/contributors');
};

export async function saveContributor(_: CState, form: FormData): Promise<CState> {
  const { supabase } = await requireStaff();
  let p: any;
  try { p = JSON.parse(String(form.get('payload') ?? '{}')); } catch { return { error: 'Malformed submission.' }; }

  const name = str(p.name, 160);
  if (!name) return { error: 'Add a name.' };
  if (!GROUPS.includes(p.grp)) return { error: 'Choose a group.' };
  const links = (Array.isArray(p.links) ? p.links : [])
    .map((l: any) => ({ platform: PLATFORMS.includes(l?.platform) ? l.platform : 'Other', url: str(l?.url, 1000) }))
    .filter((l: any) => l.url);
  const bad = links.find((l: any) => !isUrl(l.url));
  if (bad) return { error: `This link is not a full web address (it must start with https://): ${bad.url}` };
  if (links.length > 12) return { error: 'Up to 12 links.' };

  const contributions = [];
  for (const [i, k] of (Array.isArray(p.contributions) ? p.contributions : []).entries()) {
    const description = str(k?.description, 600);
    const n = i + 1;
    if (!description && !k?.event_id && !k?.url) continue; // empty row
    if (!['site', 'online', 'offline'].includes(k?.kind)) return { error: `Contribution ${n}: choose where it happened.` };
    if (!description) return { error: `Contribution ${n}: describe what they did.` };
    if (k.kind === 'site' && !k.event_id) return { error: `Contribution ${n}: choose the entry, or pick "Elsewhere online" or "Offline".` };
    if (k.kind === 'online' && !isUrl(k.url)) return { error: `Contribution ${n}: add a link to their work (starting with https://).` };
    if (k.kind === 'offline' && k.url && !isUrl(k.url)) return { error: `Contribution ${n}: the link must start with https://, or leave it empty.` };
    const month = /^\d{4}-\d{2}$/.test(k?.month ?? '') ? `${k.month}-01` : null;
    contributions.push({
      kind: k.kind, description, description_ar: str(k.description_ar, 600) || null,
      event_id: k.kind === 'site' ? k.event_id : null, url: k.kind !== 'site' ? (str(k.url, 1000) || null) : null, happened_on: month,
    });
  }
  if (contributions.length > 50) return { error: 'Up to 50 contributions per person.' };

  // Photo: a new upload replaces the old one; "remove" clears it.
  let photo_url: string | null = isUrl(p.photo_url) && String(p.photo_url).startsWith('https://') ? p.photo_url : null;
  const file = form.get('photo');
  if (file instanceof File && file.size > 0) {
    const ext = PHOTO_TYPES[file.type];
    if (!ext) return { error: 'The photo must be a JPEG, PNG or WebP image.' };
    if (file.size > MAX_PHOTO) return { error: 'The photo is larger than 2 MB. Please use a smaller one.' };
    const path = `${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from('contributors').upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
    if (up.error) return { error: friendly(up.error.message) };
    photo_url = supabase.storage.from('contributors').getPublicUrl(path).data.publicUrl;
  }
  if (p.remove_photo) photo_url = null;

  const { data, error } = await supabase.rpc('save_contributor', {
    p: {
      id: p.id || null, name, name_ar: str(p.name_ar, 160), grp: p.grp, role: str(p.role, 200), role_ar: str(p.role_ar, 200),
      photo_url, links, consent: !!p.consent, consent_note: str(p.consent_note, 500), anonymous: !!p.anonymous,
      visible: !!p.visible, submission_id: p.submission_id || null, contributions,
    },
  });
  if (error) return { error: friendly(error.message) };
  refresh();
  redirect(`/admin/contributors?saved=${data}`);
}

export async function deleteContributor(id: string) {
  const { supabase } = await requireStaff();
  const { error } = await supabase.rpc('delete_contributor', { p_id: id });
  if (error) throw new Error(friendly(error.message));
  refresh();
  redirect('/admin/contributors?deleted=1');
}

export async function saveContributorArabic(_: CState, form: FormData): Promise<CState> {
  const { supabase } = await requireTeam();
  const id = String(form.get('id') ?? '');
  const contributions: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (k.startsWith('k:')) contributions[k.slice(2)] = String(v).slice(0, 600);
  const { error } = await supabase.rpc('save_contributor_arabic', {
    p_id: id,
    p: { name_ar: String(form.get('name_ar') ?? '').slice(0, 160), role_ar: String(form.get('role_ar') ?? '').slice(0, 200), contributions },
  });
  if (error) return { error: friendly(error.message) };
  refresh();
  revalidatePath('/admin/translations/contributors');
  return { ok: 'Saved.' };
}
