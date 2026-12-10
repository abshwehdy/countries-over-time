import { SITE } from '@/site.config';
import { ImageResponse } from 'next/og';
import { NextResponse, type NextRequest } from 'next/server';
import { getPublicEvent } from '@/lib/data';
import { formatEventDate, periodFor } from '@/lib/dates';
import { ogFonts } from '@/lib/og-fonts';

export const dynamic = 'force-dynamic';

const INK = '#1a1c1e', SOFT = '#46494e', MUTE = '#72767c', OX = '#9b2c2c', RULE = '#e2e2de';

/** Title size by length, so long titles still fit in three lines. */
function titleSize(t: string) {
  const n = t.length;
  return n <= 38 ? 78 : n <= 60 ? 66 : n <= 90 ? 56 : n <= 120 ? 48 : 42;
}
const clip = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

/** The share image for one event: 1200×630, the brand's colours and type. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  // Drawing an image is costly, so on Cloudflare each finished image is kept in the edge cache.
  // The page links to it with ?v=<last edit>, so an edited entry gets a fresh image.
  const edge = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
  const cacheKey = new Request(req.url, { method: 'GET' });
  if (edge) {
    const hit = await edge.match(cacheKey).catch(() => undefined);
    if (hit) return hit;
  }
  const { slug } = await params;
  const found = await getPublicEvent(decodeURIComponent(slug)).catch(() => null);
  if (!found || found.event.verification_status === 'placeholder') return NextResponse.redirect(new URL('/og.png', req.url), 302);

  const { event: e, data } = found;
  const cat = data.categories.find((c) => c.id === e.category_id);
  const period = periodFor(e, data.periods);
  const title = clip(e.title, 150);

  // Where the event sits on a mini timeline, from the archive's first year to now.
  const years = data.events.map((x) => Number(x.event_date.slice(0, 4))).filter(Boolean);
  const year0 = Number(e.event_date.slice(0, 4));
  // Modern events sit on a 1900–today axis; earlier ones on an axis from the archive's first year.
  const start = year0 >= 1900 ? 1900 : Math.min(...years, year0);
  const end = Math.max(new Date().getFullYear(), ...years);
  const year = year0;
  const pos = end > start ? (year - start) / (end - start) : 0.5;
  const step = end - start > 200 ? 50 : 20;
  const ticks: number[] = [];
  for (let y = Math.ceil(start / step) * step; y < end; y += step) if (y > start) ticks.push((y - start) / (end - start));
  const AXIS = 1056; // px, 72 → 1128

  const meta = [cat?.name, formatEventDate(e)].filter(Boolean).join('  ·  ');

  const image = new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: 'flex', flexDirection: 'column', background: '#fff', fontFamily: 'Plex', position: 'relative' }}>
        <div style={{ display: 'flex', height: 10, background: OX, width: '100%' }} />
        {/* Brand row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '40px 72px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
              <path d="M12 10C22 7 42 7 52 11C56 22 57 42 52 52C42 57 22 56 12 52C7 42 8 22 12 10Z" stroke="#C86D51" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.35" />
              <path d="M32 14C43 14 50 22 50 32C50 43 41 50 31 50C21 50 15 42 15 33C15 24 22 19 30 19C37 19 42 24 42 31C42 37 37 41 31 41C26 41 23 37 23 32" stroke="#C86D51" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="32" cy="14" r="2.5" fill="#1F1D1B" />
              <circle cx="48" cy="39" r="2.5" fill="#1F1D1B" />
              <circle cx="17" cy="40" r="2.5" fill="#1F1D1B" />
              <circle cx="31" cy="19" r="2" fill="#D99B52" />
              <circle cx="31" cy="32" r="3.5" fill="#C86D51" />
            </svg>
            <div style={{ display: 'flex', fontFamily: 'Newsreader', fontSize: 30, color: INK, marginLeft: 10 }}>{SITE.name.en}</div>
          </div>
          {period && <div style={{ display: 'flex', fontSize: 22, color: MUTE }}>{period.name}</div>}
        </div>

        {/* Event */}
        <div style={{ display: 'flex', flexDirection: 'column', padding: '0 72px', flexGrow: 1, justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 26, fontWeight: 500, color: SOFT }}>
            {cat && <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, background: cat.color ?? SOFT, marginRight: 14 }} />}
            {meta}
          </div>
          <div style={{ display: 'flex', fontFamily: 'Newsreader', fontSize: titleSize(title), lineHeight: 1.08, color: INK, marginTop: 18, letterSpacing: -0.5, maxWidth: 1020 }}>
            {title}
          </div>
          {e.location && <div style={{ display: 'flex', fontSize: 24, color: MUTE, marginTop: 20 }}>{clip(e.location, 80)}</div>}
        </div>

        {/* Mini timeline */}
        <div style={{ display: 'flex', flexDirection: 'column', padding: '0 72px 44px' }}>
          <div style={{ display: 'flex', position: 'relative', height: 52, width: AXIS }}>
            <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, top: 44, height: 4, background: RULE, borderRadius: 2 }} />
            {ticks.map((t) => (
              <div key={t} style={{ display: 'flex', position: 'absolute', left: Math.round(t * AXIS) - 1, top: 36, width: 3, height: 8, background: RULE }} />
            ))}
            <div style={{ display: 'flex', position: 'absolute', left: Math.round(pos * (AXIS - 6)), top: 18, width: 6, height: 28, background: OX }} />
            <div style={{ display: 'flex', position: 'absolute', left: Math.round(pos * (AXIS - 6)) - 11, top: 0, width: 28, height: 28, borderRadius: 14, background: OX, border: '5px solid #fff' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 20, color: MUTE }}>
            <div style={{ display: 'flex' }}>{start}</div>
            <div style={{ display: 'flex', color: INK, fontWeight: 500 }}>{SITE.domain}</div>
            <div style={{ display: 'flex' }}>{end}</div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await ogFonts() },
  );
  image.headers.set('Cache-Control', 'public, max-age=86400, s-maxage=2592000');
  if (edge && req.nextUrl.searchParams.has('v')) {
    const body = await image.arrayBuffer();
    const res = new Response(body, { headers: image.headers });
    await edge.put(cacheKey, res.clone()).catch(() => undefined);
    return res;
  }
  return image;
}
