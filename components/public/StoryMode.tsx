'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

export type StoryPeriod = { id: string; name: string; start: number; end: number | null; color: string; description: string | null };
export type StoryEvent = {
  id: string; year: number; date: string; title: string; summary: string | null; full: string | null; location: string | null;
  period: string | null; category: string | null; categoryId: string | null; color: string | null;
  verified: boolean; contested: boolean; href: string; english: boolean;
};

const T = {
  en: {
    view: 'View', timeline: 'Timeline', story: 'Story', jump: 'Jump to', themes: 'Show themes', decades: 'Decades',
    present: 'present', now: 'now', events: (n: number) => `${n} event${n === 1 ? '' : 's'}`, none: 'No events in this period for the themes you picked.',
    referenced: 'Referenced', review: 'Under editorial review', contested: 'Contested points',
    more: 'Read more', less: 'Show less', open: 'Open the entry', end: 'You have reached the earliest entry.', top: 'Back to the present',
    feed: 'Events, newest first', test: 'Test page: the timeline as a vertical story. Tell us what you think.',
  },
  ar: {
    view: 'طريقة العرض', timeline: 'الخط الزمني', story: 'قصة', jump: 'انتقل إلى', themes: 'إظهار المواضيع', decades: 'العقود',
    present: 'الحاضر', now: 'الآن', events: (n: number) => `عدد الأحداث: ${n}`, none: 'لا أحداث في هذه الحقبة للمواضيع التي اخترتها.',
    referenced: 'موثّق', review: 'قيد المراجعة التحريرية', contested: 'نقاط خلافية',
    more: 'اقرأ المزيد', less: 'عرض أقل', open: 'افتح المادة', end: 'وصلت إلى أقدم مادة.', top: 'العودة إلى الحاضر',
    feed: 'الأحداث من الأحدث إلى الأقدم', test: 'صفحة تجريبية: الخط الزمني كقصة عمودية. أخبرنا برأيك.',
  },
};

export default function StoryMode({ lang, events, periods, categories, timelineHref }: {
  lang: 'en' | 'ar'; events: StoryEvent[]; periods: StoryPeriod[]; categories: { id: string; name: string; color: string }[]; timelineHref: string;
}) {
  const L = T[lang];
  const [on, setOn] = useState<Set<string>>(() => new Set(categories.map((c) => c.id)));
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [sheet, setSheet] = useState(false);
  const [now, setNow] = useState<{ year: number; period: string } | null>(null);
  const [progress, setProgress] = useState(0);
  const feed = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => events.filter((e) => !e.categoryId || on.has(e.categoryId)), [events, on]);
  const byPeriod = useMemo(() => periods.map((p) => ({ p, items: shown.filter((e) => e.period === p.id) })), [periods, shown]);
  const decades = useMemo(() => [...new Set(shown.map((e) => Math.floor(e.year / 10) * 10))].sort((a, b) => b - a), [shown]);
  const periodName = (id: string | null) => periods.find((p) => p.id === id)?.name ?? '';

  const toggle = (id: string) => setOn((s) => {
    if (s.size === categories.length) return new Set([id]);            // first tap: only this theme
    const n = new Set(s);
    if (n.has(id)) { n.delete(id); return n.size ? n : new Set(categories.map((c) => c.id)); } // last one off: all back
    n.add(id); return n;
  });

  // Which year and period are under the sticky bar.
  useEffect(() => {
    const root = feed.current; if (!root) return;
    const io = new IntersectionObserver((entries) => {
      const t = entries.filter((x) => x.isIntersecting).map((x) => x.target as HTMLElement)[0];
      if (t) setNow({ year: Number(t.dataset.y), period: t.dataset.p ?? '' });
    }, { rootMargin: '-140px 0px -70% 0px' });
    root.querySelectorAll('[data-y]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [shown]);

  useEffect(() => {
    const onScroll = () => {
      const el = feed.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - innerHeight * 0.5;
      setProgress(Math.max(0, Math.min(1, (140 - r.top) / (total > 0 ? total : 1))));
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!sheet) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !sheetRef.current?.contains(e.target as Node)) setSheet(false);
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [sheet]);

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const firstOfDecade = (d: number) => shown.find((e) => Math.floor(e.year / 10) * 10 === d);
  const nowDecade = now ? Math.floor(now.year / 10) * 10 : null;

  return (
    <div>
      {/* Sticky bar: where you are, jump menu, theme filters */}
      <div className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-[1180px] items-center gap-3 px-4 pb-2 pt-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-baseline gap-2.5" aria-live="polite">
            <span className="font-serif text-[30px] font-medium leading-none tabular-nums text-oxblood">{now?.year ?? shown[0]?.year ?? periods[0]?.end ?? periods[0]?.start}</span>
            <span className="truncate text-sm text-ink-soft">{now ? periodName(now.period) : periods[0]?.name}</span>
          </div>
          <div role="group" aria-label={L.view} className="hidden shrink-0 rounded-full border border-line p-0.5 sm:inline-flex">
            <Link href={timelineHref} className="rounded-full px-3 py-1.5 text-sm text-ink-soft hover:text-ink">{L.timeline}</Link>
            <span aria-current="page" className="rounded-full bg-ink px-3 py-1.5 text-sm text-paper">{L.story}</span>
          </div>
          <div ref={sheetRef} className="relative shrink-0">
            <button type="button" aria-expanded={sheet} aria-haspopup="menu" onClick={() => setSheet((o) => !o)}
              className="min-h-[40px] whitespace-nowrap rounded-full border border-line bg-paper px-3.5 py-2 text-sm hover:bg-tint">{L.jump} ▾</button>
            {sheet && (
              <div role="menu" className="absolute end-0 top-full z-40 mt-1.5 w-[min(300px,calc(100vw-2rem))] rounded-xl border border-line bg-paper p-1.5 shadow-lg">
                {periods.map((p) => (
                  <button key={p.id} type="button" role="menuitem" onClick={() => { setSheet(false); go(`p-${p.id}`); }}
                    className="flex w-full items-baseline justify-between gap-3 rounded-lg px-3 py-2.5 text-start text-[15px] hover:bg-tint">
                    <span className="flex items-center gap-2"><i aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />{p.name}</span>
                    <small className="shrink-0 tabular-nums text-ink-mute"><bdi dir="ltr">{p.start}–{p.end ?? L.now}</bdi></small>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div role="group" aria-label={L.themes} className="mx-auto flex max-w-[1180px] gap-1.5 overflow-x-auto px-4 pb-2.5 [scrollbar-width:none] sm:px-6">
          {categories.map((c) => {
            const active = on.has(c.id);
            return (
              <button key={c.id} type="button" aria-pressed={active} onClick={() => toggle(c.id)}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] ${active ? 'border-line text-ink-soft' : 'border-line text-ink-mute line-through opacity-50'}`}>
                <i aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.name}
              </button>
            );
          })}
        </div>
        <div aria-hidden="true" className="absolute bottom-[-1px] start-0 h-0.5 bg-oxblood" style={{ width: `${progress * 100}%` }} />
      </div>

      <main className="mx-auto grid max-w-[1180px] gap-10 px-4 pb-20 pt-3 sm:px-6 lg:grid-cols-[minmax(0,1fr)_120px]">
        <div>
          <p className="text-[12.5px] text-ink-mute">{L.test}</p>
          <div ref={feed} aria-label={L.feed} className="relative ps-11 before:absolute before:bottom-0 before:start-[15px] before:top-0 before:w-0.5 before:bg-line">
            {byPeriod.map(({ p, items }) => {
              let last: number | null = null;
              return (
                <div key={p.id}>
                  <section id={`p-${p.id}`} data-y={items[0]?.year ?? p.end ?? p.start} data-p={p.id} className="relative mb-4 mt-10 scroll-mt-36">
                    <span aria-hidden="true" className="absolute -start-[37px] top-2 h-[18px] w-[18px] rounded-full border-[3px] border-paper" style={{ background: p.color }} />
                    <h2 className="font-serif text-[28px] font-medium leading-tight sm:text-[34px]">{p.name}</h2>
                    <p className="mt-1 text-sm tabular-nums text-ink-mute"><bdi dir="ltr">{p.start}–{p.end ?? L.present}</bdi> · {L.events(items.length)}</p>
                    {p.description && <p className="mt-2.5 max-w-[62ch] text-ink-soft">{p.description}</p>}
                  </section>
                  {!items.length && <p className="py-4 text-sm text-ink-mute">{L.none}</p>}
                  {items.map((e) => {
                    const head = e.year !== last;
                    last = e.year;
                    const isOpen = open.has(e.id);
                    const tl = e.english ? { lang: 'en', dir: 'ltr' as const } : {};
                    return (
                      <div key={e.id}>
                        {head && (
                          <div id={`y-${e.year}`} data-y={e.year} data-p={p.id} className="relative mb-1.5 mt-6 scroll-mt-36 font-serif text-2xl font-medium tabular-nums text-oxblood">
                            <span aria-hidden="true" className="absolute -start-[33px] top-[13px] h-0.5 w-2.5 bg-line" />{e.year}
                          </div>
                        )}
                        <article data-y={e.year} data-p={p.id} className="card mb-3 p-4 sm:p-5">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-ink-mute">
                            <span>{e.date}</span>
                            {e.location && <span>· {e.location}</span>}
                            {e.category && <span className="inline-flex items-center gap-1.5"><i aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: e.color ?? '#888' }} />{e.category}</span>}
                            <span className={`rounded-full px-2 py-px text-[12px] font-medium ${e.verified ? 'bg-pine-soft text-pine' : 'bg-olive-soft text-olive'}`}>{e.verified ? L.referenced : L.review}</span>
                            {e.contested && <span className="rounded-full bg-oxblood-soft px-2 py-px text-[12px] font-medium text-oxblood">{L.contested}</span>}
                          </div>
                          <h3 className="mt-1.5 font-serif text-[21px] font-medium leading-snug" {...tl}>{e.title}</h3>
                          {e.summary && <p className="mt-1.5 text-ink-soft" {...tl}>{e.summary}</p>}
                          {isOpen && e.full && <p className="mt-2.5 whitespace-pre-line text-ink-soft" {...tl}>{e.full}</p>}
                          <div className="mt-2 flex flex-wrap items-center gap-x-5">
                            {e.full && (
                              <button type="button" aria-expanded={isOpen} onClick={() => setOpen((s) => { const n = new Set(s); n.has(e.id) ? n.delete(e.id) : n.add(e.id); return n; })}
                                className="min-h-[36px] text-sm font-medium text-oxblood">{isOpen ? L.less : L.more}</button>
                            )}
                            <Link href={e.href} className="min-h-[36px] py-2 text-sm text-ink-soft underline underline-offset-2 hover:text-ink">{L.open}</Link>
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>
              );
            })}
            <p className="mt-9 text-sm text-ink-mute">{L.end} <button type="button" className="text-oxblood underline" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>{L.top}</button></p>
          </div>
        </div>
        <nav aria-label={L.decades} className="sticky top-36 hidden self-start border-s border-line lg:block">
          {decades.map((d) => (
            <button key={d} type="button" onClick={() => { const e = firstOfDecade(d); if (e) go(`y-${e.year}`); }}
              className={`block w-full px-3 py-1 text-start text-[13px] tabular-nums ${nowDecade === d ? 'font-semibold text-ink shadow-[inset_2px_0_0_var(--tw-shadow-color)] shadow-oxblood' : 'text-ink-mute hover:text-ink'}`}>{d}s</button>
          ))}
        </nav>
      </main>
    </div>
  );
}
