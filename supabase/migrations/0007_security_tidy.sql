-- 0007: security tidy-up flagged by the Supabase security advisor.
-- Safe to run more than once. Changes permissions only; no data is touched.

-- 1. Translation functions: signed-in team members only.
-- 0005 revoked them from "public", but Supabase also grants anon directly,
-- so anon could still call them (they refused non-team users inside anyway).
revoke all on function public.save_event_translation(uuid, text, jsonb, text) from public, anon;
revoke all on function public.save_name_translation(text, uuid, text, text) from public, anon;
grant execute on function public.save_event_translation(uuid, text, jsonb, text) to authenticated;
grant execute on function public.save_name_translation(text, uuid, text, text) to authenticated;

-- 2. Timestamp triggers: fix the search_path so they can't pick up look-alike
-- objects from another schema. Both only use now() and auth.uid().
alter function public.touch_event() set search_path = '';
alter function public.touch_submission() set search_path = '';
