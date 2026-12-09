-- =====================================================================
-- Libya Over Time: contributors and supporters page (/contributors)
-- Run once in the Supabase SQL Editor (safe to run again).
--
--  * contributors: one row per person or organisation, with photo, links,
--    group, and English + Arabic name and role.
--  * contributions: what each did, on this site (linked to an entry),
--    elsewhere online (a link) or offline (no link needed).
--  * Nobody is shown publicly unless consent = true and visible = true.
--    Anonymous contributors are only counted, never named.
--  * Editors and admins write through save_contributor(); translators may
--    fill in the Arabic through save_contributor_arabic().
--  * Photos go in the public storage bucket "contributors".
-- =====================================================================

create table if not exists public.contributors (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 160),
  name_ar      text check (name_ar is null or char_length(name_ar) <= 160),
  grp          text not null default 'community' check (grp in ('team', 'translator', 'community', 'supporter', 'partner')),
  role         text check (role is null or char_length(role) <= 200),
  role_ar      text check (role_ar is null or char_length(role_ar) <= 200),
  photo_url    text check (photo_url is null or (char_length(photo_url) <= 1000 and photo_url ~* '^https://')),
  links        jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 12),
  consent      boolean not null default false,
  consent_note text check (consent_note is null or char_length(consent_note) <= 500),
  anonymous    boolean not null default false,
  visible      boolean not null default true,
  submission_id uuid references public.submissions (id) on delete set null,  -- where they first came from, if a suggestion
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.contributions (
  id             uuid primary key default gen_random_uuid(),
  contributor_id uuid not null references public.contributors (id) on delete cascade,
  kind           text not null check (kind in ('site', 'online', 'offline')),
  description    text not null check (char_length(description) between 1 and 600),
  description_ar text check (description_ar is null or char_length(description_ar) <= 600),
  event_id       uuid references public.events (id) on delete set null,
  url            text check (url is null or (char_length(url) <= 1000 and url ~* '^https?://')),
  happened_on    date,           -- first day of the month it happened
  position       int not null default 0,
  created_at     timestamptz not null default now()
);
create index if not exists contributions_contributor_idx on public.contributions (contributor_id, position);

alter table public.contributors enable row level security;
alter table public.contributions enable row level security;


drop policy if exists contributors_read on public.contributors;
create policy contributors_read on public.contributors for select
  using ((visible and consent and not anonymous) or public.is_team());
drop policy if exists contributions_read on public.contributions;
create policy contributions_read on public.contributions for select
  using (public.is_team() or exists (
    select 1 from public.contributors c where c.id = contributor_id and c.visible and c.consent and not c.anonymous));
-- No write policies: all writes go through the functions below.
grant select on public.contributors, public.contributions to anon, authenticated;

-- Counts for the top of the page, anonymous contributors included.
create or replace function public.contributor_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'contributors', (select count(*) from contributors where visible and consent),
    'anonymous',    (select count(*) from contributors where visible and consent and anonymous),
    'contributions',(select count(*) from contributions k join contributors c on c.id = k.contributor_id where c.visible and c.consent),
    'translations', (select count(*) from event_translations t join events e on e.id = t.event_id
                      where t.state = 'published' and e.status = 'published')
  );
$$;
grant execute on function public.contributor_stats() to anon, authenticated;

-- Create or update a contributor and replace their list of contributions.
-- p: {id?, name, name_ar, grp, role, role_ar, photo_url, links:[{platform,url}], consent, consent_note,
--     anonymous, visible, submission_id?, contributions:[{kind, description, description_ar, event_id, url, happened_on}]}
create or replace function public.save_contributor(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := nullif(p->>'id', '')::uuid;
  v_item jsonb;
  v_pos int := 0;
begin
  if not public.is_staff() then raise exception 'Not authorised' using errcode = '42501'; end if;
  if v_id is null then
    insert into contributors (name, grp) values (p->>'name', coalesce(nullif(p->>'grp', ''), 'community')) returning id into v_id;
  elsif not exists (select 1 from contributors where id = v_id) then
    raise exception 'Contributor not found';
  end if;
  update contributors set
    name = trim(p->>'name'),
    name_ar = nullif(trim(coalesce(p->>'name_ar', '')), ''),
    grp = coalesce(nullif(p->>'grp', ''), 'community'),
    role = nullif(trim(coalesce(p->>'role', '')), ''),
    role_ar = nullif(trim(coalesce(p->>'role_ar', '')), ''),
    photo_url = nullif(p->>'photo_url', ''),
    links = coalesce(p->'links', '[]'::jsonb),
    consent = coalesce((p->>'consent')::boolean, false),
    consent_note = nullif(trim(coalesce(p->>'consent_note', '')), ''),
    anonymous = coalesce((p->>'anonymous')::boolean, false),
    visible = coalesce((p->>'visible')::boolean, true),
    submission_id = coalesce(nullif(p->>'submission_id', '')::uuid, submission_id),
    updated_at = now()
  where id = v_id;

  delete from contributions where contributor_id = v_id;
  for v_item in select * from jsonb_array_elements(coalesce(p->'contributions', '[]'::jsonb)) loop
    insert into contributions (contributor_id, kind, description, description_ar, event_id, url, happened_on, position)
    values (
      v_id, v_item->>'kind', trim(v_item->>'description'),
      nullif(trim(coalesce(v_item->>'description_ar', '')), ''),
      case when v_item->>'kind' = 'site' then nullif(v_item->>'event_id', '')::uuid end,
      case when v_item->>'kind' <> 'site' then nullif(v_item->>'url', '') end,
      nullif(v_item->>'happened_on', '')::date,
      v_pos);
    v_pos := v_pos + 1;
  end loop;
  return v_id;
end;
$$;

create or replace function public.delete_contributor(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Not authorised' using errcode = '42501'; end if;
  delete from contributors where id = p_id;
end;
$$;

-- Arabic only, for translators (and editors). p: {name_ar, role_ar, contributions: {<contribution id>: description_ar}}
create or replace function public.save_contributor_arabic(p_id uuid, p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare k text; v text;
begin
  if not public.is_team() then raise exception 'Not authorised' using errcode = '42501'; end if;
  update contributors set
    name_ar = nullif(trim(coalesce(p->>'name_ar', '')), ''),
    role_ar = nullif(trim(coalesce(p->>'role_ar', '')), ''),
    updated_at = now()
  where id = p_id;
  for k, v in select key, value from jsonb_each_text(coalesce(p->'contributions', '{}'::jsonb)) loop
    update contributions set description_ar = nullif(trim(coalesce(v, '')), '')
    where id = k::uuid and contributor_id = p_id;
  end loop;
end;
$$;

revoke all on function public.save_contributor(jsonb), public.delete_contributor(uuid), public.save_contributor_arabic(uuid, jsonb) from public, anon;
grant execute on function public.save_contributor(jsonb), public.delete_contributor(uuid), public.save_contributor_arabic(uuid, jsonb) to authenticated;

-- ------------------------------------------------------------ photos
-- Public bucket "contributors" (max 2 MB, JPEG/PNG/WebP). Anyone can view;
-- only editors and admins can upload, replace or delete.
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('contributors', 'contributors', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

  drop policy if exists contributors_photos_insert on storage.objects;
  create policy contributors_photos_insert on storage.objects for insert to authenticated
    with check (bucket_id = 'contributors' and public.is_staff());
  drop policy if exists contributors_photos_update on storage.objects;
  create policy contributors_photos_update on storage.objects for update to authenticated
    using (bucket_id = 'contributors' and public.is_staff()) with check (bucket_id = 'contributors' and public.is_staff());
  drop policy if exists contributors_photos_delete on storage.objects;
  create policy contributors_photos_delete on storage.objects for delete to authenticated
    using (bucket_id = 'contributors' and public.is_staff());
end $$;
