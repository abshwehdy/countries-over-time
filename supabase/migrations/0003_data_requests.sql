-- =====================================================================
-- Libya Over Time: data download requests
-- Run once in the Supabase SQL Editor (safe to run again).
--
-- Visitors fill in a short form before downloading the dataset as CSV.
-- The form goes through request_data_download(); the download link
-- carries a private token checked by redeem_data_download().
-- Visitors can never read this table; only staff can.
-- =====================================================================

create table if not exists public.data_requests (
  id                  uuid primary key default gen_random_uuid(),
  token               uuid not null unique default gen_random_uuid(),
  name                text not null check (char_length(name) between 1 and 120),
  email               text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organisation        text check (organisation is null or char_length(organisation) <= 200),
  role                text not null check (role in ('student', 'researcher', 'journalist', 'educator', 'ngo', 'government', 'developer', 'other')),
  country             text check (country is null or char_length(country) <= 100),
  purpose             text not null check (char_length(purpose) between 10 and 2000),
  wants_updates       boolean not null default false,
  download_count      int not null default 0,
  last_downloaded_at  timestamptz,
  created_at          timestamptz not null default now()
);
create index if not exists data_requests_created_idx on public.data_requests (created_at desc);
create index if not exists data_requests_email_idx on public.data_requests (lower(email));

alter table public.data_requests enable row level security;

drop policy if exists data_requests_staff_read on public.data_requests;
create policy data_requests_staff_read on public.data_requests for select using (public.is_staff());
drop policy if exists data_requests_admin_delete on public.data_requests;
create policy data_requests_admin_delete on public.data_requests for delete using (public.is_admin());
-- No insert/update policies: visitors can only write through the functions below.

-- Records a request and returns the private download token.
create or replace function public.request_data_download(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(payload->>'email'));
  v_token uuid;
begin
  -- Simple abuse limits: 5 requests per email per hour, 300 per hour overall.
  if (select count(*) from public.data_requests where lower(email) = v_email and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.data_requests where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'Too many requests. Please try again later.' using errcode = 'P0001';
  end if;

  insert into public.data_requests (name, email, organisation, role, country, purpose, wants_updates)
  values (
    trim(payload->>'name'),
    v_email,
    nullif(trim(payload->>'organisation'), ''),
    payload->>'role',
    nullif(trim(payload->>'country'), ''),
    trim(payload->>'purpose'),
    coalesce((payload->>'wants_updates')::boolean, false)
  )
  returning token into v_token;
  return v_token;
end;
$$;

-- Checks a download token (valid for 7 days) and counts the download.
create or replace function public.redeem_data_download(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.data_requests
     set download_count = download_count + 1, last_downloaded_at = now()
   where token = p_token and created_at > now() - interval '7 days';
  return found;
end;
$$;

revoke all on function public.request_data_download(jsonb) from public;
revoke all on function public.redeem_data_download(uuid) from public;
grant execute on function public.request_data_download(jsonb) to anon, authenticated;
grant execute on function public.redeem_data_download(uuid) to anon, authenticated;
grant select, delete on public.data_requests to authenticated;
