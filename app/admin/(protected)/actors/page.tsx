import { requireStaff } from '@/lib/auth';
import ReferenceEditor from '@/components/admin/ReferenceEditor';
import { deleteActor, saveActor } from '@/app/admin/actions';

export default async function Actors() {
  const { supabase } = await requireStaff();
  const [{ data: actors }, { data: links }] = await Promise.all([
    supabase.from('actors').select('*').order('name'),
    supabase.from('event_actors').select('actor_id'),
  ]);
  const usage: Record<string, number> = {};
  (links ?? []).forEach((l) => (usage[l.actor_id] = (usage[l.actor_id] ?? 0) + 1));
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl font-medium">Historical actors</h1>
      <p className="mb-6 mt-1 text-sm text-ink-mute">Individuals, institutions, political groups and organisations. Actors are also created automatically when typed into an event form. Deleting an actor removes it from all events.</p>
      <ReferenceEditor items={actors ?? []} usage={usage} save={saveActor} remove={deleteActor} newLabel="Add an actor"
        fields={[
          { name: 'name', label: 'Name', required: true, span: 4 },
          { name: 'description', label: 'Description (optional)', span: 8 },
        ]} />
    </div>
  );
}
