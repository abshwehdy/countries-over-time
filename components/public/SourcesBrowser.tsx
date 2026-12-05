'use client';

import { useMemo, useState } from 'react';
import type { LibrarySource } from '@/lib/sources';
import { RESOURCE_TYPES, type ResourceType } from '@/lib/types';
import { searchFold } from '@/lib/slug';

type Sort = 'cited' | 'title' | 'newest' | 'oldest';
const PAGE = 40;

/** Search, filter and sort the sources library in the browser. */
export default function SourcesBrowser({ sources }: { sources: LibrarySource[] }) {
  const [q, setQ] = useState('');
  const [types, setTypes] = useState<ResourceType[]>([]);
  const [publisher, setPublisher] = useState('');
  const [decade, setDecade] = useState('');
  const [sort, setSort] = useState<Sort>('cited');
  const [shown, setShown] = useState(PAGE);

  const index = useMemo(() => sources.map((s) => ({ s, text: searchFold([s.title, s.publisher, s.host, ...s.citedBy.map((c) => c.title)].filter(Boolean).join(' ')) })), [sources]);
  const typeCounts = useMemo(() => Object.fromEntries(RESOURCE_TYPES.map((t) => [t.value, sources.filter((s) => s.type === t.value).length])), [sources]);
  const publishers = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sources) if (s.publisher) m.set(s.publisher, (m.get(s.publisher) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [sources]);
  const decades = useMemo(() => [...new Set(sources.map((s) => (s.year ? Math.floor(s.year / 10) * 10 : null)).filter((d): d is number => d !== null))].sort((a, b) => b - a), [sources]);

  const results = useMemo(() => {
    const terms = searchFold(q).split(/\s+/).filter(Boolean);
    const list = index
      .filter(({ s, text }) =>
        terms.every((t) => text.includes(t)) &&
        (!types.length || types.includes(s.type)) &&
        (!publisher || s.publisher === publisher) &&
        (!decade || (s.year !== null && Math.floor(s.year / 10) * 10 === Number(decade))))
      .map(({ s }) => s);
    const byDate = (a: LibrarySource, b: LibrarySource) => (a.date ?? '').localeCompare(b.date ?? '');
    if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'newest') list.sort((a, b) => (b.date ? 1 : 0) - (a.date ? 1 : 0) || byDate(b, a));
    if (sort === 'oldest') list.sort((a, b) => (b.date ? 1 : 0) - (a.date ? 1 : 0) || byDate(a, b));
    return list;
  }, [index, q, types, publisher, decade, sort]);

  const filtered = q || types.length || publisher || decade;
  const reset = () => { setQ(''); setTypes([]); setPublisher(''); setDecade(''); setShown(PAGE); };
  const toggleType = (t: ResourceType) => { setTypes((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t])); setShown(PAGE); };
  const typeLabel = (t: ResourceType) => RESOURCE_TYPES.find((x) => x.value === t)?.label ?? t;

  return (
    <div>
      <div className="card p-3.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="src-q">Search sources</label>
          <input id="src-q" type="search" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="Search by title, publisher, website or entry" className="input flex-1" />
          <label className="sr-only" htmlFor="src-sort">Sort</label>
          <select id="src-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="input sm:!w-auto">
            <option value="cited">Most cited</option>
            <option value="title">Title A–Z</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Source type">
          {RESOURCE_TYPES.filter((t) => typeCounts[t.value]).map((t) => {
            const on = types.includes(t.value);
            return (
              <button key={t.value} type="button" aria-pressed={on} onClick={() => toggleType(t.value)}
                className={`chip min-h-[32px] ${on ? 'border-ink bg-ink text-paper' : 'border-sand-300 text-ink-soft hover:border-ink-mute hover:text-ink'}`}>
                {t.label} <span className={on ? 'opacity-70' : 'text-ink-mute'}>{typeCounts[t.value]}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="src-pub">Publisher</label>
          <select id="src-pub" value={publisher} onChange={(e) => { setPublisher(e.target.value); setShown(PAGE); }} className="input sm:!w-auto sm:max-w-xs">
            <option value="">All publishers</option>
            {publishers.map(([p, n]) => <option key={p} value={p}>{p} ({n})</option>)}
          </select>
          <label className="sr-only" htmlFor="src-dec">Published</label>
          <select id="src-dec" value={decade} onChange={(e) => { setDecade(e.target.value); setShown(PAGE); }} className="input sm:!w-auto">
            <option value="">Any publication date</option>
            {decades.map((d) => <option key={d} value={d}>{d}s</option>)}
          </select>
          <div className="flex flex-1 items-center justify-between gap-3 sm:justify-end">
            <p className="text-[13px] text-ink-mute" aria-live="polite">{results.length} of {sources.length} sources</p>
            {filtered && <button type="button" onClick={reset} className="btn-ghost !py-1.5 !text-xs">Reset filters</button>}
          </div>
        </div>
      </div>

      <ol className="mt-6 divide-y divide-line border-y border-line">
        {results.slice(0, shown).map((s) => (
          <li key={s.key} className="py-4">
            <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="group inline">
              <span className="font-medium text-ink group-hover:text-pine group-hover:underline">{s.title}</span>
              <span aria-hidden className="ml-1 text-ink-mute">↗</span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <p className="mt-1 text-[13px] text-ink-mute">
              <span className="font-medium text-ink-soft">{typeLabel(s.type)}</span>
              {[s.publisher, s.date, s.host].filter(Boolean).map((x) => <span key={x}> · {x}</span>)}
            </p>
            <Cited s={s} />
          </li>
        ))}
      </ol>
      {results.length === 0 && <p className="py-10 text-center text-sm text-ink-mute">No sources match these filters.</p>}
      {shown < results.length && (
        <div className="mt-6 text-center">
          <button type="button" className="btn-ghost" onClick={() => setShown((n) => n + PAGE)}>Show more ({results.length - shown} left)</button>
        </div>
      )}
    </div>
  );
}

function Cited({ s }: { s: LibrarySource }) {
  const [open, setOpen] = useState(false);
  const list = open ? s.citedBy : s.citedBy.slice(0, 3);
  return (
    <div className="mt-2 text-[13px] text-ink-soft">
      <span className="text-ink-mute">Cited in {s.citedBy.length === 1 ? '1 entry' : `${s.citedBy.length} entries`}: </span>
      {list.map((c, i) => (
        <span key={c.path}>
          {i > 0 && <span className="text-ink-mute">; </span>}
          <a href={c.path} className="text-ink hover:underline">{c.title}</a> <span className="tabular-nums text-ink-mute">({c.date})</span>
        </span>
      ))}
      {s.citedBy.length > 3 && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="ml-2 font-medium text-oxblood hover:underline">
          {open ? 'show fewer' : `+${s.citedBy.length - 3} more`}
        </button>
      )}
    </div>
  );
}
