-- 0009: an Arabic translation can be published with only its title.
-- Fields without Arabic yet are shown in English on the Arabic site, marked as English
-- with the note «لم يُترجم النص بعد». Before, publishing needed Arabic for every field.
-- Safe to run more than once.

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
      -- The title is required; any other field left empty is shown in English on the
      -- Arabic site, marked as English (0009).
      if t is null then v_missing := array_append(v_missing, 'title'); end if;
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

revoke all on function public.save_event_translation(uuid, text, jsonb, text) from public, anon;
grant execute on function public.save_event_translation(uuid, text, jsonb, text) to authenticated;
