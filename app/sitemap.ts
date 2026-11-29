import type { MetadataRoute } from 'next';
import { getArchiveData } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const { events } = await getArchiveData();
  return [
    { url: base, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/events`, changeFrequency: 'weekly', priority: 0.8 },
    ...events.map((e) => ({ url: `${base}/events/${e.id}`, lastModified: e.updated_at, priority: 0.6 })),
  ];
}
