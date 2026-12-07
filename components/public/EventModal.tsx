'use client';

import { useEffect, useRef } from 'react';
import type { Category, Period, TimelineEvent } from '@/lib/types';
import EventDetail from './EventDetail';
import { eventPath } from '@/lib/slug';
import { useLang } from '@/components/LangProvider';
import { t } from '@/lib/i18n';

export default function EventModal({ event, periods, categories, onClose, onPrev, onNext, showPermalink = true }: {
  event: TimelineEvent; periods: Period[]; categories: Category[]; showPermalink?: boolean;
  onClose: () => void; onPrev?: () => void; onNext?: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const lang = useLang();
  const L = t(lang).modal;

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
      // Left/right follow the timeline: later is on the left in English, on the right in Arabic.
      const later = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
      const earlier = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
      if (ev.key === later && onPrev) onPrev();
      if (ev.key === earlier && onNext) onNext();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prevFocus?.focus?.();
    };
  }, [onClose, onPrev, onNext, lang]);

  useEffect(() => { panel.current?.scrollTo({ top: 0 }); }, [event.id]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="event-title">
      <button className="absolute inset-0 bg-ink/30 backdrop-blur-[1px]" aria-label={L.close} onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        className="relative h-full w-full max-w-2xl overflow-y-auto bg-sand-50 shadow-2xl outline-none animate-fade-up"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-sand-300 bg-sand-50/95 px-5 py-3 backdrop-blur sm:px-8">
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={onPrev} disabled={!onPrev} aria-label={L.laterLabel}>{L.later}</button>
            <button className="btn-ghost" onClick={onNext} disabled={!onNext} aria-label={L.earlierLabel}>{L.earlier}</button>
          </div>
          <div className="flex items-center gap-2">
            {showPermalink && <a className="btn-ghost hidden sm:inline-flex" href={eventPath(event)}>{L.open}</a>}
            <button className="btn-primary" onClick={onClose}>{L.close}</button>
          </div>
        </div>
        <div className="px-5 py-6 sm:px-8 sm:py-8" id="event-title">
          <EventDetail event={event} periods={periods} categories={categories} showSuggest />
        </div>
      </div>
    </div>
  );
}
