import type { MetadataRoute } from 'next';
import { getArchiveData, getPublicPeople } from '@/lib/data';
import { eventPath, periodPath } from '@/lib/slug';
import { abs } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ events, periods }, people] = await Promise.all([getArchiveData(), getPublicPeople()]);
  const latest = events.reduce((m, e) => (e.updated_at > m ? e.updated_at : m), '1970-01-01');
  return [
    { url: abs('/'), lastModified: latest, changeFrequency: 'weekly', priority: 1 },
    { url: abs('/events'), lastModified: latest, changeFrequency: 'weekly', priority: 0.8 },
    { url: abs('/sources'), lastModified: latest, changeFrequency: 'weekly', priority: 0.6 },
    { url: abs('/embed-timeline'), changeFrequency: 'monthly', priority: 0.4 },
    { url: abs('/data'), lastModified: latest, changeFrequency: 'monthly', priority: 0.5 },
    { url: abs('/suggest'), changeFrequency: 'yearly', priority: 0.3 },
    { url: abs('/about'), changeFrequency: 'yearly', priority: 0.4 },
    ...periods.filter((p) => periodPath(p)).map((p) => ({ url: abs(periodPath(p)!), changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...events.map((e) => ({ url: abs(eventPath(e)), lastModified: e.updated_at, priority: 0.6 })),
    ...people.map((p) => ({ url: abs(`/people/${p.slug}`), lastModified: p.updated, priority: 0.5 })),
  ];
}
