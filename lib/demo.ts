import 'server-only';
import { createHash } from 'node:crypto';
import demo from '@/data/demo.json';
import demoAr from '@/data/demo-ar.json';
import type { ArchiveData, Category, Period, TimelineEvent } from './types';
import { slugify } from './slug';

/** Same ids as `md5('<ns>:<key>')::uuid` in supabase/seed.sql, so links match in both modes. */
const uuid = (s: string) => {
  const h = createHash('md5').update(s).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

export function getDemoData(): ArchiveData {
  const periods: Period[] = demo.periods.map((p) => ({
    id: uuid(`period:${p.key}`), slug: slugify(p.name), name: p.name, start_year: p.start_year, end_year: p.end_year,
    description: p.description, color: p.color, display_order: p.display_order,
    name_ar: (demoAr.periods as Record<string, { name: string; description: string | null }>)[p.key]?.name ?? null,
    description_ar: (demoAr.periods as Record<string, { name: string; description: string | null }>)[p.key]?.description ?? null,
  }));
  const categories: Category[] = demo.categories.map((c) => ({
    id: uuid(`category:${c.name}`), name: c.name, description: c.description, color: c.color,
    name_ar: (demoAr.categories as Record<string, string>)[c.name] ?? null,
  }));
  const now = new Date().toISOString();
  const events: TimelineEvent[] = demo.events.map((e: any) => ({
    id: uuid(`event:${e.key}`),
    slug: slugify(`${e.event_date.slice(0, 4)} ${e.title}`),
    title: e.title,
    event_date: e.event_date,
    date_precision: e.date_precision,
    date_label: e.date_label ?? null,
    short_description: e.short_description ?? null,
    full_description: e.full_description ?? null,
    contested_notes: e.contested_notes ?? null,
    period_id: periods.find((p) => p.id === uuid(`period:${e.period}`))?.id ?? null,
    category_id: categories.find((c) => c.name === e.category)?.id ?? null,
    location: e.location ?? null,
    tags: e.tags ?? [],
    image_url: null, image_caption: null, image_attribution: null,
    verification_status: e.verification_status,
    is_demo: true,
    is_featured: !!e.is_featured,
    status: 'published',
    created_at: now, updated_at: now,
    actors: (e.actors as string[]).map((name) => ({ id: uuid(`actor:${name.toLowerCase()}`), slug: slugify(name), name, name_ar: (demoAr.actors as Record<string, string>)[name] ?? null })),
    resources: (e.resources ?? []).map((r: any) => ({
      title: r.title, url: r.url, resource_type: r.resource_type,
      publisher: r.publisher ?? null, publication_date: r.publication_date ?? null,
    })),
    ar: (() => {
      const a = (demoAr.events as Record<string, any>)[e.key];
      return a ? { title: a.title, date_label: a.date_label ?? null, short_description: a.short_description ?? null, full_description: a.full_description ?? null,
        contested_notes: a.contested_notes ?? null, location: a.location ?? null, image_caption: null, updated_at: now } : null;
    })(),
  }));
  return { events, periods, categories, source: 'demo' };
}
