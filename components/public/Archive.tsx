'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ArchiveData } from '@/lib/types';
import { eventYear, formatEventDate, periodFor, sortChronological } from '@/lib/dates';
import Timeline, { type TimelineHandle } from './Timeline';
import EventModal from './EventModal';
import { VerificationBadge } from './EventDetail';
import { eventPath, searchFold } from '@/lib/slug';
import { C, dc } from '@/lib/data-colour';
import { useLang } from '@/components/LangProvider';
import { lp, t } from '@/lib/i18n';

type Filters = { q: string; from: string; to: string; actor: string; period: string; cats: string[] };
const EMPTY: Filters = { q: '', from: '', to: '', actor: '', period: '', cats: [] };

export const norm = searchFold; // accents removed, spelling variants unified (Qaddafi → Gaddafi)

export default function Archive({ data }: { data: ArchiveData }) {
  const { periods, categories } = data;
  const lang = useLang();
  const L = t(lang).archive;
  const events = useMemo(() => sortChronological(data.events), [data.events]);
  const [f, setF] = useState<Filters>(EMPTY);
  const [moreOpen, setMoreOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const timeline = useRef<TimelineHandle>(null);

  const actors = useMemo(() => {
    const m = new Map<string, string>();
    events.forEach((e) => e.actors.forEach((a) => m.set(a.id, a.name)));
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [events]);

  const searchIndex = useMemo(
    () => new Map(events.map((e) => [e.id, norm([e.title, e.short_description, e.full_description, e.location, e.tags.join(' '), e.actors.map((a) => a.name).join(' '), String(eventYear(e)), formatEventDate(e), e.search_extra].filter(Boolean).join(' '))])),
    [events],
  );

  const filtered = useMemo(() => {
    const terms = norm(f.q).split(/\s+/).filter(Boolean);
    const from = f.from ? Number(f.from) : -Infinity;
    const to = f.to ? Number(f.to) : Infinity;
    return events.filter((e) => {
      const y = eventYear(e);
      if (y < from || y > to) return false;
      if (f.cats.length && !f.cats.includes(e.category_id ?? '')) return false;
      if (f.period && periodFor(e, periods)?.id !== f.period) return false;
      if (f.actor && !e.actors.some((a) => a.id === f.actor)) return false;
      const hay = searchIndex.get(e.id)!;
      return terms.every((t) => hay.includes(t));
    });
  }, [events, f, periods, searchIndex]);

  const visibleIds = useMemo(() => new Set(filtered.map((e) => e.id)), [filtered]);
  const active = JSON.stringify(f) !== JSON.stringify(EMPTY);

  /* deep links: ?event=<id> */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const periodKey = params.get('period');
    const period = periodKey ? periods.find((p) => p.slug === periodKey || p.id === periodKey) : null;
    if (period) setTimeout(() => timeline.current?.zoomToPeriod(period.id), 50);
    const key = params.get('event');
    const id = events.find((e) => e.id === key || e.slug === key)?.id;
    if (id) {
      setSelectedId(id);
      setTimeout(() => timeline.current?.scrollToEvent(id), 50);
    }
  }, [events, periods]);
  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    const url = new URL(window.location.href);
    const ev = id ? events.find((e) => e.id === id) : null;
    if (ev) url.searchParams.set('event', ev.slug || ev.id); else url.searchParams.delete('event');
    window.history.replaceState(null, '', url);
    if (id) timeline.current?.scrollToEvent(id);
  }, [events]);

  const reset = () => {
    setF(EMPTY);
    timeline.current?.scrollToStart();
  };

  const selected = events.find((e) => e.id === selectedId) ?? null;
  const nav = filtered.some((e) => e.id === selectedId) ? filtered : events;
  const idx = selected ? nav.findIndex((e) => e.id === selected.id) : -1;
  const featured = events.find((e) => e.is_featured) ?? events.find((e) => e.verification_status === 'verified');
  const toggleCat = (id: string) => setF((p) => ({ ...p, cats: p.cats.includes(id) ? p.cats.filter((c) => c !== id) : [...p.cats, id] }));

  return (
    <>
      {/* Timeline */}
      <section aria-label={t(lang).timeline.label}>
        {events.length === 0 ? (
          <div className="card p-10 text-center text-ink-mute">{L.none}</div>
        ) : (
          <Timeline ref={timeline} allEvents={events} visibleIds={visibleIds} periods={periods} categories={categories} selectedId={selectedId} onSelect={select} />
        )}
        {filtered.length === 0 && events.length > 0 && (
          <p className="mt-3 text-sm text-ink-mute">
            {L.noMatch} <button className="text-oxblood underline" onClick={reset}>{L.reset}</button>
          </p>
        )}

        {/* Periods */}
        <nav className="mt-6 flex flex-wrap gap-x-6 gap-y-1.5" aria-label={L.periods}>
          {[...periods].sort((a, b) => b.start_year - a.start_year).map((p) => (
            <button key={p.id} onClick={() => timeline.current?.zoomToPeriod(p.id)} title={L.zoomPeriod}
              className="flex max-w-full flex-wrap items-center gap-x-2 py-1.5 text-start text-sm">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dc(p.color ?? '#46494e') }} />
              <span className="font-medium text-ink hover:underline">{p.name}</span>
              <span className="text-[13px] tabular-nums text-ink-mute">{p.start_year}–{p.end_year ?? L.now}</span>
            </button>
          ))}
        </nav>
      </section>

      {/* Search */}
      <section aria-labelledby="search-h" className="mt-14">
        <h2 id="search-h" className="mb-3.5 font-serif text-[26px] font-medium">{L.searchTitle}</h2>
        <div className="card">
          <div className="flex gap-2 p-3.5">
            <input className="input !min-h-[42px] !text-base" type="search" aria-label={L.searchTitle}
              placeholder={L.searchPlaceholder} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
            <button className="btn-ghost shrink-0" onClick={() => setMoreOpen(!moreOpen)} aria-expanded={moreOpen} aria-controls="more-filters">
              {moreOpen ? L.fewer : L.more}
            </button>
          </div>
          {moreOpen && (
            <div id="more-filters" className="grid grid-cols-2 gap-2.5 px-3.5 pb-3.5 md:grid-cols-4">
              <div>
                <label className="label" htmlFor="from">{L.from}</label>
                <input id="from" className="input tabular-nums" inputMode="numeric" placeholder="1551" value={f.from}
                  onChange={(e) => setF({ ...f, from: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
              </div>
              <div>
                <label className="label" htmlFor="to">{L.to}</label>
                <input id="to" className="input tabular-nums" inputMode="numeric" placeholder={String(new Date().getFullYear())} value={f.to}
                  onChange={(e) => setF({ ...f, to: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
              </div>
              <div>
                <label className="label" htmlFor="period">{L.period}</label>
                <select id="period" className="input" value={f.period}
                  onChange={(e) => { setF({ ...f, period: e.target.value }); if (e.target.value) timeline.current?.zoomToPeriod(e.target.value); }}>
                  <option value="">{L.allPeriods}</option>
                  {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="actor">{L.actor}</label>
                <select id="actor" className="input" value={f.actor} onChange={(e) => setF({ ...f, actor: e.target.value })}>
                  <option value="">{L.anyone}</option>
                  {actors.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </div>
            </div>
          )}
          <div className={`flex-wrap gap-1.5 px-3.5 pb-3.5 ${moreOpen ? 'flex' : 'hidden sm:flex'}`}>
            {categories.map((c) => {
              const on = f.cats.includes(c.id);
              const color = c.color ?? '#1a1c1e';
              return (
                <button key={c.id} onClick={() => toggleCat(c.id)} aria-pressed={on} className="chip min-h-[32px]"
                  style={on ? { background: color, borderColor: color, color: '#fff' } : { borderColor: C.rule, color: C.inkSoft }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: on ? '#fff' : dc(color) }} />
                  {c.name}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-b-[10px] border-t border-line bg-tint px-3.5 py-2.5">
            <span className="text-[13px] text-ink-mute tabular-nums" aria-live="polite">
              {active ? L.match(filtered.length, events.length) : L.inArchive(events.length)}
            </span>
            <button className={`btn-ghost ${active ? '!border-oxblood !text-oxblood' : ''}`} onClick={reset}>{L.reset}</button>
          </div>
        </div>
      </section>

      {/* Featured */}
      {featured && (
        <section aria-labelledby="featured-h" className="mt-16 border-t border-line pt-8">
          <div className="grid gap-6 md:grid-cols-4">
            <div>
              <h2 id="featured-h" className="text-[13px] text-ink-mute">{L.featured}</h2>
              <p className="font-serif text-[52px] leading-none tabular-nums text-oxblood">{eventYear(featured)}</p>
            </div>
            <div className="md:col-span-3">
              <p className="text-[13px] text-ink-mute">{formatEventDate(featured)}{featured.location && ` · ${featured.location}`}</p>
              <h3 className="mt-1 font-serif text-[30px] font-medium leading-tight" dir={featured.lang === 'ar' && !featured.translated ? 'ltr' : undefined}><a href={eventPath(featured)} className="hover:underline"
                onClick={(ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); select(featured.id); }}>{featured.title}</a></h3>
              <p className="mt-2.5 max-w-[68ch] text-[17px] leading-relaxed text-ink-soft" {...(featured.lang === 'ar' && (!featured.translated || featured.en_fields?.includes('short_description')) ? { lang: 'en', dir: 'ltr' } : {})}>{featured.short_description}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a className="btn-primary" href={eventPath(featured)}
                  onClick={(ev) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); select(featured.id); }}>
                  {L.readFull}
                </a>
                <VerificationBadge e={featured} />
                <span className="text-[13px] text-ink-mute">{L.references(featured.resources.length)}</span>
              </div>
              <p className="mt-6"><Link href={lp(lang, '/events')} className="font-medium text-oxblood underline-offset-2 hover:underline">{L.browseAll}</Link></p>
            </div>
          </div>
        </section>
      )}

      {selected && (
        <EventModal
          event={selected} periods={periods} categories={categories}
          onClose={() => select(null)}
          onPrev={idx > 0 ? () => select(nav[idx - 1].id) : undefined}
          onNext={idx >= 0 && idx < nav.length - 1 ? () => select(nav[idx + 1].id) : undefined}
        />
      )}
    </>
  );
}
