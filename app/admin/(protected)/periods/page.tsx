import { requireStaff } from '@/lib/auth';
import ReferenceEditor from '@/components/admin/ReferenceEditor';
import { deletePeriod, savePeriod } from '@/app/admin/actions';

export default async function Periods() {
  const { supabase, role } = await requireStaff();
  const [{ data: periods }, { data: ev }] = await Promise.all([
    supabase.from('historical_periods').select('*').order('display_order'),
    supabase.from('events').select('period_id'),
  ]);
  const usage: Record<string, number> = {};
  (ev ?? []).forEach((e) => e.period_id && (usage[e.period_id] = (usage[e.period_id] ?? 0) + 1));
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl font-medium">Historical periods</h1>
      <p className="mb-6 mt-1 text-sm text-ink-mute">Periods group events on the timeline. Leave “End year” empty for a period that continues to the present.{role !== 'admin' && ' Only administrators can change periods.'}</p>
      <ReferenceEditor items={periods ?? []} usage={usage} save={savePeriod} remove={deletePeriod} canEdit={role === 'admin'} newLabel="Add a period"
        fields={[
          { name: 'name', label: 'Name', required: true, span: 5 },
          { name: 'start_year', label: 'Start year', type: 'number', required: true, span: 2 },
          { name: 'end_year', label: 'End year', type: 'number', span: 2 },
          { name: 'display_order', label: 'Order', type: 'number', required: true, span: 1 },
          { name: 'color', label: 'Colour', type: 'color', span: 2 },
          { name: 'description', label: 'Description', type: 'textarea', span: 12 },
        ]} />
    </div>
  );
}
