import type { ArchiveData, ResourceType } from './types';
import { formatShortDate, sortChronological } from './dates';
import { eventPath } from './slug';
import { hostname, safeUrl } from './url';

export type LibrarySource = {
  key: string;
  title: string;
  url: string;
  host: string;
  type: ResourceType;
  publisher: string | null;
  date: string | null; // publication date as entered (YYYY, YYYY-MM or YYYY-MM-DD)
  year: number | null;
  citedBy: { title: string; path: string; date: string }[];
};

/** The same source cited by several entries is listed once: match on the address, ignoring trivial differences. */
function urlKey(u: string) {
  try {
    const x = new URL(u);
    x.hash = '';
    const host = x.hostname.replace(/^www\./, '').toLowerCase();
    return `${host}${x.pathname.replace(/\/+$/, '')}${x.search}`;
  } catch {
    return u.trim().toLowerCase();
  }
}

/** Every reference across the published archive (placeholders excluded), with the entries that cite it. */
export function buildSourcesLibrary(data: ArchiveData): LibrarySource[] {
  const map = new Map<string, LibrarySource>();
  for (const e of sortChronological(data.events.filter((x) => x.verification_status !== 'placeholder'), 'asc')) {
    for (const r of e.resources) {
      const url = safeUrl(r.url);
      if (!url) continue;
      const key = urlKey(url);
      let s = map.get(key);
      if (!s) {
        const year = r.publication_date ? Number(r.publication_date.slice(0, 4)) || null : null;
        s = { key, title: r.title, url, host: hostname(url), type: r.resource_type, publisher: r.publisher, date: r.publication_date, year, citedBy: [] };
        map.set(key, s);
      }
      if (!s.publisher && r.publisher) s.publisher = r.publisher;
      if (!s.citedBy.some((c) => c.path === eventPath(e))) s.citedBy.push({ title: e.title, path: eventPath(e), date: formatShortDate(e) });
    }
  }
  return [...map.values()].sort((a, b) => b.citedBy.length - a.citedBy.length || a.title.localeCompare(b.title));
}
