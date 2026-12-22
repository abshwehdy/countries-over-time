import { createSupabasePublic } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';

/**
 * The content version (migration 0010), for the page cache in worker.ts. Served through
 * Next.js because the Supabase address and key are built into the app, while the Worker
 * itself may not have them as runtime variables. Plain text; empty when unknown.
 */
export async function GET() {
  let version = '';
  if (isSupabaseConfigured()) {
    const { data } = await createSupabasePublic().from('content_version').select('version').eq('id', 1).maybeSingle();
    if (data?.version != null) version = String(data.version);
  }
  return new Response(version, {
    status: version ? 200 : 503,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}
