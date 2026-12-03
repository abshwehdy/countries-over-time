-- =====================================================================
-- Libya Over Time – readable addresses (slugs)
-- Adds a `slug` to events, periods and people (actors), fills it for every
-- existing row, and keeps it filled for new rows automatically.
--   events:  1951-independence-of-the-united-kingdom-of-libya
--   periods: the-kingdom-of-libya
--   people:  king-idris-i
-- Safe to run more than once. The live site keeps working unchanged until
-- the matching code update is installed.
-- =====================================================================

-- 1. Turn any text into a lowercase, hyphenated address part.
--    Accented Latin letters are simplified (é -> e); other scripts (e.g. Arabic)
--    are dropped here, and the trigger below falls back to a short code.
create or replace function public.slugify(input text, max_len int default 80)
returns text language sql immutable set search_path = public as $$
  select trim(both '-' from left(
    trim(both '-' from regexp_replace(
      translate(lower(coalesce(input, '')), 'àáâãäåāăąçćčďèéêëēėęěğìíîïīįıłñńňòóôõöøōőřśšşťùúûüūůűųýÿžźż', 'aaaaaaaaacccdeeeeeeeegiiiiiiilnnnoooooooorssstuuuuuuuuyyzzz'),
      '[^a-z0-9]+', '-', 'g')),
    max_len))
$$;

-- 2. Fill a unique slug on insert, or whenever it is empty.
--    An existing slug is never changed automatically, so published links keep working.
create or replace function public.set_slug()
returns trigger language plpgsql set search_path = public as $$
declare
  base text;
  candidate text;
  n int := 1;
  taken boolean;
begin
  -- an existing slug that is not being changed stays exactly as it is
  if tg_op = 'UPDATE' and new.slug is not null and new.slug is not distinct from old.slug then
    return new;
  end if;

  if new.slug is not null and btrim(new.slug) <> '' then
    base := public.slugify(new.slug, 100);           -- a slug typed by an editor is tidied, not replaced
  elsif tg_table_name = 'events' then
    base := public.slugify(extract(year from new.event_date)::int || ' ' || new.title, 80);
  else
    base := public.slugify(new.name, 80);
  end if;

  -- nothing usable left (e.g. an Arabic-only title): add a short stable code
  if base = '' or base ~ '^[0-9]+$' then
    base := concat_ws('-', nullif(base, ''),
              case tg_table_name when 'events' then 'event' when 'actors' then 'person' else 'period' end,
              left(replace(new.id::text, '-', ''), 6));
  end if;

  candidate := base;
  loop
    execute format('select exists (select 1 from %I.%I where slug = $1 and id <> $2)', tg_table_schema, tg_table_name)
      into taken using candidate, new.id;
    exit when not taken;
    n := n + 1;
    candidate := base || '-' || n;
  end loop;

  new.slug := candidate;
  return new;
end $$;

-- 3. Columns, triggers and back-fill, for each table.
alter table public.events             add column if not exists slug text;
alter table public.historical_periods add column if not exists slug text;
alter table public.actors             add column if not exists slug text;

drop trigger if exists events_slug  on public.events;
drop trigger if exists periods_slug on public.historical_periods;
drop trigger if exists actors_slug  on public.actors;
create trigger events_slug  before insert or update of slug on public.events             for each row execute function public.set_slug();
create trigger periods_slug before insert or update of slug on public.historical_periods for each row execute function public.set_slug();
create trigger actors_slug  before insert or update of slug on public.actors             for each row execute function public.set_slug();

-- Fill slugs for existing rows (the "last updated" date of events is left untouched).
alter table public.events disable trigger events_touch;
update public.events             set slug = null where slug is null;
alter table public.events enable trigger events_touch;
update public.historical_periods set slug = null where slug is null;
update public.actors             set slug = null where slug is null;

-- 4. Every row now has a slug: make it required and unique.
alter table public.events             alter column slug set not null;
alter table public.historical_periods alter column slug set not null;
alter table public.actors             alter column slug set not null;
create unique index if not exists events_slug_key  on public.events (slug);
create unique index if not exists periods_slug_key on public.historical_periods (slug);
create unique index if not exists actors_slug_key  on public.actors (slug);

-- 5. Tell the API about the new columns.
notify pgrst, 'reload schema';

-- Check the result:
-- select slug, title from public.events order by event_date desc;
