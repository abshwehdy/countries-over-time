import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export type TrStatus = 'none' | 'draft' | 'stale' | 'published';
export const TR_FIELDS = [
  { key: 'title', label: 'Title', long: false },
  { key: 'date_label', label: 'Date label', long: false },
  { key: 'location', label: 'Location', long: false },
  { key: 'short_description', label: 'Short description', long: true },
  { key: 'full_description', label: 'Full description', long: true },
  { key: 'contested_notes', label: 'Contested points', long: true },
  { key: 'image_caption', label: 'Image caption', long: false },
] as const;
export type TrField = (typeof TR_FIELDS)[number]['key'];
export type TrRow = Record<TrField, string | null> & { state: 'draft' | 'published'; en_hash: string | null; updated_at: string; published_at: string | null };

export const STATUS_LABEL: Record<TrStatus, string> = {
  none: 'Not translated', draft: 'Draft', stale: 'Needs update', published: 'Published',
};

/** One row per event with its translation status, for the list screen. */
export async function getTranslationOverview(sb: SupabaseClient) {
  const [ev, tr] = await Promise.all([
    sb.from('events').select('id,slug,title,event_date,status,en_hash,updated_at').neq('status', 'archived').order('event_date'),
    sb.from('event_translations').select('event_id,state,title,en_hash,updated_at').eq('lang', 'ar'),
  ]);
  if (ev.error) throw new Error(ev.error.message);
  const missingTable = !!tr.error;
  const byEvent = new Map<string, { draft?: any; published?: any }>();
  for (const r of tr.data ?? []) {
    const o = byEvent.get(r.event_id) ?? {};
    o[r.state as 'draft' | 'published'] = r;
    byEvent.set(r.event_id, o);
  }
  const rows = (ev.data ?? []).map((e: any) => {
    const t = byEvent.get(e.id) ?? {};
    const stale = !!t.published && t.published.en_hash !== e.en_hash;
    // A draft in progress is what the team works on next, so it wins over "needs update".
    const status: TrStatus = t.draft ? 'draft' : stale ? 'stale' : t.published ? 'published' : 'none';
    return { ...e, status_ar: status, live: !!t.published, stale, ar_title: (t.draft ?? t.published)?.title ?? null, ar_updated: (t.draft ?? t.published)?.updated_at ?? null };
  });
  return { rows, missingTable };
}

export async function getTranslationForEdit(sb: SupabaseClient, id: string) {
  const [ev, tr] = await Promise.all([
    sb.from('events').select('id,slug,title,date_label,location,short_description,full_description,contested_notes,image_url,image_caption,status,en_hash,event_date').eq('id', id).maybeSingle(),
    sb.from('event_translations').select('*').eq('event_id', id).eq('lang', 'ar'),
  ]);
  if (ev.error || !ev.data) return null;
  const rows = (tr.data ?? []) as TrRow[];
  return {
    event: ev.data as any,
    draft: rows.find((r) => r.state === 'draft') ?? null,
    published: rows.find((r) => r.state === 'published') ?? null,
    missingTable: !!tr.error,
  };
}
