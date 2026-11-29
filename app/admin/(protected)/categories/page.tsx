import { requireStaff } from '@/lib/auth';
import ReferenceEditor from '@/components/admin/ReferenceEditor';
import { deleteCategory, saveCategory } from '@/app/admin/actions';

export default async function Categories() {
  const { supabase, role } = await requireStaff();
  const [{ data: cats }, { data: ev }] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    supabase.from('events').select('category_id'),
  ]);
  const usage: Record<string, number> = {};
  (ev ?? []).forEach((e) => e.category_id && (usage[e.category_id] = (usage[e.category_id] ?? 0) + 1));
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl font-medium">Categories</h1>
      <p className="mb-6 mt-1 text-sm text-ink-mute">Used for filtering and marker colours on the timeline.{role !== 'admin' && ' Only administrators can change categories.'}</p>
      <ReferenceEditor items={cats ?? []} usage={usage} save={saveCategory} remove={deleteCategory} canEdit={role === 'admin'} newLabel="Add a category"
        fields={[
          { name: 'name', label: 'Name', required: true, span: 4 },
          { name: 'color', label: 'Colour', type: 'color', span: 3 },
          { name: 'description', label: 'Description', span: 5 },
        ]} />
    </div>
  );
}
