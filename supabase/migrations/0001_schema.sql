-- =====================================================================
-- Modern Libya – A Historical Timeline
-- Schema, roles, row-level security and storage policies.
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- =====================================================================

-- gen_random_uuid() is built into PostgreSQL 13+ (all Supabase projects).

-- ---------------------------------------------------------------------
-- Staff / role-based access control
-- ---------------------------------------------------------------------
-- A user can sign in through Supabase Auth, but has no rights at all
-- until a row exists here. Roles:
--   admin  – everything, incl. deleting events and managing periods/categories
--   editor – create / edit / publish events, actors and resources
create table if not exists public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------------
-- Reference tables
-- ---------------------------------------------------------------------
create table if not exists public.historical_periods (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique check (char_length(name) between 2 and 120),
  start_year    int  not null check (start_year between 1 and 3000),
  end_year      int  check (end_year is null or end_year between 1 and 3000), -- null = present
  description   text,
  color         text check (color is null or color ~ '^#[0-9a-fA-F]{6}$'),
  display_order int  not null default 0,
  created_at    timestamptz not null default now(),
  constraint period_years check (end_year is null or end_year >= start_year)
);

create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (char_length(name) between 2 and 60),
  description text,
  color       text check (color is null or color ~ '^#[0-9a-fA-F]{6}$'),
  created_at  timestamptz not null default now()
);

create table if not exists public.actors (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 200),
  description text,
  created_at  timestamptz not null default now()
);
create unique index if not exists actors_name_unique on public.actors (lower(name));

-- ---------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------
create table if not exists public.events (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null check (char_length(title) between 3 and 200),
  event_date          date not null,
  date_precision      text not null default 'exact'
                      check (date_precision in ('exact', 'month', 'year', 'approximate')),
  date_label          text check (date_label is null or char_length(date_label) <= 80), -- optional display override, e.g. "Night of 10–11 Sep 2023"
  short_description   text check (short_description is null or char_length(short_description) <= 600),
  full_description    text check (full_description is null or char_length(full_description) <= 20000),
  contested_notes     text check (contested_notes is null or char_length(contested_notes) <= 5000), -- public: disputed points & differing interpretations
  period_id           uuid references public.historical_periods (id) on delete set null,
  category_id         uuid references public.categories (id) on delete set null,
  location            text check (location is null or char_length(location) <= 200),
  tags                text[] not null default '{}',
  image_url           text check (image_url is null or image_url ~* '^https?://'),
  image_caption       text,
  image_attribution   text,
  verification_status text not null default 'needs_review'
                      check (verification_status in ('verified', 'needs_review', 'placeholder')),
  is_demo             boolean not null default false,
  is_featured         boolean not null default false,
  status              text not null default 'draft'
                      check (status in ('draft', 'published', 'archived')),
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  created_by          uuid references auth.users (id) on delete set null,
  updated_by          uuid references auth.users (id) on delete set null
);
create index if not exists events_status_date_idx on public.events (status, event_date desc);
create index if not exists events_period_idx on public.events (period_id);
create index if not exists events_category_idx on public.events (category_id);

-- Internal editorial notes live in their own table so they are never exposed publicly.
create table if not exists public.event_editorial_notes (
  event_id     uuid primary key references public.events (id) on delete cascade,
  notes        text,         -- editorial notes, open questions, verification log
  source_notes text,         -- where information came from, archival references, etc.
  updated_at   timestamptz not null default now()
);

create table if not exists public.event_actors (
  event_id uuid not null references public.events (id) on delete cascade,
  actor_id uuid not null references public.actors (id) on delete cascade,
  primary key (event_id, actor_id)
);
create index if not exists event_actors_actor_idx on public.event_actors (actor_id);

create table if not exists public.resources (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid not null references public.events (id) on delete cascade,
  title            text not null check (char_length(title) between 1 and 300),
  url              text not null check (url ~* '^https?://[^\s]+$'),
  resource_type    text not null default 'other'
                   check (resource_type in ('academic', 'news', 'official', 'un', 'book', 'archive', 'multimedia', 'other')),
  publisher        text,
  publication_date date,
  sort_order       int not null default 0
);
create index if not exists resources_event_idx on public.resources (event_id);

-- ---------------------------------------------------------------------
-- Timestamps
-- ---------------------------------------------------------------------
create or replace function public.touch_event()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := now();
  end if;
  return new;
end $$;

drop trigger if exists events_touch on public.events;
create trigger events_touch before insert or update on public.events
for each row execute function public.touch_event();

-- ---------------------------------------------------------------------
-- Atomic save: event + actors + resources + editorial notes in one transaction.
-- SECURITY INVOKER, so all RLS policies below still apply to the caller.
-- ---------------------------------------------------------------------
create or replace function public.save_event(payload jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  v_id     uuid := nullif(payload->>'id', '')::uuid;
  v_name   text;
  v_actor  uuid;
  r        jsonb;
  i        int := 0;
begin
  if not public.is_staff() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;

  if v_id is null then
    insert into public.events (
      title, event_date, date_precision, date_label, short_description, full_description,
      contested_notes, period_id, category_id, location, tags, image_url, image_caption,
      image_attribution, verification_status, is_demo, is_featured, status, created_by
    ) values (
      payload->>'title', (payload->>'event_date')::date, payload->>'date_precision',
      nullif(payload->>'date_label', ''), nullif(payload->>'short_description', ''),
      nullif(payload->>'full_description', ''), nullif(payload->>'contested_notes', ''),
      nullif(payload->>'period_id', '')::uuid, nullif(payload->>'category_id', '')::uuid,
      nullif(payload->>'location', ''),
      coalesce(array(select jsonb_array_elements_text(payload->'tags')), '{}'),
      nullif(payload->>'image_url', ''), nullif(payload->>'image_caption', ''),
      nullif(payload->>'image_attribution', ''), payload->>'verification_status',
      coalesce((payload->>'is_demo')::boolean, false),
      coalesce((payload->>'is_featured')::boolean, false),
      payload->>'status', auth.uid()
    ) returning id into v_id;
  else
    update public.events set
      title = payload->>'title',
      event_date = (payload->>'event_date')::date,
      date_precision = payload->>'date_precision',
      date_label = nullif(payload->>'date_label', ''),
      short_description = nullif(payload->>'short_description', ''),
      full_description = nullif(payload->>'full_description', ''),
      contested_notes = nullif(payload->>'contested_notes', ''),
      period_id = nullif(payload->>'period_id', '')::uuid,
      category_id = nullif(payload->>'category_id', '')::uuid,
      location = nullif(payload->>'location', ''),
      tags = coalesce(array(select jsonb_array_elements_text(payload->'tags')), '{}'),
      image_url = nullif(payload->>'image_url', ''),
      image_caption = nullif(payload->>'image_caption', ''),
      image_attribution = nullif(payload->>'image_attribution', ''),
      verification_status = payload->>'verification_status',
      is_demo = coalesce((payload->>'is_demo')::boolean, false),
      is_featured = coalesce((payload->>'is_featured')::boolean, false),
      status = payload->>'status'
    where id = v_id;
    if not found then raise exception 'Event not found'; end if;
  end if;

  -- Actors: find-or-create by case-insensitive name, then relink.
  delete from public.event_actors where event_id = v_id;
  for v_name in select distinct trim(x) from jsonb_array_elements_text(coalesce(payload->'actors', '[]')) x where trim(x) <> '' loop
    select id into v_actor from public.actors where lower(name) = lower(v_name);
    if v_actor is null then
      insert into public.actors (name) values (v_name) returning id into v_actor;
    end if;
    insert into public.event_actors (event_id, actor_id) values (v_id, v_actor) on conflict do nothing;
  end loop;

  -- Resources: replace the set.
  delete from public.resources where event_id = v_id;
  for r in select * from jsonb_array_elements(coalesce(payload->'resources', '[]')) loop
    insert into public.resources (event_id, title, url, resource_type, publisher, publication_date, sort_order)
    values (v_id, r->>'title', r->>'url', coalesce(nullif(r->>'resource_type', ''), 'other'),
            nullif(r->>'publisher', ''), nullif(r->>'publication_date', '')::date, i);
    i := i + 1;
  end loop;

  insert into public.event_editorial_notes (event_id, notes, source_notes, updated_at)
  values (v_id, nullif(payload->>'editorial_notes', ''), nullif(payload->>'source_notes', ''), now())
  on conflict (event_id) do update
    set notes = excluded.notes, source_notes = excluded.source_notes, updated_at = now();

  return v_id;
end $$;

-- Duplicate an event (as a draft) including actors and resources.
create or replace function public.duplicate_event(source uuid)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_new uuid;
begin
  if not public.is_staff() then raise exception 'Not authorised' using errcode = '42501'; end if;
  insert into public.events (
    title, event_date, date_precision, date_label, short_description, full_description, contested_notes,
    period_id, category_id, location, tags, image_url, image_caption, image_attribution,
    verification_status, is_demo, is_featured, status, created_by)
  select left('Copy of ' || title, 200), event_date, date_precision, date_label, short_description, full_description,
         contested_notes, period_id, category_id, location, tags, image_url, image_caption, image_attribution,
         'needs_review', is_demo, false, 'draft', auth.uid()
  from public.events where id = source
  returning id into v_new;
  if v_new is null then raise exception 'Event not found'; end if;
  insert into public.event_actors (event_id, actor_id) select v_new, actor_id from public.event_actors where event_id = source;
  insert into public.resources (event_id, title, url, resource_type, publisher, publication_date, sort_order)
    select v_new, title, url, resource_type, publisher, publication_date, sort_order from public.resources where event_id = source;
  insert into public.event_editorial_notes (event_id, notes, source_notes)
    select v_new, notes, source_notes from public.event_editorial_notes where event_id = source;
  return v_new;
end $$;

-- ---------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------
alter table public.staff                 enable row level security;
alter table public.historical_periods    enable row level security;
alter table public.categories            enable row level security;
alter table public.actors                enable row level security;
alter table public.events                enable row level security;
alter table public.event_editorial_notes enable row level security;
alter table public.event_actors          enable row level security;
alter table public.resources             enable row level security;

-- staff: users can see their own role; only admins manage roles
drop policy if exists staff_select on public.staff;
create policy staff_select on public.staff for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists staff_admin_write on public.staff;
create policy staff_admin_write on public.staff for all using (public.is_admin()) with check (public.is_admin());

-- periods & categories: public read, admin write
drop policy if exists periods_read on public.historical_periods;
create policy periods_read on public.historical_periods for select using (true);
drop policy if exists periods_write on public.historical_periods;
create policy periods_write on public.historical_periods for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories for select using (true);
drop policy if exists categories_write on public.categories;
create policy categories_write on public.categories for all using (public.is_admin()) with check (public.is_admin());

-- actors: public read, staff write
drop policy if exists actors_read on public.actors;
create policy actors_read on public.actors for select using (true);
drop policy if exists actors_write on public.actors;
create policy actors_write on public.actors for all using (public.is_staff()) with check (public.is_staff());

-- events: visitors only see published rows; staff see all; only admins delete
drop policy if exists events_read on public.events;
create policy events_read on public.events for select using (status = 'published' or public.is_staff());
drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert with check (public.is_staff());
drop policy if exists events_update on public.events;
create policy events_update on public.events for update using (public.is_staff()) with check (public.is_staff());
drop policy if exists events_delete on public.events;
create policy events_delete on public.events for delete using (public.is_admin());

-- editorial notes: staff only, never public
drop policy if exists notes_staff on public.event_editorial_notes;
create policy notes_staff on public.event_editorial_notes for all using (public.is_staff()) with check (public.is_staff());

-- event_actors & resources: readable when the parent event is readable
drop policy if exists event_actors_read on public.event_actors;
create policy event_actors_read on public.event_actors for select
  using (exists (select 1 from public.events e where e.id = event_id and (e.status = 'published' or public.is_staff())));
drop policy if exists event_actors_write on public.event_actors;
create policy event_actors_write on public.event_actors for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists resources_read on public.resources;
create policy resources_read on public.resources for select
  using (exists (select 1 from public.events e where e.id = event_id and (e.status = 'published' or public.is_staff())));
drop policy if exists resources_write on public.resources;
create policy resources_write on public.resources for all using (public.is_staff()) with check (public.is_staff());

-- Visitors (anon) get read-only access; nothing else.
-- Grants are explicit so this works whether or not "Grant API access to new tables
-- automatically" was ticked when the Supabase project was created.
grant usage on schema public to anon, authenticated;
grant execute on function public.is_staff(), public.is_admin() to anon, authenticated;
revoke all on all tables in schema public from anon;
grant select on public.historical_periods, public.categories, public.actors,
                public.events, public.event_actors, public.resources to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke execute on function public.save_event(jsonb), public.duplicate_event(uuid) from anon, public;
grant execute on function public.save_event(jsonb), public.duplicate_event(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Storage: public bucket for event images, staff-only uploads
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-images', 'event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

drop policy if exists event_images_read on storage.objects;
create policy event_images_read on storage.objects for select using (bucket_id = 'event-images');
drop policy if exists event_images_staff_insert on storage.objects;
create policy event_images_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'event-images' and public.is_staff());
drop policy if exists event_images_staff_update on storage.objects;
create policy event_images_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'event-images' and public.is_staff());
drop policy if exists event_images_staff_delete on storage.objects;
create policy event_images_staff_delete on storage.objects for delete to authenticated
  using (bucket_id = 'event-images' and public.is_staff());
