import { requireStaff } from '@/lib/auth';
import ActorsManager, { type LinkedEvent } from '@/components/admin/ActorsManager';
import { saveActor } from '@/app/admin/actions';

export default async function Actors() {
  const { supabase } = await requireStaff();
  const [{ data: actors }, { data: links }] = await Promise.all([
    supabase.from('actors').select('*').order('name'),
    supabase.from('event_actors').select('actor_id, events(id, slug, title, event_date, status, verification_status)'),
  ]);
  // Every actor's linked events, oldest first, loaded once so opening a row is instant.
  const linked: Record<string, LinkedEvent[]> = {};
  (links ?? []).forEach((l: any) => {
    const e = Array.isArray(l.events) ? l.events[0] : l.events;
    if (e) (linked[l.actor_id] ??= []).push(e);
  });
  Object.values(linked).forEach((list) => list.sort((a, b) => a.event_date.localeCompare(b.event_date)));
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl font-medium">Historical actors</h1>
      <p className="mb-6 mt-1 text-sm text-ink-mute">Individuals, institutions, political groups and organisations. Actors are also created automatically when typed into an event form. Edit any rows and save them together, or tick rows to delete them together. Click an event count to see the events linked to that actor. Deleting an actor removes it from all events.</p>
      <ActorsManager actors={actors ?? []} linked={linked} save={saveActor} />
    </div>
  );
}
