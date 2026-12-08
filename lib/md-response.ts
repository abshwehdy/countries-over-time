import 'server-only';
import { abs } from './seo';

/**
 * Markdown responses are cached for an hour: in the Worker's memory and, on Cloudflare,
 * in the edge cache, so heavy crawling costs almost no processing time. Edits show up
 * within the hour.
 */
const TTL = 3600;
const memory = new Map<string, { body: string; at: number }>();

type Edge = { match(k: Request): Promise<Response | undefined>; put(k: Request, r: Response): Promise<void> };
const edge = (): Edge | null => {
  try { return ((globalThis as any).caches?.default as Edge) ?? null; } catch { return null; }
};

export async function markdownResponse(
  key: string,
  build: () => Promise<string | null>,
  opts: { canonical?: string; contentType?: string } = {},
) {
  const headers = {
    'Content-Type': `${opts.contentType ?? 'text/markdown'}; charset=utf-8`,
    'Cache-Control': `public, max-age=${TTL}, s-maxage=${TTL}`,
    'Vary': 'Accept',
    'X-Content-Type-Options': 'nosniff',
    // Search engines should index the web page, not this copy of it.
    ...(opts.canonical ? { Link: `<${abs(opts.canonical)}>; rel="canonical"` } : {}),
  };
  const cacheKey = new Request(abs(`/__md-cache${key}`));
  const now = Date.now();

  const hit = memory.get(key);
  if (hit && now - hit.at < TTL * 1000) return new Response(hit.body, { headers });
  const cache = edge();
  if (cache) {
    const cached = await cache.match(cacheKey).catch(() => undefined);
    if (cached) {
      const body = await cached.text();
      memory.set(key, { body, at: now });
      return new Response(body, { headers });
    }
  }

  const body = await build();
  if (body === null) return new Response('Not found\n', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (memory.size > 500) memory.clear();
  memory.set(key, { body, at: now });
  if (cache) await cache.put(cacheKey, new Response(body, { headers })).catch(() => {});
  return new Response(body, { headers });
}
