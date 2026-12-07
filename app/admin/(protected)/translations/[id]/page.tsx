import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireTeam } from '@/lib/auth';
import { getTranslationForEdit } from '@/lib/translation-data';
import TranslationForm from '@/components/admin/TranslationForm';

export default async function EditTranslation({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, canPublish } = await requireTeam();
  const { id } = await params;
  const found = await getTranslationForEdit(supabase, id);
  if (!found) notFound();
  const { event, draft, published, missingTable } = found;
  const stale = !!published && published.en_hash !== event.en_hash;
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/translations" className="text-sm text-ink-mute hover:text-ink">← All translations</Link>
        <div className="flex gap-2">
          {canPublish && <Link href={`/admin/events/${event.id}`} className="btn-ghost">English entry</Link>}
          {event.status === 'published' && <a href={`/ar/events/${event.slug || event.id}`} target="_blank" rel="noopener" className="btn-ghost">Arabic page ↗</a>}
        </div>
      </div>
      <h1 className="font-serif text-3xl font-medium">{event.title}</h1>
      {missingTable && <p className="mt-3 rounded-md bg-oxblood-soft px-3 py-2 text-sm text-oxblood">Run supabase/migrations/0005_arabic.sql before translating.</p>}
      {stale && (
        <p className="mt-3 rounded-md border border-oxblood/30 bg-oxblood-soft px-3 py-2 text-sm text-oxblood">
          The English changed after this Arabic was published (last published {published!.published_at?.slice(0, 10)}). Compare the fields below, update the Arabic and publish again.
        </p>
      )}
      <TranslationForm
        event={event}
        initial={draft ?? published}
        hasDraft={!!draft}
        isLive={!!published}
        canPublish={canPublish}
        englishPublished={event.status === 'published'}
      />
    </div>
  );
}
