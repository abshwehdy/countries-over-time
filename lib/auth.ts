import 'server-only';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from './supabase/config';
import { createSupabaseServer } from './supabase/server';

export type StaffRole = 'admin' | 'editor' | 'translator';

async function currentStaff() {
  if (!isSupabaseConfigured()) redirect('/admin/login');
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect('/admin/login');
  const { data: staff } = await supabase.from('staff').select('role').eq('user_id', auth.user.id).maybeSingle();
  if (!staff) redirect('/admin/login?error=not_authorised');
  return { supabase, user: auth.user, role: staff.role as StaffRole };
}

/**
 * Editors and admins: everything except the translation-only screens.
 * Translators who land on an editorial page are sent to their translation list.
 * Use in every admin page and action that changes or shows editorial content.
 */
export async function requireStaff(minRole: 'admin' | 'editor' = 'editor') {
  const s = await currentStaff();
  if (s.role === 'translator') redirect('/admin/translations');
  if (minRole === 'admin' && s.role !== 'admin') redirect('/admin?error=admin_only');
  return s;
}

/** Any team member, translators included. Use for the translation screens. */
export async function requireTeam() {
  const s = await currentStaff();
  return { ...s, canPublish: s.role !== 'translator' };
}
