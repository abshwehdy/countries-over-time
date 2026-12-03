import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/auth';
import { ROLES } from '@/lib/data-roles';
import { exportFileName, toCsv } from '@/lib/export';

export const dynamic = 'force-dynamic';

/** Staff-only CSV of everyone who requested the dataset. */
export async function GET() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from('data_requests')
    .select('created_at,name,email,organisation,role,country,purpose,wants_updates,download_count,last_downloaded_at')
    .order('created_at', { ascending: false });
  if (error) return new NextResponse(`Could not load requests: ${error.message}`, { status: 500 });

  const header = ['requested_at', 'name', 'email', 'organisation', 'role', 'country', 'purpose', 'wants_updates', 'downloads', 'last_downloaded_at'];
  const rows = (data ?? []).map((r) => [
    r.created_at.slice(0, 19).replace('T', ' '),
    r.name, r.email, r.organisation ?? '', ROLES.find((x) => x.value === r.role)?.label ?? r.role, r.country ?? '',
    r.purpose, r.wants_updates ? 'yes' : 'no', String(r.download_count), r.last_downloaded_at?.slice(0, 19).replace('T', ' ') ?? '',
  ]);
  return new NextResponse(toCsv([header, ...rows]), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${exportFileName('data-requests')}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
