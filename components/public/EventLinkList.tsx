import type { Category, TimelineEvent } from '@/lib/types';
import { formatShortDate } from '@/lib/dates';
import { eventPath } from '@/lib/slug';
import { C, dc } from '@/lib/data-colour';
import { t } from '@/lib/i18n';

/** Plain, crawlable list of events (server-rendered). */
export default function EventLinkList({ events, categories }: { events: TimelineEvent[]; categories: Category[] }) {
  return (
    <ol className="border-t border-line">
      {events.map((e) => {
        const c = categories.find((cc) => cc.id === e.category_id);
        return (
          <li key={e.id}>
            <a href={eventPath(e)} className="grid gap-1 border-b border-line px-1.5 py-3.5 hover:bg-tint sm:grid-cols-[8em_minmax(0,1fr)_9em] sm:gap-4">
              <span className="whitespace-nowrap text-sm tabular-nums text-ink-mute">{formatShortDate(e)}</span>
              <span>
                <span className="block font-medium text-ink" {...(e.lang === 'ar' && !e.translated ? { lang: 'en', dir: 'ltr' } : {})}>{e.title}</span>
                {e.lang === 'ar' && !e.translated && <span className="mt-0.5 inline-block rounded-sm bg-tint px-1.5 text-[11.5px] text-ink-mute">{t('ar').untranslated}</span>}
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
  );
}
