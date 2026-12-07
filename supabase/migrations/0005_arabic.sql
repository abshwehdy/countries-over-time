-- =====================================================================
-- Libya Over Time: Arabic version
-- Run once in the Supabase SQL Editor (safe to run again).
--
--  * event_translations: Arabic text for each entry, kept as a DRAFT row
--    (work in progress, never public) and a PUBLISHED row (shown on /ar).
--    A published translation stays live while a new draft is prepared.
--  * events.en_hash: a fingerprint of the English text. When the English
--    changes after the Arabic was published, the Arabic is "needs update".
--  * Arabic names for people, periods and categories.
--  * A new staff role, translator: can write Arabic text only. Editors and
--    admins publish. All writes go through the two functions below.
-- =====================================================================

-- ---------------------------------------------------------------- roles
alter table public.staff drop constraint if exists staff_role_check;
alter table public.staff add constraint staff_role_check check (role in ('admin', 'editor', 'translator'));

-- is_staff() now means "may edit content" (admin or editor). Translators are
-- staff members too, but every existing write policy keeps excluding them.
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role in ('admin', 'editor'));
$$;

-- Anyone on the team, translators included.
create or replace function public.is_team()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;
grant execute on function public.is_team() to anon, authenticated;

-- Translators may read unpublished entries too, so they can translate ahead of publication.
drop policy if exists events_read_team on public.events;
create policy events_read_team on public.events for select using (public.is_team());

-- ------------------------------------------------- English fingerprint
alter table public.events add column if not exists en_hash text generated always as (
  md5(
    coalesce(title, '') || '¦' || coalesce(date_label, '') || '¦' || coalesce(short_description, '') || '¦' ||
    coalesce(full_description, '') || '¦' || coalesce(contested_notes, '') || '¦' || coalesce(location, '') || '¦' ||
    coalesce(image_caption, '')
  )
) stored;

-- ---------------------------------------------------- Arabic entries
create table if not exists public.event_translations (
  event_id          uuid not null references public.events (id) on delete cascade,
  lang              text not null default 'ar' check (lang in ('ar')),
  state             text not null check (state in ('draft', 'published')),
  title             text check (title is null or char_length(title) <= 300),
  date_label        text check (date_label is null or char_length(date_label) <= 120),
  short_description text check (short_description is null or char_length(short_description) <= 1200),
  full_description  text check (full_description is null or char_length(full_description) <= 30000),
  contested_notes   text check (contested_notes is null or char_length(contested_notes) <= 8000),
  location          text check (location is null or char_length(location) <= 300),
  image_caption     text check (image_caption is null or char_length(image_caption) <= 1000),
  en_hash           text,        -- the English version this translation was made from
  updated_by        uuid references auth.users (id) on delete set null,
  updated_at        timestamptz not null default now(),
  published_by      uuid references auth.users (id) on delete set null,
  published_at      timestamptz,
  primary key (event_id, lang, state)
);
create index if not exists event_translations_state_idx on public.event_translations (lang, state);

alter table public.event_translations enable row level security;
drop policy if exists event_translations_read on public.event_translations;
create policy event_translations_read on public.event_translations for select using (
  public.is_team()
  or (state = 'published' and exists (select 1 from public.events e where e.id = event_id and e.status = 'published'))
);
-- No insert/update/delete policies: writes only through save_event_translation().
grant select on public.event_translations to anon, authenticated;

-- ------------------------------------------------------ Arabic names
alter table public.actors             add column if not exists name_ar text check (name_ar is null or char_length(name_ar) <= 200);
alter table public.actors             add column if not exists description_ar text check (description_ar is null or char_length(description_ar) <= 4000);
alter table public.historical_periods add column if not exists name_ar text check (name_ar is null or char_length(name_ar) <= 200);
alter table public.historical_periods add column if not exists description_ar text check (description_ar is null or char_length(description_ar) <= 4000);
alter table public.categories         add column if not exists name_ar text check (name_ar is null or char_length(name_ar) <= 100);
alter table public.categories         add column if not exists description_ar text check (description_ar is null or char_length(description_ar) <= 2000);

-- --------------------------------------------- save an Arabic entry
-- p_action: 'save'      store the draft (whole team)
--           'publish'   store the draft and make it public (editors and admins)
--           'unpublish' take the Arabic off the site, keeping it as a draft (editors and admins)
--           'discard'   delete the draft, keeping any published version (whole team)
-- Returns the new state: 'none', 'draft', 'published' or 'published+draft'.
create or replace function public.save_event_translation(p_event uuid, p_lang text, p_fields jsonb, p_action text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events%rowtype;
  v_pub   public.event_translations%rowtype;
  v_draft public.event_translations%rowtype;
  v_missing text[] := '{}';
  t text := nullif(btrim(p_fields->>'title'), '');
  dl text := nullif(btrim(p_fields->>'date_label'), '');
  sd text := nullif(btrim(p_fields->>'short_description'), '');
  fd text := nullif(btrim(p_fields->>'full_description'), '');
  cn text := nullif(btrim(p_fields->>'contested_notes'), '');
  lo text := nullif(btrim(p_fields->>'location'), '');
  ic text := nullif(btrim(p_fields->>'image_caption'), '');
begin
  if not public.is_team() then raise exception 'Not authorised' using errcode = '42501'; end if;
  if p_lang is distinct from 'ar' then raise exception 'Unsupported language' using errcode = '22023'; end if;
  if p_action not in ('save', 'publish', 'unpublish', 'discard') then raise exception 'Unknown action' using errcode = '22023'; end if;
  if p_action in ('publish', 'unpublish') and not public.is_staff() then
    raise exception 'Only editors and admins can publish or unpublish translations' using errcode = '42501';
  end if;

  select * into v_event from public.events where id = p_event;
  if not found then raise exception 'Entry not found' using errcode = 'P0002'; end if;

  if p_action = 'discard' then
    delete from public.event_translations where event_id = p_event and lang = p_lang and state = 'draft';

  elsif p_action = 'unpublish' then
    select * into v_pub from public.event_translations where event_id = p_event and lang = p_lang and state = 'published';
    if found then
      insert into public.event_translations (event_id, lang, state, title, date_label, short_description, full_description, contested_notes, location, image_caption, en_hash, updated_by, updated_at)
      values (p_event, p_lang, 'draft', v_pub.title, v_pub.date_label, v_pub.short_description, v_pub.full_description, v_pub.contested_notes, v_pub.location, v_pub.image_caption, v_pub.en_hash, auth.uid(), now())
      on conflict (event_id, lang, state) do nothing;  -- keep a newer draft if there is one
      delete from public.event_translations where event_id = p_event and lang = p_lang and state = 'published';
    end if;

  else
    -- save or publish: store the draft first
    insert into public.event_translations (event_id, lang, state, title, date_label, short_description, full_description, contested_notes, location, image_caption, updated_by, updated_at)
    values (p_event, p_lang, 'draft', t, dl, sd, fd, cn, lo, ic, auth.uid(), now())
    on conflict (event_id, lang, state) do update set
      title = excluded.title, date_label = excluded.date_label, short_description = excluded.short_description,
      full_description = excluded.full_description, contested_notes = excluded.contested_notes,
      location = excluded.location, image_caption = excluded.image_caption,
      updated_by = excluded.updated_by, updated_at = excluded.updated_at;

    if p_action = 'publish' then
      -- Every field that has English text needs its Arabic, so readers never see a mixed entry.
      if t is null then v_missing := array_append(v_missing, 'title'); end if;
      if v_event.short_description is not null and sd is null then v_missing := array_append(v_missing, 'short_description'); end if;
      if v_event.full_description  is not null and fd is null then v_missing := array_append(v_missing, 'full_description'); end if;
      if v_event.contested_notes   is not null and cn is null then v_missing := array_append(v_missing, 'contested_notes'); end if;
      if v_event.location          is not null and lo is null then v_missing := array_append(v_missing, 'location'); end if;
      if v_event.image_url is not null and v_event.image_caption is not null and ic is null then v_missing := array_append(v_missing, 'image_caption'); end if;
      if array_length(v_missing, 1) > 0 then
        raise exception 'Missing Arabic text: %', array_to_string(v_missing, ', ') using errcode = '23514';
      end if;

      insert into public.event_translations (event_id, lang, state, title, date_label, short_description, full_description, contested_notes, location, image_caption, en_hash, updated_by, updated_at, published_by, published_at)
      values (p_event, p_lang, 'published', t, dl, sd, fd, cn, lo, ic, v_event.en_hash, auth.uid(), now(), auth.uid(), now())
      on conflict (event_id, lang, state) do update set
        title = excluded.title, date_label = excluded.date_label, short_description = excluded.short_description,
        full_description = excluded.full_description, contested_notes = excluded.contested_notes,
        location = excluded.location, image_caption = excluded.image_caption, en_hash = excluded.en_hash,
        updated_by = excluded.updated_by, updated_at = excluded.updated_at,
        published_by = excluded.published_by, published_at = excluded.published_at;
      delete from public.event_translations where event_id = p_event and lang = p_lang and state = 'draft';
    end if;
  end if;

  select * into v_pub from public.event_translations where event_id = p_event and lang = p_lang and state = 'published';
  select * into v_draft from public.event_translations where event_id = p_event and lang = p_lang and state = 'draft';
  return case
    when v_pub.event_id is not null and v_draft.event_id is not null then 'published+draft'
    when v_pub.event_id is not null then 'published'
    when v_draft.event_id is not null then 'draft'
    else 'none' end;
end;
$$;

-- --------------------------------- Arabic names: people, periods, categories
create or replace function public.save_name_translation(p_kind text, p_id uuid, p_name text, p_description text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  n text := nullif(btrim(p_name), '');
  d text := nullif(btrim(p_description), '');
begin
  if not public.is_team() then raise exception 'Not authorised' using errcode = '42501'; end if;
  if p_kind = 'actor' then
    update public.actors set name_ar = n, description_ar = d where id = p_id;
  elsif p_kind = 'period' then
    update public.historical_periods set name_ar = n, description_ar = d where id = p_id;
  elsif p_kind = 'category' then
    update public.categories set name_ar = n, description_ar = d where id = p_id;
  else
    raise exception 'Unknown kind' using errcode = '22023';
  end if;
  if not found then raise exception 'Not found' using errcode = 'P0002'; end if;
end;
$$;

revoke all on function public.save_event_translation(uuid, text, jsonb, text) from public;
revoke all on function public.save_name_translation(text, uuid, text, text) from public;
grant execute on function public.save_event_translation(uuid, text, jsonb, text) to authenticated;
grant execute on function public.save_name_translation(text, uuid, text, text) to authenticated;

-- To make someone a translator (they must have signed up first):
--   insert into public.staff (user_id, role)
--   select id, 'translator' from auth.users where email = 'translator@example.org'
--   on conflict (user_id) do update set role = excluded.role;
