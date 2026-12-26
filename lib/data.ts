import 'server-only';
import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured } from './supabase/config';
import { createSupabasePublic } from './supabase/server';
import { getDemoData } from './demo';
import { periodFor, sortChronological } from './dates';
import { UUID_RE, eventPath, periodPath, personPath } from './slug';
import type { ArchiveData, Category, EventTranslation, Period, TimelineEvent } from './types';
import type { Lang } from './i18n';

/** Turn a Supabase/PostgREST error object into a readable Error. */
export function dbError(err: { code?: string; message?: string; hint?: string | null } | null | undefined, where: string) {
  const code = err?.code ? ` [${err.code}]` : '';
  let help = '';
  if (err?.code === 'PGRST205' || err?.code === '42P01') help = ' The tables do not exist yet: run supabase/migrations/0001_schema.sql in the Supabase SQL Editor.';
  else if (err?.code === '42501') help = ' Permission denied: run supabase/fix-permissions.sql in the Supabase SQL Editor.';
  else if (/invalid api key|jwt/i.test(err?.message ?? '')) help = ' Check NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, then restart npm run dev.';
  return new Error(`Database error while loading ${where}${code}: ${err?.message ?? 'unknown error'}.${help}`);
}

const EVENT_COLS =
  'id,slug,title,event_date,date_precision,date_label,short_description,full_description,contested_notes,period_id,category_id,location,tags,image_url,image_caption,image_attribution,verification_status,is_demo,is_featured,status,created_at,updated_at';
const RESOURCES = 'resources(id,title,url,resource_type,publisher,publication_date,sort_order)';
export const EVENT_SELECT = `${EVENT_COLS},event_actors(actors(id,slug,name,description)),${RESOURCES}`;
/** With the Arabic names added by 0005_arabic.sql. */
const EVENT_SELECT_AR = `${EVENT_COLS},event_actors(actors(id,slug,name,description,name_ar,description_ar)),${RESOURCES}`;

/** A column that doesn't exist yet: the Arabic migration hasn't been run, so carry on in English. */
const missingColumn = (err: { code?: string } | null) => err?.code === '42703' || err?.code === 'PGRST204';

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
  const P = 'id,slug,name,start_year,end_year,description,color,display_order';
  const Cc = 'id,name,description,color';
  let [p, c]: { data: any[] | null; error: any }[] = await Promise.all([
    sb.from('historical_periods').select(`${P},name_ar,description_ar`).order('display_order'),
    sb.from('categories').select(`${Cc},name_ar,description_ar`).order('name'),
  ]);
  if (missingColumn(p.error) || missingColumn(c.error)) {
    [p, c] = await Promise.all([
      sb.from('historical_periods').select(P).order('display_order'),
      sb.from('categories').select(Cc).order('name'),
    ]);
  }
  if (p.error) throw dbError(p.error, 'historical periods');
  if (c.error) throw dbError(c.error, 'categories');
  return { periods: (p.data ?? []) as Period[], categories: (c.data ?? []) as Category[] };
}

/** Everything a public visitor may see. RLS guarantees only published events are returned. */
export const getArchiveData = cache(async (): Promise<ArchiveData> => {
  if (!isSupabaseConfigured()) return getDemoData();
  return sharedArchive(loadArchive);
});

/*
 * The archive is downloaded from Supabase once per content change, not once per page.
 *
 * Every page needs the whole archive (about 0.8 MB with sources, people and translations),
 * and downloading it for each page build used several GB of Supabase egress a day. The copy
 * is kept in this Worker instance's memory and in Cloudflare's cache (shared by the Worker
 * instances in one location), keyed by public.content_version (migration 0010), which goes
 * up on every change to published content. So a change still shows within ~20 seconds.
 * Without the cache (e.g. `npm run dev`) or the version table, it simply downloads as before.
 */
const VERSION_TTL_MS = 20_000;
let versionMemo: { value: string; at: number } | null = null;
let archiveMemo: { version: string; data: ArchiveData } | null = null;

/**
 * The content version, or null when the version table doesn't exist (migration 0010 not
 * run: then the archive is simply downloaded each time). Throws when Supabase can't be
 * reached or refuses (e.g. over quota), so the last good copy can be served instead.
 */
async function contentVersion(): Promise<string | null> {
  if (versionMemo && Date.now() - versionMemo.at < VERSION_TTL_MS) return versionMemo.value;
  const { data, error } = await createSupabasePublic().from('content_version').select('version').eq('id', 1).maybeSingle();
  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') return null;
    throw dbError(error, 'the content version');
  }
  if (data?.version == null) return null;
  versionMemo = { value: String(data.version), at: Date.now() };
  return versionMemo.value;
}

const cacheStore = () => (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
const ARCHIVE_KEY = (v: string) => `https://archive-cache.invalid/v1/${v}`;
/** The last archive downloaded successfully, whatever its version: shown while Supabase is unavailable. */
const LAST_GOOD_KEY = 'https://archive-cache.invalid/v1/last-good';

async function cachedJson(key: string): Promise<ArchiveData | null> {
  const store = cacheStore();
  if (!store) return null;
  try {
    const hit = await store.match(key);
    return hit ? ((await hit.json()) as ArchiveData) : null;
  } catch { return null; }
}

async function keep(key: string, body: string, seconds: number) {
  try {
    await cacheStore()?.put(key, new Response(body, {
      headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${seconds}` },
    }));
  } catch { /* not kept this time */ }
}

/**
 * When Supabase is down or refusing requests (as when the Free plan's quota ran out), the
 * site keeps showing the last archive it downloaded (from this Worker instance's memory,
 * or from Cloudflare's cache for up to 30 days) instead of an error page. Edits made in
 * that time appear once Supabase answers again.
 */
async function lastGood(err: unknown): Promise<ArchiveData> {
  if (archiveMemo) return archiveMemo.data;
  const data = await cachedJson(LAST_GOOD_KEY);
  if (data) { archiveMemo = { version: 'last-good', data }; return data; }
  throw err;
}

async function sharedArchive(load: () => Promise<ArchiveData>): Promise<ArchiveData> {
  let version: string | null;
  try { version = await contentVersion(); } catch (err) { return lastGood(err); }
  if (version && archiveMemo?.version === version) return archiveMemo.data;
  if (version) {
    const hit = await cachedJson(ARCHIVE_KEY(version));
    if (hit) { archiveMemo = { version, data: hit }; return hit; }
  }
  let data: ArchiveData;
  try { data = await load(); } catch (err) { return lastGood(err); }
  archiveMemo = { version: version ?? 'unversioned', data };
  const body = JSON.stringify(data);
  await Promise.all([
    version ? keep(ARCHIVE_KEY(version), body, 7 * 24 * 3600) : null,
    keep(LAST_GOOD_KEY, body, 30 * 24 * 3600),
  ]);
  return data;
}

async function loadArchive(): Promise<ArchiveData> {
  const sb = createSupabasePublic();
  const published = (sel: string) => sb.from('events').select(sel).eq('status', 'published').order('event_date', { ascending: false });
  let [{ periods, categories }, ev, tr]: [Awaited<ReturnType<typeof fetchReference>>, { data: any[] | null; error: any }, { data: any[] | null; error: any }] = await Promise.all([
    fetchReference(sb),
    published(EVENT_SELECT_AR),
    sb.from('event_translations')
      .select('event_id,title,date_label,short_description,full_description,contested_notes,location,image_caption,updated_at')
      .eq('lang', 'ar').eq('state', 'published'),
  ]);
  if (missingColumn(ev.error)) ev = await published(EVENT_SELECT);
  if (ev.error) throw dbError(ev.error, 'events');
  // No translations table yet (migration not run) → no Arabic, English still works.
  const ar = new Map<string, EventTranslation>((tr.error ? [] : tr.data ?? []).map((r: any) => [r.event_id, r]));
  const events = (ev.data ?? []).map((row: any) => ({ ...normaliseEvent(row), ar: ar.get(row.id) ?? null }));
  return { events: sortChronological(events), periods, categories, source: 'supabase' };
}

/**
 * The archive as shown on the Arabic site. Entries with a published Arabic translation show
 * it; the rest keep their English text (translated: false) and the page notes لم تُترجم بعد.
 * Every item is stamped lang: 'ar', so links and dates follow the language automatically.
 */
export function localizeData(data: ArchiveData, lang: Lang): ArchiveData {
  if (lang !== 'ar') return data;
  const periods = data.periods.map((p) => ({ ...p, lang: 'ar' as const, name: p.name_ar || p.name, description: p.name_ar ? p.description_ar ?? null : p.description }));
  const categories = data.categories.map((c) => ({ ...c, name: c.name_ar || c.name, description: c.description_ar || c.description }));
  const events = data.events.map((e): TimelineEvent => {
    const a = e.ar;
    const english = [e.title, e.short_description, e.location, ...e.actors.map((x) => x.name), ...e.tags].filter(Boolean).join(' ');
    const actors = e.actors.map((x) => ({ ...x, lang: 'ar' as const, name: x.name_ar || x.name, description: x.description_ar || x.description }));
    if (!a?.title) return { ...e, lang: 'ar', translated: false, actors, search_extra: english };
    // A field with English text but no Arabic yet keeps its English, and is listed in
    // en_fields so pages mark it as English (an entry may be published with only its title).
    const en_fields = (['short_description', 'full_description', 'contested_notes', 'location', 'image_caption'] as const)
      .filter((f) => e[f] && !a[f]);
    return {
      ...e, lang: 'ar', translated: true, actors, search_extra: english, en_fields,
      title: a.title,
      date_label: a.date_label,
      short_description: a.short_description || e.short_description,
      full_description: a.full_description || e.full_description,
      contested_notes: a.contested_notes || e.contested_notes,
      location: a.location || e.location,
      image_caption: a.image_caption || e.image_caption,
      updated_at: a.updated_at > e.updated_at ? a.updated_at : e.updated_at,
    };
  });
  return { ...data, periods, categories, events };
}

/** The archive in the language of the current request. */
export async function getLocalizedData(lang: Lang) {
  return localizeData(await getArchiveData(), lang);
}

/**
 * Where an old address now points (0008_slug_redirects.sql): the id of the event, period
 * or actor whose address was changed, or null. Only asked when an address isn't found.
 */
async function redirectTarget(kind: 'events' | 'historical_periods' | 'actors', slug: string) {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await createSupabasePublic().from('slug_redirects')
    .select('target_id').eq('kind', kind).eq('old_slug', slug).maybeSingle();
  return error ? null : (data?.target_id as string | undefined) ?? null;
}

/**
 * Event by readable address. An old id address returns `redirectTo` so the page can
 * send a permanent redirect to the readable one.
 */
export async function getPublicEvent(slugOrId: string, lang: Lang = 'en') {
  const data = await getLocalizedData(lang);
  let key = slugOrId.toLowerCase();
  try { key = decodeURIComponent(slugOrId).toLowerCase(); } catch { /* malformed address */ }
  let event = data.events.find((e) => e.slug === key) ?? (UUID_RE.test(key) ? data.events.find((e) => e.id === key) : undefined);
  if (!event) {
    const id = await redirectTarget('events', key); // renamed: the old address forwards
    event = id ? data.events.find((e) => e.id === id) : undefined;
  }
  if (!event) return null;
  const redirectTo = event.slug && event.slug !== key ? eventPath(event) : null;
  return { event, data, redirectTo };
}

export async function getPublicPeriod(slug: string, lang: Lang = 'en') {
  const data = await getLocalizedData(lang);
  const key = slug.toLowerCase();
  let period = data.periods.find((p) => p.slug === key);
  let redirectTo: string | null = null;
  if (!period) {
    const id = await redirectTarget('historical_periods', key);
    period = id ? data.periods.find((p) => p.id === id) : undefined;
    if (period) redirectTo = periodPath(period);
  }
  if (!period) return null;
  const events = data.events.filter((e) => periodFor(e, data.periods)?.id === period.id);
  return { period, events: sortChronological(events, 'asc'), data, redirectTo };
}

/** A person, institution or group, built from the published events they appear in. */
export async function getPublicPerson(slug: string, lang: Lang = 'en') {
  const data = await getLocalizedData(lang);
  const key = slug.toLowerCase();
  let events = data.events.filter((e) => e.actors.some((a) => a.slug === key));
  let match = (a: { slug?: string | null; id: string }) => a.slug === key;
  let redirectTo: string | null = null;
  if (!events.length) {
    const id = await redirectTarget('actors', key); // renamed: the old address forwards
    if (id) {
      match = (a) => a.id === id;
      events = data.events.filter((e) => e.actors.some(match));
    }
  }
  if (!events.length) return null; // no published events → no page
  const person = events[0].actors.find(match)!;
  if (person.slug !== key) redirectTo = personPath(person);
  return { person, events: sortChronological(events, 'asc'), data, redirectTo };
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
