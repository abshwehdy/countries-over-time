import 'server-only';
import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured } from './supabase/config';
import { createSupabasePublic } from './supabase/server';
import { getDemoData } from './demo';
import { periodFor, sortChronological } from './dates';
import { UUID_RE, eventPath } from './slug';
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
  'id,slug,title,event_date,date_precision,date_label,short_description,full_description,contested_notes,period_id,category_id,location,tags,image_url,image_caption,image_attribution,verification_status,is_demo,is_featured,status,created_at,updated_at,event_actors(actors(id,slug,name,description)),resources(id,title,url,resource_type,publisher,publication_date,sort_order)';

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
    sb.from('historical_periods').select('id,slug,name,start_year,end_year,description,color,display_order').order('display_order'),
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

/**
 * Event by readable address. An old id address returns `redirectTo` so the page can
 * send a permanent redirect to the readable one.
 */
export async function getPublicEvent(slugOrId: string) {
  const data = await getArchiveData();
  let key = slugOrId.toLowerCase();
  try { key = decodeURIComponent(slugOrId).toLowerCase(); } catch { /* malformed address */ }
  const event = data.events.find((e) => e.slug === key) ?? (UUID_RE.test(key) ? data.events.find((e) => e.id === key) : undefined);
  if (!event) return null;
  const redirectTo = event.slug && event.slug !== key ? eventPath(event) : null;
  return { event, data, redirectTo };
}

export async function getPublicPeriod(slug: string) {
  const data = await getArchiveData();
  const period = data.periods.find((p) => p.slug === slug.toLowerCase());
  if (!period) return null;
  const events = data.events.filter((e) => periodFor(e, data.periods)?.id === period.id);
  return { period, events: sortChronological(events, 'asc'), data };
}

/** A person, institution or group, built from the published events they appear in. */
export async function getPublicPerson(slug: string) {
  const data = await getArchiveData();
  const key = slug.toLowerCase();
  const events = data.events.filter((e) => e.actors.some((a) => a.slug === key));
  if (!events.length) return null; // no published events → no page
  const person = events[0].actors.find((a) => a.slug === key)!;
  return { person, events: sortChronological(events, 'asc'), data };
}

/** People with at least one published event, for the sitemap and links. */
export async function getPublicPeople() {
  const { events } = await getArchiveData();
  const m = new Map<string, { slug: string; name: string; count: number; updated: string }>();
  for (const e of events)
    for (const a of e.actors) {
      if (!a.slug) continue;
      const cur = m.get(a.slug);
      if (cur) { cur.count++; if (e.updated_at > cur.updated) cur.updated = e.updated_at; }
      else m.set(a.slug, { slug: a.slug, name: a.name, count: 1, updated: e.updated_at });
    }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
}
