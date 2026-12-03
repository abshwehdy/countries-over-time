-- =====================================================================
-- Libya Over Time: "Suggest an event or correction" submissions
-- Run once in the Supabase SQL Editor (safe to run again).
--
-- Visitors submit through submit_suggestion(); they can never read
-- submissions. Staff read and update them; admins can delete them.
-- Each submission is also emailed to the contact address by the site.
-- =====================================================================

create table if not exists public.submissions (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('correction', 'new_event', 'source', 'other')),
  event_id      uuid references public.events (id) on delete set null,   -- the entry being corrected, if any
  event_title   text check (event_title is null or char_length(event_title) <= 200),  -- kept even if the event is deleted
  name          text check (name is null or char_length(name) <= 120),
  email         text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  title         text check (title is null or char_length(title) <= 200),          -- proposed event title
  event_date    text check (event_date is null or char_length(event_date) <= 80),  -- free text: "17 Dec 2015", "spring 1912"
  location      text check (location is null or char_length(location) <= 200),
  message       text not null check (char_length(message) between 10 and 5000),
  sources       text check (sources is null or char_length(sources) <= 3000),
  credit_ok     boolean not null default false,  -- may we thank them by name?
  status        text not null default 'new' check (status in ('new', 'in_progress', 'done', 'dismissed')),
  staff_notes   text check (staff_notes is null or char_length(staff_notes) <= 3000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists submissions_status_created_idx on public.submissions (status, created_at desc);

alter table public.submissions enable row level security;

drop policy if exists submissions_staff_read on public.submissions;
create policy submissions_staff_read on public.submissions for select using (public.is_staff());
drop policy if exists submissions_staff_update on public.submissions;
create policy submissions_staff_update on public.submissions for update using (public.is_staff()) with check (public.is_staff());
drop policy if exists submissions_admin_delete on public.submissions;
create policy submissions_admin_delete on public.submissions for delete using (public.is_admin());

create or replace function public.submit_suggestion(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(payload->>'email'));
  v_event uuid;
  v_title text;
  v_id uuid;
begin
  -- Abuse limits: 5 per email per hour, 200 per hour overall.
  if (select count(*) from public.submissions where lower(email) = v_email and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.submissions where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'Too many requests. Please try again later.' using errcode = 'P0001';
  end if;

  -- Only link to published events, and then take the title from the database.
  -- Without a linked entry, keep what the visitor typed in "Which entry?".
  if nullif(payload->>'event_id', '') is not null then
    select id, title into v_event, v_title from public.events
     where id = (payload->>'event_id')::uuid and status = 'published';
  end if;
  v_title := coalesce(v_title, left(nullif(trim(payload->>'event_title'), ''), 200));

  insert into public.submissions (kind, event_id, event_title, name, email, title, event_date, location, message, sources, credit_ok)
  values (
    payload->>'kind', v_event, v_title,
    nullif(trim(payload->>'name'), ''), v_email,
    nullif(trim(payload->>'title'), ''), nullif(trim(payload->>'event_date'), ''), nullif(trim(payload->>'location'), ''),
    trim(payload->>'message'), nullif(trim(payload->>'sources'), ''),
    coalesce((payload->>'credit_ok')::boolean, false)
  )
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.touch_submission() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end; $$;
drop trigger if exists submissions_touch on public.submissions;
create trigger submissions_touch before update on public.submissions for each row execute function public.touch_submission();

revoke all on function public.submit_suggestion(jsonb) from public;
grant execute on function public.submit_suggestion(jsonb) to anon, authenticated;
grant select, update, delete on public.submissions to authenticated;
