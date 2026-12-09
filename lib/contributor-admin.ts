import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ContributorInput } from '@/components/admin/ContributorForm';

export async function eventOptions(sb: SupabaseClient) {
  const { data } = await sb.from('events').select('id,title,event_date,status').neq('status', 'archived').order('event_date', { ascending: false });
  return (data ?? []).map((e: any) => ({ id: e.id, label: `${e.event_date.slice(0, 4)} · ${e.title}${e.status !== 'published' ? ' (not published)' : ''}` }));
}

const toMonth = (d: string | null) => (d ? d.slice(0, 7) : '');

export function toInput(r: any): ContributorInput {
  return {
    id: r.id, name: r.name ?? '', name_ar: r.name_ar ?? '', grp: r.grp ?? 'community', role: r.role ?? '', role_ar: r.role_ar ?? '',
    photo_url: r.photo_url ?? null, links: Array.isArray(r.links) ? r.links : [], consent: !!r.consent, consent_note: r.consent_note ?? '',
    anonymous: !!r.anonymous, visible: r.visible !== false, submission_id: r.submission_id ?? null,
    contributions: [...(r.contributions ?? [])].sort((a: any, b: any) => a.position - b.position).map((k: any) => ({
      kind: k.kind, description: k.description ?? '', description_ar: k.description_ar ?? '', event_id: k.event_id ?? '', url: k.url ?? '', month: toMonth(k.happened_on),
    })),
  };
}

const WHAT: Record<string, string> = {
  correction: 'Suggested a correction to', new_event: 'Suggested the entry', source: 'Added a source to', other: 'Contributed a suggestion on',
};
const WHAT_AR: Record<string, string> = {
  correction: 'اقترح تصحيحًا لـ', new_event: 'اقترح إضافة', source: 'أضاف مصدرًا إلى', other: 'قدّم اقتراحًا بشأن',
};

/** A contribution, and the person's details, prefilled from a suggestion sent through the site. */
export async function fromSubmission(sb: SupabaseClient, id: string | undefined) {
  if (!id) return null;
  const { data: s } = await sb.from('submissions').select('id,kind,event_id,event_title,title,name,credit_ok,created_at').eq('id', id).maybeSingle();
  if (!s) return null;
  const contribution = {
    kind: 'site' as const, description: WHAT[s.kind] ?? WHAT.other, description_ar: WHAT_AR[s.kind] ?? WHAT_AR.other,
    event_id: s.event_id ?? '', url: '', month: String(s.created_at).slice(0, 7),
  };
  const date = new Date(s.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const existing = s.name
    ? (await sb.from('contributors').select('id,name').ilike('name', s.name.trim()).limit(3)).data ?? []
    : [];
  return {
    submission: s,
    contribution,
    consentNote: s.credit_ok ? `Ticked "happy to be credited" on their suggestion of ${date}` : '',
    existing: existing as { id: string; name: string }[],
    proposedTitle: s.kind === 'new_event' ? (s.title as string | null) : null,
  };
}
