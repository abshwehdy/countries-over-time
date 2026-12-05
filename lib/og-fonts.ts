import 'server-only';

/**
 * Fonts for generated share images (public/og-fonts). On Cloudflare they are read from the
 * Worker's static assets; locally, from disk. Loaded once per server instance.
 */
async function load(file: string): Promise<ArrayBuffer> {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const { env } = await getCloudflareContext({ async: true });
    const assets = (env as unknown as { ASSETS?: { fetch: (u: string) => Promise<Response> } }).ASSETS;
    if (assets) {
      const res = await assets.fetch(`https://assets.local/og-fonts/${file}`);
      if (res.ok) return await res.arrayBuffer();
    }
  } catch { /* not on Cloudflare */ }
  const { readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const b = await readFile(join(process.cwd(), 'public', 'og-fonts', file));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

let cache: Promise<{ name: string; data: ArrayBuffer; weight: 400 | 500; style: 'normal' }[]> | null = null;

export function ogFonts() {
  cache ??= Promise.all([
    load('newsreader-500.ttf').then((data) => ({ name: 'Newsreader', data, weight: 500 as const, style: 'normal' as const })),
    load('ibm-plex-sans-400.ttf').then((data) => ({ name: 'Plex', data, weight: 400 as const, style: 'normal' as const })),
    load('ibm-plex-sans-500.ttf').then((data) => ({ name: 'Plex', data, weight: 500 as const, style: 'normal' as const })),
  ]).catch((e) => { cache = null; throw e; });
  return cache;
}
