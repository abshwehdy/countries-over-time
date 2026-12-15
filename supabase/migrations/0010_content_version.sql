-- 0010: a content version number, so the site can keep built pages and reuse them.
--
-- The Worker (worker.ts) saves each public page it builds and serves the saved copy
-- again, instead of rebuilding the page on every visit. Any change to published
-- content bumps public.content_version, and the Worker then builds fresh pages.
-- Safe to run more than once.

create table if not exists public.content_version (
  id         int primary key default 1 check (id = 1),
  version    bigint not null default 1,
  changed_at timestamptz not null default now()
);
insert into public.content_version (id) values (1) on conflict (id) do nothing;

alter table public.content_version enable row level security;
drop policy if exists "content version is public" on public.content_version;
create policy "content version is public" on public.content_version for select using (true);
revoke insert, update, delete on public.content_version from anon, authenticated;
grant select on public.content_version to anon, authenticated;

create or replace function public.bump_content_version()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.content_version set version = version + 1, changed_at = now() where id = 1;
  return null;
end $$;
revoke all on function public.bump_content_version() from public, anon, authenticated;

-- Once per statement on every table the public pages are built from.
do $$
declare t text;
begin
  foreach t in array array['events', 'event_translations', 'event_actors', 'actors', 'historical_periods',
                           'categories', 'resources', 'contributors', 'contributions', 'slug_redirects'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists %I on public.%I', t || '_content_version', t);
      execute format('create trigger %I after insert or update or delete or truncate on public.%I
                      for each statement execute function public.bump_content_version()', t || '_content_version', t);
    end if;
  end loop;
end $$;
