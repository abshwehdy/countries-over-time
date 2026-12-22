/**
 * Cloudflare Worker entry: the OpenNext (Next.js) worker, with a page cache in front.
 *
 * Why: on the Workers Free plan each request may use only 10 ms of CPU, and building a
 * page (the whole timeline, every translation) can take longer, which shows visitors
 * "Error 1102". Pages only change when the content changes, so each public page is
 * built once, kept in Cloudflare's cache, and served from there afterwards.
 *
 * Fresh content: the cache key includes the content version (public.content_version,
 * migration 0010), which goes up on every change to events, translations, actors,
 * periods, etc. After an edit, the next visit to each page builds it again. The
 * version is looked up at most every 20 seconds per Worker instance, so edits show
 * within about 20 seconds. The key also includes today's date in the site's time zone,
 * so "On this day" changes at midnight.
 *
 * Never cached: the admin, signed-in visitors (Supabase cookie), anything but GET,
 * responses that set cookies or aren't 200, forms and data downloads.
 *
 * The version comes straight from Supabase when the Worker has NEXT_PUBLIC_SUPABASE_URL
 * and NEXT_PUBLIC_SUPABASE_ANON_KEY as runtime variables, otherwise from the app's own
 * /api/content-version. If that fails too, requests pass straight through to Next.js,
 * as before. The x-lot-cache header says what happened: HIT, MISS, BYPASS (not a
 * cacheable request, e.g. signed in) or OFF (no content version).
 */
// @ts-ignore: built by `opennextjs-cloudflare build`
import handler from './.open-next/worker.js';
import { SITE } from './site.config';

// @ts-ignore: Durable Objects used by OpenNext must be re-exported from the entry
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';

type Env = Record<string, unknown>;
type Ctx = { waitUntil(p: Promise<unknown>): void; passThroughOnException?(): void };

/** Pages that never go in the cache. */
const SKIP = /^\/(?:_next\/|(?:ar\/)?(?:admin|api|data|suggest|auth)(?:\/|$))/;
/** How long a built page may be kept (content changes clear it sooner through the version). */
const KEEP_SECONDS = 7 * 24 * 3600;
const VERSION_TTL_MS = 20_000;

let version: { value: string; at: number } | null = null;
let pending: Promise<string | null> | null = null;

async function contentVersion(req: Request, env: Env, ctx: Ctx): Promise<string | null> {
  if (version && Date.now() - version.at < VERSION_TTL_MS) return version.value;
  pending ??= (async () => {
    try {
      let v = '';
      const url = (env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL) as string | undefined;
      const key = (env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) as string | undefined;
      if (url && key) {
        // Straight from Supabase when the Worker has the address and key as runtime variables.
        const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/content_version?id=eq.1&select=version`, {
          headers: { apikey: key, authorization: `Bearer ${key}` },
        });
        if (r.ok) v = String(((await r.json()) as { version?: number }[])[0]?.version ?? '');
      } else {
        // Otherwise through the app, which has them built in (app/api/content-version).
        const r: Response = await handler.fetch(new Request(new URL('/api/content-version', req.url)), env, ctx);
        if (r.ok) v = (await r.text()).trim();
      }
      if (!/^\d+$/.test(v)) return null;
      version = { value: v, at: Date.now() };
      return v;
    } catch {
      return null;
    } finally {
      pending = null;
    }
  })();
  return pending;
}

let dayFormat: Intl.DateTimeFormat | null = null;
const today = () => (dayFormat ??= new Intl.DateTimeFormat('en-CA', { timeZone: SITE.timeZone })).format(new Date());

/** Short stable hash, for long header values in the cache key. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** Everything a page's content can depend on, as one cache address. */
function cacheKey(req: Request, v: string) {
  const url = new URL(req.url);
  const h = req.headers;
  const variant = [
    /text\/markdown/i.test(h.get('accept') ?? '') ? 'md' : '',     // Markdown for AI tools
    h.get('rsc') ? 'rsc' : '',                                     // Next.js client navigation
    h.get('next-router-prefetch') ? 'pf' : '',
    h.get('next-router-segment-prefetch') ? `seg-${hash(h.get('next-router-segment-prefetch')!)}` : '',
    h.get('next-router-state-tree') ? `st-${hash(h.get('next-router-state-tree')!)}` : '',
    h.get('next-url') ? `nu-${hash(h.get('next-url')!)}` : '',
  ].filter(Boolean).join('.') || 'html';
  return new Request(`https://page-cache.invalid/${v}/${today()}/${variant}/${url.host}${url.pathname}${url.search}`);
}

/** Builds the page as before; `why` says in a header why it didn't come from the cache. */
async function pass(req: Request, env: Env, ctx: Ctx, why: string): Promise<Response> {
  const res: Response = await handler.fetch(req, env, ctx);
  if (!why) return res;
  const out = new Response(res.body, res);
  out.headers.set('x-lot-cache', why);
  return out;
}

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url);
    const cookie = req.headers.get('cookie') ?? '';
    const cacheable = req.method === 'GET' && !SKIP.test(url.pathname) && !/(?:^|;\s*)sb-/.test(cookie)
      && typeof caches !== 'undefined';
    if (!cacheable) return pass(req, env, ctx, req.method !== 'GET' ? '' : /(?:^|;\s*)sb-/.test(cookie) ? 'BYPASS signed-in' : 'BYPASS');

    const v = await contentVersion(req, env, ctx);
    if (!v) return pass(req, env, ctx, 'OFF no-version');

    const key = cacheKey(req, v);
    const cache = (caches as unknown as { default: Cache }).default;
    const hit = await cache.match(key);
    if (hit) {
      const res = new Response(hit.body, hit);
      // Browsers get the page's own rules back, not the cache's 7 days.
      const own = res.headers.get('x-lot-browser-cache');
      if (own) res.headers.set('cache-control', own); else res.headers.delete('cache-control');
      res.headers.delete('x-lot-browser-cache');
      res.headers.set('x-lot-cache', 'HIT');
      return res;
    }

    const res: Response = await handler.fetch(req, env, ctx);
    if (res.status !== 200 || res.headers.has('set-cookie')) return res;

    // Keep a copy for Cloudflare's cache; the visitor's browser still revalidates as before.
    const copy = new Response(res.clone().body, res);
    copy.headers.set('x-lot-browser-cache', res.headers.get('cache-control') ?? '');
    copy.headers.set('cache-control', `public, max-age=${KEEP_SECONDS}`);
    copy.headers.delete('x-lot-cache');
    ctx.waitUntil(cache.put(key, copy).catch(() => {}));

    const out = new Response(res.body, res);
    out.headers.set('x-lot-cache', 'MISS');
    return out;
  },
};
