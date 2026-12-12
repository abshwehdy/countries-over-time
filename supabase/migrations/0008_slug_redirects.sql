-- 0008: web addresses follow the title, and old addresses keep working.
--
-- Before: an address (slug) was made once and never changed, so renaming an event left
-- its address on the old wording.
-- Now: changing an event's title or year, or a period's or actor's name, rebuilds the
-- address when it is saved. Every address that is replaced is kept in slug_redirects,
-- and the site sends visitors from the old address to the new one (permanent redirect).
-- Safe to run more than once.

-- 1. Old addresses
create table if not exists public.slug_redirects (
  kind       text not null check (kind in ('events', 'historical_periods', 'actors')),
  old_slug   text not null,
  target_id  uuid not null,
  created_at timestamptz not null default now(),
  primary key (kind, old_slug)
);
create index if not exists slug_redirects_target on public.slug_redirects (kind, target_id);

alter table public.slug_redirects enable row level security;
-- Anyone may look an old address up (it only names a page that is public anyway);
-- rows are written only by the trigger below.
drop policy if exists "slug redirects are public" on public.slug_redirects;
create policy "slug redirects are public" on public.slug_redirects for select using (true);
revoke insert, update, delete on public.slug_redirects from anon, authenticated;
grant select on public.slug_redirects to anon, authenticated;

-- 2. Build the address, now also when the title/name changes, and remember the old one
create or replace function public.set_slug()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base text;
  candidate text;
  n int := 1;
  taken boolean;
  renamed boolean := false;
begin
  if tg_op = 'UPDATE' then
    if tg_table_name = 'events' then
      renamed := new.title is distinct from old.title
              or extract(year from new.event_date) is distinct from extract(year from old.event_date);
    else
      renamed := new.name is distinct from old.name;
    end if;
    -- nothing that shapes the address changed, and the address wasn't edited: keep it
    if new.slug is not null and new.slug is not distinct from old.slug and not renamed then
      return new;
    end if;
    -- renamed without typing a new address: build it from the new title
    if new.slug is not distinct from old.slug and renamed then
      new.slug := null;
    end if;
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

  if tg_op = 'UPDATE' and old.slug is not null and old.slug <> new.slug then
    -- the old address now forwards here (re-pointed if it once belonged to something else)
    insert into public.slug_redirects (kind, old_slug, target_id) values (tg_table_name, old.slug, new.id)
      on conflict (kind, old_slug) do update set target_id = excluded.target_id, created_at = now();
    -- earlier addresses of this row forward straight to the newest one; an address that is
    -- live again is no longer a redirect
    delete from public.slug_redirects where kind = tg_table_name and old_slug = new.slug;
  end if;
  return new;
end $$;
revoke all on function public.set_slug() from public, anon, authenticated;

-- 3. Run on every update, not only when the slug column is written
drop trigger if exists events_slug  on public.events;
drop trigger if exists periods_slug on public.historical_periods;
drop trigger if exists actors_slug  on public.actors;
create trigger events_slug  before insert or update on public.events             for each row execute function public.set_slug();
create trigger periods_slug before insert or update on public.historical_periods for each row execute function public.set_slug();
create trigger actors_slug  before insert or update on public.actors             for each row execute function public.set_slug();
