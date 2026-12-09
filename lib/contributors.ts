import 'server-only';
import { cache } from 'react';
import { isSupabaseConfigured } from './supabase/config';
import { createSupabasePublic } from './supabase/server';
import { getLocalizedData } from './data';
import { eventPath } from './slug';
import { AR_MONTHS, EN_MONTHS, type Lang } from './i18n';
import demo from '@/data/demo-contributors.json';

export const GROUPS = ['team', 'translator', 'community', 'supporter', 'partner'] as const;
export type Group = (typeof GROUPS)[number];
export const GROUP_LABEL: Record<Group, string> = {
  team: 'Editorial team', translator: 'Translator', community: 'Community contributor', supporter: 'Supporter', partner: 'Partner organisation',
};
export const PLATFORMS = ['Website', 'LinkedIn', 'X', 'Facebook', 'Instagram', 'YouTube', 'GitHub', 'Google Scholar', 'ORCID', 'Academia.edu', 'Other'] as const;
export type Kind = 'site' | 'online' | 'offline';

export type ContributionRow = {
  id?: string; kind: Kind; description: string; description_ar: string | null;
  event_id: string | null; url: string | null; happened_on: string | null; position?: number;
};
export type ContributorRow = {
  id: string; name: string; name_ar: string | null; grp: Group; role: string | null; role_ar: string | null;
  photo_url: string | null; links: { platform: string; url: string }[];
  consent: boolean; consent_note: string | null; anonymous: boolean; visible: boolean;
  submission_id?: string | null; created_at: string; updated_at: string;
  contributions: ContributionRow[];
};

/** What the public page shows for one contribution, in the page's language. */
export type ShownContribution = { text: string; textLang: Lang; kind: Kind; href: string | null; linkText: string | null; linkLang: Lang; external: boolean; when: string | null };
export type ShownContributor = {
  id: string; name: string; nameLang: Lang; role: string | null; roleLang: Lang; grp: Group;
  photo: string | null; main: string | null; links: { platform: string; url: string }[];
  contributions: ShownContribution[]; latest: string;
};

export function monthLabel(d: string | null, lang: Lang) {
  if (!d) return null;
  const [y, m] = d.split('-').map(Number);
  if (!y || !m) return null;
  return `${(lang === 'ar' ? AR_MONTHS : EN_MONTHS)[m - 1]} ${y}`;
}

/** Only http(s) links reach the page. */
export const safeUrl = (u: string | null | undefined) => (u && /^https?:\/\/[^\s]+$/i.test(u) ? u : null);

const getRows = cache(async (): Promise<{ rows: ContributorRow[]; stats: { contributors: number; anonymous: number; contributions: number; translations: number } }> => {
  if (!isSupabaseConfigured()) {
    const rows = demo as unknown as ContributorRow[];
    return { rows, stats: { contributors: rows.length + 3, anonymous: 3, contributions: rows.reduce((n, r) => n + r.contributions.length, 0), translations: 3 } };
  }
  const sb = createSupabasePublic();
  const [c, s] = await Promise.all([
    sb.from('contributors').select('id,name,name_ar,grp,role,role_ar,photo_url,links,created_at,updated_at,contributions(id,kind,description,description_ar,event_id,url,happened_on,position)'),
    sb.rpc('contributor_stats'),
  ]);
  // Table not created yet (migration not run): show the page empty rather than fail.
  if (c.error) return { rows: [], stats: { contributors: 0, anonymous: 0, contributions: 0, translations: 0 } };
  return { rows: (c.data ?? []) as any, stats: (s.data as any) ?? { contributors: 0, anonymous: 0, contributions: 0, translations: 0 } };
});

/** Everyone listed publicly, newest contribution first, grouped, in the page's language. */
export async function getPublicContributors(lang: Lang) {
  const [{ rows, stats }, data] = await Promise.all([getRows(), getLocalizedData(lang)]);
  const byId = new Map(data.events.flatMap((e) => [[e.id, e], [`slug:${e.slug}`, e]] as const)); // slug: keys are for local demo data
  const shown: ShownContributor[] = rows.map((r) => {
    const ar = lang === 'ar';
    const contributions = [...(r.contributions ?? [])]
      .sort((a, b) => (b.happened_on ?? '').localeCompare(a.happened_on ?? '') || (a.position ?? 0) - (b.position ?? 0))
      .map((k): ShownContribution => {
        const ev = k.kind === 'site' && k.event_id ? byId.get(k.event_id) : undefined;
        const text = ar && k.description_ar ? k.description_ar : k.description;
        const url = safeUrl(k.url);
        return {
          text, textLang: ar && k.description_ar ? 'ar' : 'en', kind: k.kind,
          href: ev ? eventPath(ev) : url,
          linkText: ev ? ev.title : null,
          linkLang: ev && ar && ev.translated === false ? 'en' : lang,
          external: !ev && !!url,
          when: monthLabel(k.happened_on, lang),
        };
      });
    const links = (Array.isArray(r.links) ? r.links : []).filter((l) => safeUrl(l?.url)).slice(0, 12);
    const latest = (r.contributions ?? []).map((k) => k.happened_on ?? '').sort().pop() || r.created_at.slice(0, 10);
    return {
      id: r.id, grp: r.grp,
      name: ar && r.name_ar ? r.name_ar : r.name, nameLang: ar && r.name_ar ? 'ar' : 'en',
      role: ar && r.role_ar ? r.role_ar : r.role, roleLang: ar && r.role_ar ? 'ar' : 'en',
      photo: safeUrl(r.photo_url), main: links[0]?.url ?? null, links, contributions, latest,
    };
  });
  shown.sort((a, b) => b.latest.localeCompare(a.latest) || a.name.localeCompare(b.name));
  const groups = Object.fromEntries(GROUPS.map((g) => [g, shown.filter((c) => c.grp === g)])) as Record<Group, ShownContributor[]>;
  return { groups, stats, total: shown.length };
}
