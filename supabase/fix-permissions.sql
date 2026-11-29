-- Run this in the Supabase SQL Editor if the site shows a permission error.
-- Safe to run more than once.
grant usage on schema public to anon, authenticated;
grant execute on function public.is_staff(), public.is_admin() to anon, authenticated;
grant select on public.historical_periods, public.categories, public.actors,
                public.events, public.event_actors, public.resources to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.save_event(jsonb), public.duplicate_event(uuid) to authenticated;
notify pgrst, 'reload schema';
