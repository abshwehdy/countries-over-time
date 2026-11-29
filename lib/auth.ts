import 'server-only';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from './supabase/config';
import { createSupabaseServer } from './supabase/server';

export type StaffRole = 'admin' | 'editor';

/** Returns the signed-in staff member, or redirects. Use in every admin page and action. */
export async function requireStaff(minRole: StaffRole = 'editor') {
  if (!isSupabaseConfigured()) redirect('/admin/login');
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect('/admin/login');
  const { data: staff } = await supabase.from('staff').select('role').eq('user_id', auth.user.id).maybeSingle();
  if (!staff) redirect('/admin/login?error=not_authorised');
  const role = staff.role as StaffRole;
  if (minRole === 'admin' && role !== 'admin') redirect('/admin?error=admin_only');
  return { supabase, user: auth.user, role };
}
