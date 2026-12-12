import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { LANG_HEADER, PATH_HEADER, hasArabic } from './lib/i18n';

const LOCAL = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/;
/** Pages that have a Markdown version. */
const MD_PAGES = /^(\/ar)?(\/|\/events|\/(events|periods|actors)\/[^/]+)?\/?$/;
/** True when the client asks for Markdown ahead of HTML (browsers never do). */
function prefersMarkdown(accept: string | null) {
  if (!accept || !/text\/markdown/i.test(accept)) return false;
  const q = (type: string) => {
    const m = accept.split(',').map((s) => s.trim()).find((s) => s.toLowerCase().startsWith(type));
    if (!m) return -1;
    const qm = /;\s*q=([\d.]+)/.exec(m);
    return qm ? parseFloat(qm[1]) : 1;
  };
  return q('text/markdown') >= q('text/html');
}

export async function middleware(request: NextRequest) {
  // 1. One public address: send visitors and crawlers from any other host
  //    (e.g. the old *.workers.dev address, or www.) to NEXT_PUBLIC_SITE_URL, keeping the path.
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.host;
  if (site && host && !LOCAL.test(host)) {
    try {
      const target = new URL(site);
      if (!LOCAL.test(target.host) && host !== target.host) {
        const to = new URL(request.nextUrl.pathname + request.nextUrl.search, target.origin);
        return NextResponse.redirect(to, 301);
      }
    } catch {
      /* invalid NEXT_PUBLIC_SITE_URL: skip */
    }
  }

  // 1b. Pages for people and organisations moved from /people/x to /actors/x
  //     (not every actor is a person). Old links, including /ar/ and .md, forward permanently.
  const moved = /^(\/ar)?\/people(\/[^/]+)$/.exec(request.nextUrl.pathname);
  if (moved) {
    const url = request.nextUrl.clone();
    url.pathname = `${moved[1] ?? ''}/actors${moved[2]}`;
    return NextResponse.redirect(url, 301);
  }

  // 2. Markdown versions for AI tools and other text readers: /events/x.md, or any content
  //    page requested with Accept: text/markdown, is served by app/md/[...path]/route.ts.
  const { pathname: p0 } = request.nextUrl;
  const wantsMd = /\.md$/i.test(p0) || (MD_PAGES.test(p0) && prefersMarkdown(request.headers.get('accept')));
  if (wantsMd && !p0.startsWith('/admin') && !p0.startsWith('/md/')) {
    const url = request.nextUrl.clone();
    const base = p0.replace(/\.md$/i, '').replace(/\/index$/, '').replace(/\/+$/, '');
    url.pathname = `/md${base || '/index'}`;
    url.search = '';
    return NextResponse.rewrite(url);
  }

  // 3. Languages. /ar/... serves the same page in Arabic: the request is rewritten to the
  //    English route with a language flag that the pages read. The flag is always set here,
  //    so a visitor can't choose it with a request header of their own.
  const { pathname, search } = request.nextUrl;
  if (pathname === '/ar' || pathname.startsWith('/ar/')) {
    const rest = pathname.slice(3) || '/';
    // Pages without an Arabic version (data download, suggestions, embeds…) open in English.
    if (!hasArabic(rest)) return NextResponse.redirect(new URL(rest + search, request.url), 302);
    const url = request.nextUrl.clone();
    url.pathname = rest;
    const headers = new Headers(request.headers);
    headers.set(LANG_HEADER, 'ar');
    headers.set(PATH_HEADER, pathname + search);
    return NextResponse.rewrite(url, { request: { headers } });
  }

  if (!pathname.startsWith('/admin')) {
    const headers = new Headers(request.headers);
    headers.set(LANG_HEADER, 'en');
    headers.set(PATH_HEADER, pathname + search);
    return NextResponse.next({ request: { headers } });
  }

  // 4. Admin area: require a signed-in session.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isLogin = request.nextUrl.pathname.startsWith('/admin/login');

  if (!url || !key) {
    if (!isLogin) return NextResponse.redirect(new URL('/admin/login', request.url));
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (!data.user && !isLogin) {
    const to = new URL('/admin/login', request.url);
    to.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(to);
  }
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

// Everything except static files and images.
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|xlsx|csv|txt)$).*)'],
};
