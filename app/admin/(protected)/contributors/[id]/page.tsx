import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import ContributorForm from '@/components/admin/ContributorForm';
import { PLATFORMS } from '@/lib/contributors';
import { eventOptions, fromSubmission, toInput } from '@/lib/contributor-admin';
import { deleteContributor } from '@/app/admin/contributor-actions';
import ConfirmButton from '@/components/admin/ConfirmButton';

export default async function EditContributor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const { supabase } = await requireStaff();
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  const [{ data }, events, pre] = await Promise.all([
    supabase.from('contributors').select('*,contributions(*)').eq('id', id).maybeSingle(),
    eventOptions(supabase),
    fromSubmission(supabase, from),
  ]);
  if (!data) notFound();
  const initial = toInput(data);
  if (pre) initial.contributions = [pre.contribution, ...initial.contributions];
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/contributors" className="text-sm text-ink-mute hover:text-ink">← All contributors</Link>
        <ConfirmButton action={deleteContributor.bind(null, id)} label="Delete contributor" confirmLabel="Delete them and their contributions" />
      </div>
      <h1 className="mt-2 font-serif text-3xl font-medium">{data.name}</h1>
      <ContributorForm events={events} platforms={PLATFORMS} initial={initial}
        notice={pre && <p className="card border-pine/30 bg-pine-soft/50 p-4 text-sm text-ink-soft">Added the contribution from their suggestion at the top of the list. Check it and save.</p>} />
    </div>
  );
}
