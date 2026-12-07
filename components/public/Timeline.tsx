'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Category, Period, TimelineEvent } from '@/lib/types';
import { currentYear, eventYear, formatShortDate } from '@/lib/dates';
import { eventPath } from '@/lib/slug';
import { C, dc } from '@/lib/data-colour';
import { useLang } from '@/components/LangProvider';
import { t } from '@/lib/i18n';

/* ------------------------------------------------------------------ *
 * Layout
 * Present is on the left; moving right goes back in time. On the Arabic
 * site everything is mirrored: present on the right, the past to the left.
 * Positions are computed as "distance from the present" either way and
 * applied from the right edge in Arabic; scroll offsets are converted too.
 * The time axis runs through the middle; events alternate above and
 * below it (two rows per side). Each year gets a base width plus a
 * slot per event, so busy years open up and quiet centuries compress.
 * ------------------------------------------------------------------ */
const BASE_PX = 5;
const SLOT_PX = 84;
const PAD = 96;
const LANE_H = 76;
const CARD_W = 188;
const CARD_H = 58;
const GAP = 30;                         // space between axis and nearest card row
const LABEL_H = 34;                     // year labels under the axis
const AXIS_Y = 40 + 2 * LANE_H + GAP;
const BELOW_Y = AXIS_Y + LABEL_H;
const BAND_Y = BELOW_Y + 2 * LANE_H + 22;
const HEIGHT = BAND_Y + 46;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 6;
const COMPACT_BELOW = 0.65;

/** lanes 0/1 sit above the axis (near/far), 2/3 below (near/far) */
const cardTop = (lane: number) => (lane < 2 ? AXIS_Y - GAP - CARD_H - lane * LANE_H : BELOW_Y + (lane - 2) * LANE_H);

type Scale = {
  maxYear: number;
  minYear: number;
  width: number;
  left: Map<number, number>;
  w: Map<number, number>;
  yearToX: (yf: number) => number;
  xToYear: (x: number) => number;
};

function buildScale(all: TimelineEvent[], periods: Period[], zoom: number): Scale {
  const maxYear = currentYear();
  const earliest = Math.min(...all.map(eventYear), ...periods.map((p) => p.start_year), maxYear - 20);
  const minYear = Math.floor((earliest - 4) / 10) * 10;
  const counts = new Map<number, number>();
  all.forEach((e) => counts.set(eventYear(e), (counts.get(eventYear(e)) ?? 0) + 1));

  const left = new Map<number, number>();
  const w = new Map<number, number>();
  let x = PAD;
  for (let y = maxYear; y >= minYear; y--) {
    const width = (BASE_PX + SLOT_PX * (counts.get(y) ?? 0)) * zoom;
    left.set(y, x);
    w.set(y, width);
    x += width;
  }
  const yearToX = (yf: number) => {
    if (yf >= maxYear + 1) return PAD;
    const y = Math.min(maxYear, Math.max(minYear, Math.floor(yf)));
    return left.get(y)! + (1 - Math.min(1, Math.max(0, yf - y))) * w.get(y)!;
  };
  const xToYear = (px: number) => {
    if (px <= PAD) return maxYear + 1;
    for (let y = maxYear; y >= minYear; y--) {
      const l = left.get(y)!, ww = w.get(y)!;
      if (px <= l + ww) return y + 1 - (px - l) / ww;
    }
    return minYear;
  };
  return { maxYear, minYear, width: x + PAD, left, w, yearToX, xToYear };
}

export interface TimelineHandle {
  scrollToEvent: (id: string) => void;
  zoomToPeriod: (periodId: string) => void;
  scrollToStart: () => void;
}

interface Props {
  allEvents: TimelineEvent[];
  visibleIds: Set<string>;
  periods: Period[];
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const Timeline = forwardRef<TimelineHandle, Props>(function Timeline(
  { allEvents, visibleIds, periods, categories, selectedId, onSelect },
  ref,
) {
  const trackRef = useRef<HTMLDivElement>(null);
  const lang = useLang();
  const rtl = lang === 'ar';
  const L = t(lang).timeline;
  /** Distance scrolled away from the present, whatever the direction. */
  const getScroll = useCallback(() => { const el = trackRef.current; return el ? (rtl ? -el.scrollLeft : el.scrollLeft) : 0; }, [rtl]);
  const scrollToX = useCallback((x: number, smooth = true) => trackRef.current?.scrollTo({ left: rtl ? -x : x, behavior: smooth ? 'smooth' : 'auto' }), [rtl]);
  const side = rtl ? 'right' : 'left';
  const at = (x: number) => ({ [side]: x });
  const centre = rtl ? 'translate-x-1/2' : '-translate-x-1/2';
  const [zoom, setZoom] = useState(1);
  const [view, setView] = useState({ left: 0, width: 1 });
  const anchor = useRef<{ year: number; offset: number } | null>(null);
  const drag = useRef<{ x: number; scroll: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const scale = useMemo(() => buildScale(allEvents, periods, zoom), [allEvents, periods, zoom]);
  const catColor = useCallback((id: string | null) => dc(categories.find((c) => c.id === id)?.color ?? '#46494e'), [categories]);
  const compact = zoom < COMPACT_BELOW;

  /* ---------- positions + lane packing (alternating above / below) ---------- */
  const placed = useMemo(() => {
    const byYear = new Map<number, TimelineEvent[]>();
    [...allEvents]
      .sort((a, b) => b.event_date.localeCompare(a.event_date))
      .forEach((e) => byYear.set(eventYear(e), [...(byYear.get(eventYear(e)) ?? []), e]));
    const out: { e: TimelineEvent; x: number; lane: number }[] = [];
    byYear.forEach((list, y) => {
      const l = scale.left.get(y), ww = scale.w.get(y);
      if (l === undefined || ww === undefined) return;
      list.forEach((e, r) => out.push({ e, x: l + ((r + 0.5) / list.length) * ww, lane: 0 }));
    });
    out.sort((a, b) => a.x - b.x);
    const ends = [-Infinity, -Infinity, -Infinity, -Infinity];
    let n = 0;
    for (const p of out) {
      if (!visibleIds.has(p.e.id)) continue;
      const order = n++ % 2 ? [2, 3, 0, 1] : [0, 1, 2, 3];
      let lane = order.find((k) => ends[k] + 10 < p.x - 10);
      if (lane === undefined) lane = order.reduce((a, k) => (ends[k] < ends[a] ? k : a), order[0]);
      p.lane = lane;
      ends[lane] = p.x - 10 + CARD_W;
    }
    return out;
  }, [allEvents, scale, visibleIds]);

  /* ---------- year labels ---------- */
  const ticks = useMemo(() => {
    const res: { y: number; x: number; major: boolean; centred: boolean }[] = [];
    let lastX = -Infinity;
    for (let y = scale.maxYear; y >= scale.minYear; y--) {
      const ww = scale.w.get(y)!;
      const centred = ww >= 60;
      const step = centred ? 1 : [1, 5, 10, 25, 50, 100].find((s) => ww * s >= 58) ?? 100;
      const x = centred ? scale.left.get(y)! + ww / 2 : scale.left.get(y)! + ww;
      if (y % step === 0 && x - lastX >= 52) {
        res.push({ y, x, major: centred || y % 50 === 0, centred });
        lastX = x;
      }
    }
    return res;
  }, [scale]);

  const bands = useMemo(
    () =>
      periods
        .map((p) => ({ p, x1: scale.yearToX(p.end_year ?? scale.maxYear + 1), x2: scale.yearToX(Math.max(p.start_year, scale.minYear)) }))
        .filter((b) => b.x2 > b.x1),
    [periods, scale],
  );

  /* ---------- view tracking ---------- */
  const syncView = useCallback(() => {
    const el = trackRef.current;
    if (el) setView({ left: rtl ? -el.scrollLeft : el.scrollLeft, width: el.clientWidth });
  }, [rtl]);
  useEffect(() => {
    syncView();
    window.addEventListener('resize', syncView);
    return () => window.removeEventListener('resize', syncView);
  }, [syncView]);

  /* ---------- zoom around an anchor ---------- */
  const zoomTo = useCallback(
    (next: number, clientX?: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const offset = clientX !== undefined ? (rtl ? rect.right - clientX : clientX - rect.left) : el.clientWidth / 2;
      anchor.current = { year: scale.xToYear(getScroll() + offset), offset };
      setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next)));
    },
    [scale, rtl, getScroll],
  );
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (el && anchor.current) {
      const x = scale.yearToX(anchor.current.year) - anchor.current.offset;
      el.scrollLeft = rtl ? -x : x;
      anchor.current = null;
      syncView();
    }
  }, [scale, syncView, rtl]);

  /* ---------- wheel: vertical wheel scrolls sideways, ctrl/pinch zooms ---------- */
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onWheel = (ev: WheelEvent) => {
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault();
        zoomTo(zoom * Math.exp(-ev.deltaY * 0.01), ev.clientX);
      } else if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
        ev.preventDefault();
        el.scrollLeft += rtl ? -ev.deltaY : ev.deltaY; // wheel down = back in time
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoom, zoomTo, rtl]);

  /* ---------- mouse drag (touch uses native scrolling) ---------- */
  const onPointerDown = (ev: React.PointerEvent) => {
    if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
    drag.current = { x: ev.clientX, scroll: trackRef.current!.scrollLeft, moved: false };
  };
  const onPointerMove = (ev: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = ev.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 4) {
      d.moved = true;
      trackRef.current!.classList.add('dragging');
      trackRef.current!.setPointerCapture(ev.pointerId);
    }
    if (d.moved) trackRef.current!.scrollLeft = d.scroll - dx;
  };
  const endDrag = () => {
    if (drag.current?.moved) {
      suppressClick.current = true;
      setTimeout(() => (suppressClick.current = false), 0);
    }
    drag.current = null;
    trackRef.current?.classList.remove('dragging');
  };

  /** dir 1 = back in time, -1 = towards the present. */
  const scrollBy = (dir: 1 | -1) => trackRef.current?.scrollBy({ left: (rtl ? -dir : dir) * trackRef.current.clientWidth * 0.75, behavior: 'smooth' });

  const onKeyDown = (ev: React.KeyboardEvent) => {
    const el = trackRef.current!;
    if (ev.key === 'ArrowRight') { el.scrollBy({ left: 240, behavior: 'smooth' }); ev.preventDefault(); }
    if (ev.key === 'ArrowLeft') { el.scrollBy({ left: -240, behavior: 'smooth' }); ev.preventDefault(); }
    if (ev.key === '+' || ev.key === '=') zoomTo(zoom * 1.4);
    if (ev.key === '-') zoomTo(zoom / 1.4);
    if (ev.key === 'Home') el.scrollTo({ left: 0, behavior: 'smooth' });
    if (ev.key === 'End') el.scrollTo({ left: rtl ? -el.scrollWidth : el.scrollWidth, behavior: 'smooth' });
  };

  /* ---------- imperative API ---------- */
  const scrollToEvent = useCallback((id: string) => {
    const p = placed.find((pp) => pp.e.id === id);
    const el = trackRef.current;
    if (p && el) scrollToX(p.x - el.clientWidth / 3);
  }, [placed, scrollToX]);

  const zoomToPeriod = useCallback((periodId: string) => {
    const p = periods.find((pp) => pp.id === periodId);
    const el = trackRef.current;
    if (!p || !el) return;
    const hi = p.end_year ?? scale.maxYear + 1;
    const span = scale.yearToX(Math.max(p.start_year, scale.minYear)) - scale.yearToX(hi);
    anchor.current = { year: hi, offset: PAD / 2 };
    setZoom(Math.min(MAX_ZOOM, Math.max(COMPACT_BELOW, (zoom * (el.clientWidth - 2 * PAD)) / Math.max(span, 1))));
  }, [periods, scale, zoom]);

  const scrollToStart = useCallback(() => trackRef.current?.scrollTo({ left: 0, behavior: 'smooth' }), []);

  useImperativeHandle(ref, () => ({ scrollToEvent, zoomToPeriod, scrollToStart }), [scrollToEvent, zoomToPeriod, scrollToStart]);

  /* ---------- jump to the latest matching event when filters change ---------- */
  const firstVisible = placed.find((p) => visibleIds.has(p.e.id));
  const prevSize = useRef(visibleIds.size);
  useEffect(() => {
    const el = trackRef.current;
    if (el && firstVisible && prevSize.current !== visibleIds.size) {
      const sc = getScroll();
      const inView = firstVisible.x > sc && firstVisible.x < sc + el.clientWidth;
      if (!inView) scrollToX(Math.max(0, firstVisible.x - 120));
    }
    prevSize.current = visibleIds.size;
  }, [visibleIds, firstVisible, getScroll, scrollToX]);

  const midYear = scale.xToYear(view.left + view.width / 2);
  const currentPeriod = periods.find((p) => midYear >= p.start_year && midYear < (p.end_year ?? scale.maxYear + 1));
  const range = `${Math.floor(scale.xToYear(view.left + view.width))} – ${Math.min(scale.maxYear, Math.floor(scale.xToYear(view.left)))}`;

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="font-serif text-[19px] text-ink" aria-live="polite">
          {currentPeriod?.name ?? L.label} <span className="ms-1 font-sans text-sm tabular-nums text-ink-mute">{range}</span>
        </p>
        <div className="flex items-center gap-1.5" role="group" aria-label={L.controls}>
          <button className="icon-btn" onClick={() => scrollBy(-1)} aria-label={L.later} title={L.later}>{rtl ? '›' : '‹'}</button>
          <button className="icon-btn" onClick={() => scrollBy(1)} aria-label={L.earlier} title={L.earlier}>{rtl ? '‹' : '›'}</button>
          <span className="mx-1 h-5 w-px bg-sand-300" />
          <button className="icon-btn" onClick={() => zoomTo(zoom / 1.4)} aria-label={L.zoomOut} title={L.zoomOut}>−</button>
          <span className="w-11 text-center text-[13px] tabular-nums text-ink-mute">{Math.round(zoom * 100)}%</span>
          <button className="icon-btn" onClick={() => zoomTo(zoom * 1.4)} aria-label={L.zoomIn} title={L.zoomIn}>+</button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="timeline-track no-scrollbar relative overflow-x-auto overflow-y-hidden rounded-[10px] border border-line bg-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-pine/40"
        style={{ height: HEIGHT, touchAction: 'pan-x' }}
        tabIndex={0}
        role="region"
        aria-label={L.region}
        onScroll={syncView}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        <div className="relative" style={{ width: scale.width, height: HEIGHT }}>
          {/* alternating period tint */}
          {bands.map(({ p, x1, x2 }, i) =>
            i % 2 ? <div key={`t-${p.id}`} className="absolute top-0 bg-tint" style={{ ...at(x1), width: x2 - x1, height: BAND_Y - 12 }} /> : null,
          )}

          {/* axis */}
          <div className="absolute h-px bg-ink/70" style={{ ...at(PAD - 40), width: scale.width - 2 * PAD + 80, top: AXIS_Y }} />

          {/* present marker */}
          <div className="absolute w-px bg-oxblood/45" style={{ ...at(PAD), top: 30, height: BAND_Y - 42 }} />
          <div className={`absolute ${centre} -translate-y-full whitespace-nowrap text-[11px] font-semibold text-oxblood`} style={{ ...at(PAD), top: 28 }}>
            {L.present} · {scale.maxYear}
          </div>

          {/* stems (beneath cards) */}
          {!compact &&
            placed.map(({ e, x, lane }) => {
              if (!visibleIds.has(e.id)) return null;
              const t = cardTop(lane);
              const y1 = lane < 2 ? t + CARD_H : AXIS_Y;
              const y2 = lane < 2 ? AXIS_Y : t;
              return (
                <div key={`s-${e.id}`} className="absolute w-px"
                  style={{ ...at(x), top: y1, height: y2 - y1, background: selectedId === e.id ? catColor(e.category_id) : C.line }} />
              );
            })}

          {/* year labels */}
          {ticks.map((t) => (
            <div key={t.y}>
              {!t.centred && (
                <div className={`absolute w-px ${t.major ? 'bg-ink/50' : 'bg-ink/30'}`}
                  style={{ ...at(t.x), top: AXIS_Y - (t.major ? 6 : 4), height: t.major ? 12 : 8 }} />
              )}
              <div
                className={`absolute z-[2] ${centre} bg-paper px-1.5 text-xs tabular-nums ${t.major ? 'font-semibold text-ink' : 'text-ink-mute'}`}
                style={{ ...at(t.x), top: AXIS_Y + 9 }}
              >
                {t.y}
              </div>
            </div>
          ))}

          {/* period bands */}
          {bands.map(({ p, x1, x2 }) => {
            const labelLeft = Math.max(6, Math.min(Math.max(x1, view.left + 8), x2 - 150) - x1);
            const color = dc(p.color ?? '#46494e');
            return (
              <button
                key={p.id}
                onClick={() => !suppressClick.current && zoomToPeriod(p.id)}
                className="absolute overflow-hidden rounded-sm text-start"
                style={{ ...at(x1 + 1), width: Math.max(2, x2 - x1 - 2), top: BAND_Y, height: 30, background: `color-mix(in srgb, ${color} 10%, transparent)`, borderTop: `3px solid ${color}` }}
                title={`${p.name} (${p.start_year}–${p.end_year ?? L.now}) – ${L.clickToZoom}`}
              >
                <span className="absolute top-1 whitespace-nowrap text-xs text-ink-soft" style={at(labelLeft)}>
                  {p.name} <span className="text-ink-mute">{p.start_year}–{p.end_year ?? L.now}</span>
                </span>
              </button>
            );
          })}

          {/* markers and cards */}
          {placed.map(({ e, x, lane }) => {
            if (!visibleIds.has(e.id)) return null;
            const color = catColor(e.category_id);
            const selected = selectedId === e.id;
            const placeholder = e.verification_status === 'placeholder';
            const open = () => !suppressClick.current && onSelect(e.id);
            return (
              <div key={e.id}>
                <button
                  onClick={open}
                  aria-label={`${formatShortDate(e)}: ${e.title}`}
                  title={compact ? `${formatShortDate(e)} – ${e.title}` : undefined}
                  className={`absolute z-[3] ${centre} -translate-y-1/2 rounded-full transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-pine`}
                  style={{
                    ...at(x), top: AXIS_Y, width: selected ? 16 : 12, height: selected ? 16 : 12,
                    background: placeholder ? C.paper : color,
                    border: placeholder ? `2px dashed ${color}` : `2px solid ${C.paper}`,
                    boxShadow: `0 0 0 1px ${color}`,
                  }}
                />
                {!compact && (
                  <a
                    href={eventPath(e)}
                    draggable={false}
                    onClick={(ev) => {
                      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return; // new tab etc.
                      ev.preventDefault();
                      open();
                    }}
                    tabIndex={-1}
                    className={`absolute block overflow-hidden rounded-lg border bg-paper px-[11px] py-[7px] text-start transition hover:-translate-y-0.5 hover:border-sand-300 hover:shadow-[0_4px_14px_rgba(20,20,20,0.06)] ${placeholder ? 'border-dashed' : ''}`}
                    style={{
                      ...at(x - 10), top: cardTop(lane), width: CARD_W, height: CARD_H,
                      borderColor: selected ? color : C.line,
                      boxShadow: selected ? `0 0 0 1px ${color}` : undefined,
                    }}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] tabular-nums text-ink-mute">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
                      {formatShortDate(e)}
                      {placeholder && <span className="rounded-sm bg-oxblood-soft px-1 text-[9.5px] font-semibold uppercase text-oxblood">{L.placeholder}</span>}
                    </span>
                    <span dir={e.lang === 'ar' && !e.translated ? 'ltr' : undefined} lang={e.lang === 'ar' && !e.translated ? 'en' : undefined} className="line-clamp-2 text-[13px] font-medium leading-[1.2] text-ink">{e.title}</span>
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Minimap scale={scale} periods={periods} view={view} events={placed.filter((p) => visibleIds.has(p.e.id))} catColor={catColor} rtl={rtl}
        onJump={(x) => scrollToX(x - view.width / 2, false)} />
    </div>
  );
});

function Minimap({ scale, periods, view, events, catColor, onJump, rtl }: {
  scale: Scale; periods: Period[]; view: { left: number; width: number };
  events: { e: TimelineEvent; x: number }[]; catColor: (id: string | null) => string; onJump: (x: number) => void; rtl: boolean;
}) {
  const side = rtl ? 'right' : 'left';
  const ref = useRef<HTMLDivElement>(null);
  const down = useRef(false);
  const jump = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    onJump(((rtl ? r.right - clientX : clientX - r.left) / r.width) * scale.width);
  };
  const pct = (x: number) => `${(x / scale.width) * 100}%`;
  return (
    <div
      ref={ref}
      className="relative mt-3 h-3.5 cursor-pointer select-none overflow-hidden rounded-md border border-line bg-paper"
      style={{ touchAction: 'none' }}
      onPointerDown={(e) => { down.current = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); jump(e.clientX); }}
      onPointerMove={(e) => down.current && jump(e.clientX)}
      onPointerUp={() => (down.current = false)}
      aria-hidden
    >
      {periods.map((p) => {
        const x1 = scale.yearToX(p.end_year ?? scale.maxYear + 1);
        const x2 = scale.yearToX(Math.max(p.start_year, scale.minYear));
        return <div key={p.id} className="absolute inset-y-0" style={{ [side]: pct(x1), width: pct(x2 - x1), background: `color-mix(in srgb, ${dc(p.color ?? '#46494e')} 14%, transparent)` }} />;
      })}
      {events.map(({ e, x }) => (
        <div key={e.id} className="absolute inset-y-[3px] w-[2px]" style={{ [side]: pct(x), background: catColor(e.category_id) }} />
      ))}
      <div className="absolute inset-y-0 rounded border-[1.5px] border-ink/80" style={{ [side]: pct(view.left), width: pct(view.width) }} />
    </div>
  );
}

export default Timeline;
