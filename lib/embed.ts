import { SITE } from '@/site.config';
import type { ArchiveData } from './types';
import { eventYear, periodFor } from './dates';
import { slugify } from './slug';

export type EmbedOptions = { period?: string; categories?: string[]; from?: number; to?: number; theme?: 'light' | 'dark' | 'auto'; title?: string };

/** Reads embed options from a URL's query string. */
export function parseEmbedOptions(sp: Record<string, string | string[] | undefined>): EmbedOptions {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) ?? '';
  const year = (k: string) => (/^\d{3,4}$/.test(one(k)) ? Number(one(k)) : undefined);
  const theme = one('theme');
  return {
    period: one('period') || undefined,
    categories: one('category') ? one('category').split(',').map((s) => s.trim()).filter(Boolean) : undefined,
    from: year('from'),
    to: year('to'),
    theme: theme === 'light' || theme === 'dark' ? theme : 'auto',
    title: one('title').slice(0, 120) || undefined,
  };
}

/** The events, periods and heading an embed shows for the given options. */
export function selectEmbed(data: ArchiveData, o: EmbedOptions) {
  const period = o.period ? data.periods.find((p) => p.slug === o.period) : undefined;
  const cats = o.categories?.length ? data.categories.filter((c) => o.categories!.includes(slugify(c.name))) : [];
  const events = data.events.filter((e) => {
    if (e.verification_status === 'placeholder') return false;
    const y = eventYear(e);
    if (period && periodFor(e, data.periods)?.id !== period.id) return false;
    if (cats.length && !cats.some((c) => c.id === e.category_id)) return false;
    if (o.from && y < o.from) return false;
    if (o.to && y > o.to) return false;
    return true;
  });
  const years = events.map(eventYear);
  const lo = Math.min(...years), hi = Math.max(...years);
  const span = years.length ? (lo === hi ? String(lo) : `${lo}–${hi}`) : '';
  const heading = o.title || [period?.name ?? `Timeline of modern ${SITE.country.en}`, cats.length ? cats.map((c) => c.name).join(', ') : null].filter(Boolean).join(' · ');
  return { events, period, cats, heading, span };
}

/** The address of an embed with these options (only non-default values). */
export function embedQuery(o: EmbedOptions) {
  const q = new URLSearchParams();
  if (o.period) q.set('period', o.period);
  if (o.categories?.length) q.set('category', o.categories.join(','));
  if (o.from) q.set('from', String(o.from));
  if (o.to) q.set('to', String(o.to));
  if (o.theme && o.theme !== 'auto') q.set('theme', o.theme);
  if (o.title) q.set('title', o.title);
  const s = q.toString();
  return s ? `?${s}` : '';
}
