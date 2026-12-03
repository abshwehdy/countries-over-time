import { NextResponse, type NextRequest } from 'next/server';
import { getArchiveData } from '@/lib/data';
import { buildEventsCsv, exportFileName } from '@/lib/export';
import { UUID_RE } from '@/lib/slug';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabasePublic } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Serves the CSV to visitors holding a valid token from the request form. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') ?? '';
  const back = () => NextResponse.redirect(new URL('/data?expired=1#request', req.url), 303);

  if (isSupabaseConfigured()) {
    if (!UUID_RE.test(token)) return back();
    const { data: ok, error } = await createSupabasePublic().rpc('redeem_data_download', { p_token: token });
    if (error) {
      console.error('redeem_data_download failed', error);
      return new NextResponse('The download is temporarily unavailable. Please try again later.', { status: 503 });
    }
    if (!ok) return back();
  } else if (token !== 'demo') {
    return back();
  }

  const csv = buildEventsCsv(await getArchiveData());
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${exportFileName()}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
