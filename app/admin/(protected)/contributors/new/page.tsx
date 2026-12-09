import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import ContributorForm from '@/components/admin/ContributorForm';
import { emptyContribution } from '@/lib/contributor-shared';
import { PLATFORMS } from '@/lib/contributors';
import { eventOptions, fromSubmission } from '@/lib/contributor-admin';

export default async function NewContributor({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { supabase } = await requireStaff();
  const { from } = await searchParams;
  const [events, pre] = await Promise.all([eventOptions(supabase), fromSubmission(supabase, from)]);
  const s = pre?.submission;
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/admin/contributors" className="text-sm text-ink-mute hover:text-ink">← All contributors</Link>
      <h1 className="mt-2 font-serif text-3xl font-medium">Add a contributor</h1>
      <ContributorForm
        events={events}
        platforms={PLATFORMS}
        initial={{
          name: s?.name ?? '', name_ar: '', grp: 'community', role: '', role_ar: '', photo_url: null, links: [{ platform: 'Website', url: '' }],
          consent: !!s?.credit_ok, consent_note: pre?.consentNote ?? '', anonymous: false, visible: true, submission_id: s?.id ?? null,
          contributions: [pre?.contribution ?? emptyContribution()],
        }}
        notice={pre && (
          <div className="card space-y-2 border-pine/30 bg-pine-soft/50 p-4 text-sm text-ink-soft">
            <p>Filled in from a suggestion{s?.name ? ` by ${s.name}` : ''}.{!s?.credit_ok && ' They did not tick "happy to be credited": ask them before showing their name.'}
              {pre.proposedTitle && <> They proposed a new entry, &ldquo;{pre.proposedTitle}&rdquo;: choose it below once it is published.</>}</p>
            {pre.existing.map((e) => (
              <p key={e.id}>Already listed? <Link href={`/admin/contributors/${e.id}?from=${s!.id}`} className="font-medium text-oxblood underline">Add this to {e.name}</Link> instead.</p>
            ))}
          </div>
        )}
      />
    </div>
  );
}
