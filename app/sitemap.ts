import type { MetadataRoute } from 'next';
import { getArchiveData, getPublicPeople } from '@/lib/data';
import { eventPath, periodPath } from '@/lib/slug';
import { abs } from '@/lib/seo';
import { localizeData } from '@/lib/data';

// Each Arabic page is listed with its English twin as an alternate. Untranslated
// event pages are left out: they canonicalise to the English page.
const both = (en: string, ar: string) => ({ alternates: { languages: { en: abs(en), ar: abs(ar) } } });

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [data, people] = await Promise.all([getArchiveData(), getPublicPeople()]);
  const { events, periods } = data;
  const ar = localizeData(data, 'ar');
  const latest = events.reduce((m, e) => (e.updated_at > m ? e.updated_at : m), '1970-01-01');
  return [
    { url: abs('/'), lastModified: latest, changeFrequency: 'weekly', priority: 1, ...both('/', '/ar') },
    { url: abs('/ar'), lastModified: latest, changeFrequency: 'weekly', priority: 0.9, ...both('/', '/ar') },
    { url: abs('/events'), lastModified: latest, changeFrequency: 'weekly', priority: 0.8, ...both('/events', '/ar/events') },
    { url: abs('/ar/events'), lastModified: latest, changeFrequency: 'weekly', priority: 0.7, ...both('/events', '/ar/events') },
    { url: abs('/sources'), lastModified: latest, changeFrequency: 'weekly', priority: 0.6 },
    { url: abs('/embed-timeline'), changeFrequency: 'monthly', priority: 0.4 },
    { url: abs('/data'), lastModified: latest, changeFrequency: 'monthly', priority: 0.5 },
    { url: abs('/suggest'), changeFrequency: 'yearly', priority: 0.3 },
    { url: abs('/about'), changeFrequency: 'yearly', priority: 0.4, ...both('/about', '/ar/about') },
    { url: abs('/ar/about'), changeFrequency: 'yearly', priority: 0.4, ...both('/about', '/ar/about') },
    { url: abs('/contributors'), changeFrequency: 'monthly', priority: 0.4, ...both('/contributors', '/ar/contributors') },
    { url: abs('/ar/contributors'), changeFrequency: 'monthly', priority: 0.3, ...both('/contributors', '/ar/contributors') },
    ...periods.filter((p) => periodPath(p)).map((p) => ({ url: abs(periodPath(p)!), changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...events.map((e) => ({ url: abs(eventPath(e)), lastModified: e.updated_at, priority: 0.6 })),
    ...people.map((p) => ({ url: abs(`/actors/${p.slug}`), lastModified: p.updated, priority: 0.5 })),
    ...ar.periods.filter((p) => periodPath(p)).map((p) => ({ url: abs(periodPath(p)!), changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...ar.events.filter((e) => e.translated !== false && !e.en_fields?.length).map((e) => ({
      url: abs(eventPath(e)), lastModified: e.ar?.updated_at ?? e.updated_at, priority: 0.5,
      ...both(eventPath({ ...e, lang: undefined }), eventPath(e)),
    })),
    ...people.map((p) => ({ url: abs(`/ar/actors/${p.slug}`), lastModified: p.updated, priority: 0.4 })),
  ];
}
