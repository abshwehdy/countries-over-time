'use client';

import { useEffect, useMemo, useRef } from 'react';
import Timeline, { type TimelineHandle } from './Timeline';
import type { Category, Period, TimelineEvent } from '@/lib/types';
import { eventPath } from '@/lib/slug';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');

/** The interactive timeline inside an embed: choosing an event opens it on Libya Over Time in a new tab. */
export default function EmbedTimeline({ events, periods, categories, periodId }: { events: TimelineEvent[]; periods: Period[]; categories: Category[]; periodId?: string }) {
  const ref = useRef<TimelineHandle>(null);
  const visible = useMemo(() => new Set(events.map((e) => e.id)), [events]);
  // Open on the chosen period, or on the most recent matching event, rather than on empty present-day years.
  useEffect(() => {
    const t = setTimeout(() => {
      if (periodId) ref.current?.zoomToPeriod(periodId);
      else {
        const latest = [...events].sort((a, b) => b.event_date.localeCompare(a.event_date))[0];
        if (latest) ref.current?.scrollToEvent(latest.id);
      }
    }, 60);
    return () => clearTimeout(t);
  }, [periodId, events]);

  const open = (id: string) => {
    const e = events.find((x) => x.id === id);
    if (e) window.open(`${SITE || window.location.origin}${eventPath(e)}?utm_source=embed&utm_medium=referral`, '_blank', 'noopener');
  };
  return <Timeline ref={ref} allEvents={events} visibleIds={visible} periods={periods} categories={categories} selectedId={null} onSelect={open} />;
}
