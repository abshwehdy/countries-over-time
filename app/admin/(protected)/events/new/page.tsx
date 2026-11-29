import { requireStaff } from '@/lib/auth';
import { fetchReference } from '@/lib/data';
import EventForm from '@/components/admin/EventForm';

export default async function NewEvent() {
  const { supabase } = await requireStaff();
  const [{ periods, categories }, actors] = await Promise.all([fetchReference(supabase), supabase.from('actors').select('id,name').order('name')]);
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 font-serif text-3xl font-medium">New historical event</h1>
      <EventForm periods={periods} categories={categories} knownActors={actors.data ?? []} />
    </div>
  );
}
