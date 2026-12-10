import 'server-only';
import type { ArchiveData } from './types';
import type { StoryEvent, StoryPeriod } from '@/components/public/StoryMode';
import { formatEventDate, periodFor } from './dates';
import { eventPath } from './slug';

const trim = (s: string | null | undefined, n: number) => (!s ? null : s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);

/** The data for the Scroll view: newest first, so the page opens on the present and each scroll goes back in time. */
export function buildScrollView(data: ArchiveData, lang: 'en' | 'ar') {
  const periods: StoryPeriod[] = [...data.periods].sort((a, b) => b.start_year - a.start_year)
    .map((p) => ({ id: p.id, name: p.name, start: p.start_year, end: p.end_year, color: p.color ?? '#888', description: p.description }));
  const cats = Object.fromEntries(data.categories.map((c) => [c.id, c]));
  const events: StoryEvent[] = data.events
    .filter((e) => e.verification_status !== 'placeholder')
    .sort((a, b) => b.event_date.localeCompare(a.event_date))
    .map((e) => ({
      id: e.id, year: Number(e.event_date.slice(0, 4)), date: formatEventDate(e), title: e.title,
      summary: e.short_description ?? null, full: trim(e.full_description, 700), location: e.location ?? null,
      period: periodFor(e, data.periods)?.id ?? null, category: e.category_id ? cats[e.category_id]?.name ?? null : null,
      categoryId: e.category_id ?? null, color: e.category_id ? cats[e.category_id]?.color ?? null : null,
      verified: e.verification_status === 'verified', contested: !!e.contested_notes, href: eventPath(e),
      english: lang === 'ar' && e.translated === false,
    }));
  const categories = data.categories.filter((c) => events.some((e) => e.categoryId === c.id)).map((c) => ({ id: c.id, name: c.name, color: c.color ?? '#888' }));
  return { periods, events, categories };
}
