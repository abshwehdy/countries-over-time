'use client';

import { useMemo, useState } from 'react';
import type { ArchiveData, Period, TimelineEvent } from '@/lib/types';
import { eventYear, formatShortDate, periodFor } from '@/lib/dates';
import EventModal from './EventModal';
import { norm } from './Archive';
import { eventPath, periodPath } from '@/lib/slug';
import { C, dc } from '@/lib/data-colour';
import { useLang } from '@/components/LangProvider';
import { t } from '@/lib/i18n';

export default function EventsIndex({ data, initialQuery = '' }: { data: ArchiveData; initialQuery?: string }) {
  const { periods, categories } = data;
  const lang = useLang();
  const L = t(lang).index;
  const [q, setQ] = useState(initialQuery);
  const [dir, setDir] = useState<'desc' | 'asc'>('desc');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = useMemo(() => {
    return data.events
      .filter((e) => !q.trim() || norm([e.title, e.short_description, e.location, e.actors.map((a) => a.name).join(' '), eventYear(e), e.search_extra].join(' ')).includes(norm(q.trim())))
      .sort((a, b) => (dir === 'desc' ? b.event_date.localeCompare(a.event_date) : a.event_date.localeCompare(b.event_date)));
  }, [data.events, q, dir]);

  const groups = useMemo(() => {
    const order = [...periods].sort((a, b) => (dir === 'desc' ? b.start_year - a.start_year : a.start_year - b.start_year));
    const out: { p: Period | null; items: TimelineEvent[] }[] = order
      .map((p) => ({ p, items: list.filter((e) => periodFor(e, periods)?.id === p.id) }))
      .filter((g) => g.items.length);
    const other = list.filter((e) => !periodFor(e, periods));
    if (other.length) out.push({ p: null, items: other });
    return out;
  }, [list, periods, dir]);

  const selected = list.find((e) => e.id === selectedId) ?? data.events.find((e) => e.id === selectedId) ?? null;
  const idx = selected ? list.findIndex((e) => e.id === selected.id) : -1;
  const cat = (e: TimelineEvent) => categories.find((c) => c.id === e.category_id);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <input className="input !min-h-[42px] max-w-[340px] !text-base" type="search" placeholder={L.filter}
          aria-label={L.filterLabel} value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="me-auto text-[13px] tabular-nums text-ink-mute" aria-live="polite">{L.count(list.length)}</span>
        <button className="btn-ghost" onClick={() => setDir(dir === 'desc' ? 'asc' : 'desc')}>{dir === 'desc' ? L.newest : L.oldest}</button>
      </div>

      {groups.length === 0 && <p className="mt-8 text-sm text-ink-mute">{L.none}</p>}

      {groups.map(({ p, items }) => (
        <section key={p?.id ?? 'other'} className="mt-10">
          <h2 className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 font-serif text-[21px] font-medium leading-tight sm:text-2xl">
            <span className="h-2.5 w-2.5 shrink-0 self-center rounded-full" style={{ background: dc(p?.color ?? '#72767c') }} />
            {p && periodPath(p) ? <a href={periodPath(p)!} className="hover:underline">{p.name}</a> : (p?.name ?? L.other)}
            <span className="font-sans text-sm font-normal text-ink-mute">
              {p ? `${p.start_year}–${p.end_year ?? L.present} · ` : ''}{L.count(items.length)}
            </span>
          </h2>
          <ol className="mt-3 border-t border-line">
            {items.map((e) => {
              const c = cat(e);
              return (
                <li key={e.id}>
                  <a href={eventPath(e)}
                    onClick={(ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return; ev.preventDefault(); setSelectedId(e.id); }}
                    className="grid w-full gap-1 border-b border-line px-1.5 py-3.5 text-start hover:bg-tint sm:grid-cols-[8em_minmax(0,1fr)_9em] sm:gap-4">
                    <span className="whitespace-nowrap text-sm tabular-nums text-ink-mute">{formatShortDate(e)}</span>
                    <span>
                      <span className="block font-medium text-ink" {...(e.lang === 'ar' && !e.translated ? { lang: 'en', dir: 'ltr' } : {})}>{e.title}</span>
                      {e.lang === 'ar' && !e.translated && <span className="mt-0.5 inline-block rounded-sm bg-tint px-1.5 text-[11.5px] text-ink-mute">{t(lang).untranslated}</span>}
                      {e.short_description && <span className="mt-0.5 block text-sm text-ink-soft" {...(e.lang === 'ar' && (!e.translated || e.en_fields?.includes('short_description')) ? { lang: 'en', dir: 'ltr' } : {})}>{e.short_description}</span>}
                    </span>
                    {c && (
                      <span className="flex items-start gap-1.5 text-[13px] text-ink-mute sm:justify-end">
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: dc(c.color ?? '#46494e') }} />
                        {c.name}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      {selected && (
        <EventModal
          event={selected} periods={periods} categories={categories}
          onClose={() => setSelectedId(null)}
          onPrev={idx > 0 ? () => setSelectedId(list[idx - 1].id) : undefined}
          onNext={idx >= 0 && idx < list.length - 1 ? () => setSelectedId(list[idx + 1].id) : undefined}
        />
      )}
    </>
  );
}
