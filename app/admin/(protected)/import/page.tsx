import { requireStaff } from '@/lib/auth';
import { fetchReference } from '@/lib/data';
import ImportTool from '@/components/admin/ImportTool';

export default async function ImportPage() {
  const { supabase } = await requireStaff('editor');
  const [{ periods, categories }, existing] = await Promise.all([
    fetchReference(supabase),
    supabase.from('events').select('title,event_date'),
  ]);
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-serif text-3xl font-medium">Import events from a spreadsheet</h1>
      <p className="mt-1 max-w-3xl text-sm text-ink-mute">
        Add many events at once. Each row becomes one event, with its people and up to five sources. Nothing is saved until you
        check the preview and click Import.
      </p>
      <ImportTool periods={periods} categories={categories} existing={existing.data ?? []} />
    </div>
  );
}
