import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { EVENT_SELECT, dbError, fetchReference, normaliseEvent } from './data';

export async function getAdminData(sb: SupabaseClient) {
  const [{ periods, categories }, ev] = await Promise.all([
    fetchReference(sb),
    sb.from('events').select(EVENT_SELECT).order('event_date', { ascending: false }),
  ]);
  if (ev.error) throw dbError(ev.error, 'events');
  return { events: (ev.data ?? []).map(normaliseEvent), periods, categories };
}

export async function getAdminEvent(sb: SupabaseClient, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [{ data, error }, notes] = await Promise.all([
    sb.from('events').select(EVENT_SELECT).eq('id', id).maybeSingle(),
    sb.from('event_editorial_notes').select('notes,source_notes').eq('event_id', id).maybeSingle(),
  ]);
  if (error) throw dbError(error, 'event');
  if (!data) return null;
  return { event: normaliseEvent(data), notes: notes.data ?? { notes: null, source_notes: null } };
}
