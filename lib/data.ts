import 'server-only';
import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured } from './supabase/config';
import { createSupabasePublic } from './supabase/server';
import { getDemoData } from './demo';
import { sortChronological } from './dates';
import type { ArchiveData, Category, Period, TimelineEvent } from './types';

/** Turn a Supabase/PostgREST error object into a readable Error. */
export function dbError(err: { code?: string; message?: string; hint?: string | null } | null | undefined, where: string) {
  const code = err?.code ? ` [${err.code}]` : '';
  let help = '';
  if (err?.code === 'PGRST205' || err?.code === '42P01') help = ' The tables do not exist yet: run supabase/migrations/0001_schema.sql in the Supabase SQL Editor.';
  else if (err?.code === '42501') help = ' Permission denied: run supabase/fix-permissions.sql in the Supabase SQL Editor.';
  else if (/invalid api key|jwt/i.test(err?.message ?? '')) help = ' Check NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, then restart npm run dev.';
  return new Error(`Database error while loading ${where}${code}: ${err?.message ?? 'unknown error'}.${help}`);
}

export const EVENT_SELECT =
  'id,title,event_date,date_precision,date_label,short_description,full_description,contested_notes,period_id,category_id,location,tags,image_url,image_caption,image_attribution,verification_status,is_demo,is_featured,status,created_at,updated_at,event_actors(actors(id,name)),resources(id,title,url,resource_type,publisher,publication_date,sort_order)';

export function normaliseEvent(row: any): TimelineEvent {
  const { event_actors, resources, ...rest } = row;
  return {
    ...rest,
    tags: rest.tags ?? [],
    actors: (event_actors ?? []).map((ea: any) => ea.actors).filter(Boolean),
    resources: [...(resources ?? [])].sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
  };
}

export async function fetchReference(sb: SupabaseClient) {
  const [p, c] = await Promise.all([
    sb.from('historical_periods').select('id,name,start_year,end_year,description,color,display_order').order('display_order'),
    sb.from('categories').select('id,name,description,color').order('name'),
  ]);
  if (p.error) throw dbError(p.error, 'historical periods');
  if (c.error) throw dbError(c.error, 'categories');
  return { periods: (p.data ?? []) as Period[], categories: (c.data ?? []) as Category[] };
}

/** Everything a public visitor may see. RLS guarantees only published events are returned. */
export const getArchiveData = cache(async (): Promise<ArchiveData> => {
  if (!isSupabaseConfigured()) return getDemoData();
  const sb = createSupabasePublic();
  const [{ periods, categories }, ev] = await Promise.all([
    fetchReference(sb),
    sb.from('events').select(EVENT_SELECT).eq('status', 'published').order('event_date', { ascending: false }),
  ]);
  if (ev.error) throw dbError(ev.error, 'events');
  return { events: sortChronological((ev.data ?? []).map(normaliseEvent)), periods, categories, source: 'supabase' };
});

export async function getPublicEvent(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const data = await getArchiveData();
  const event = data.events.find((e) => e.id === id);
  return event ? { event, data } : null;
}
