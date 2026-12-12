import type { Category, Period, TimelineEvent } from '@/lib/types';
import { RESOURCE_TYPES } from '@/lib/types';
import { formatEventDate, formatTimestamp, periodFor } from '@/lib/dates';
import { hostname, safeUrl } from '@/lib/url';
import { eventPath, periodPath, personPath } from '@/lib/slug';
import CiteBox, { CiteButton } from './CiteBox';
import ShareButton from './ShareButton';
import PrintButton from './PrintButton';
import { cite } from '@/lib/cite';
import { C, dc } from '@/lib/data-colour';
import { t } from '@/lib/i18n';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** What the citation box needs about an entry. */
export function citeSourceFor(e: TimelineEvent) {
  return { title: e.title, url: `${SITE}${eventPath(e)}`, modified: e.updated_at, key: e.slug || e.id };
}

/** Chicago-style web citation (the default style). */
export function citationFor(e: TimelineEvent) {
  return cite('chicago', citeSourceFor(e));
}

/** Full event content. Pure/presentational: used in the modal, on /events/[id] and in admin preview. */
export default function EventDetail({ event: e, periods, categories, headingLevel = 'h2', showCitation = false, showSuggest = false }: {
  event: TimelineEvent; periods: Period[]; categories: Category[]; headingLevel?: 'h1' | 'h2'; showCitation?: boolean; showSuggest?: boolean;
}) {
  const cat = categories.find((c) => c.id === e.category_id);
  const period = periodFor(e, periods);
  const L = t(e.lang);
  // Arabic site, entry not yet translated: the English text is shown, marked as English.
  const fallback = e.lang === 'ar' && !e.translated;
  const textLang = fallback ? { lang: 'en', dir: 'ltr' as const } : {};
  // Translated title, but some text still in English (published with only its title).
  const partly = e.lang === 'ar' && !!e.translated && !!e.en_fields?.length;
  const fieldLang = (f: string) => (fallback || (partly && e.en_fields!.includes(f)) ? { lang: 'en', dir: 'ltr' as const } : {});
  const H = headingLevel;
  const img = safeUrl(e.image_url);
  const grouped = RESOURCE_TYPES.map((rt) => ({ ...rt, label: L.resourceTypes[rt.value] ?? rt.label, items: e.resources.filter((r) => r.resource_type === rt.value && safeUrl(r.url)) })).filter((g) => g.items.length);

  return (
    <article>
      <div className="flex flex-wrap items-center gap-2">
        {cat && (
          <span className="chip cat-chip border-transparent" style={{ ['--cat' as string]: cat.color ?? '#4a4640' }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: dc(cat.color ?? '#4a4640') }} />
            {cat.name}
          </span>
        )}
        {period && (periodPath(period)
          ? <a href={periodPath(period)!} className="chip border-sand-300 text-ink-soft hover:border-ink-mute hover:text-ink">{period.name}</a>
          : <span className="chip border-sand-300 text-ink-soft">{period.name}</span>)}
        <VerificationBadge e={e} />
        {showSuggest && e.verification_status !== 'placeholder' && (
          <div className="ms-auto flex items-center gap-2 print:hidden">
            {showCitation && <CiteButton />}
            {showCitation && <PrintButton />}
            <ShareButton path={eventPath(e)} title={e.title} dateLabel={formatEventDate(e)} itemId={e.slug || e.id} />
          </div>
        )}
      </div>

      {fallback && (
        <p className="mt-4 rounded-md border border-line bg-tint px-3 py-2 text-[13.5px] text-ink-soft" role="note">
          <strong className="font-semibold text-ink">{L.event.notTranslated}.</strong> {L.event.notTranslatedNote}
        </p>
      )}
      {partly && (
        <p className="mt-4 rounded-md border border-line bg-tint px-3 py-2 text-[13.5px] text-ink-soft" role="note">
          <strong className="font-semibold text-ink">{L.event.partlyTranslated}.</strong> {L.event.partlyTranslatedNote}
        </p>
      )}
      <p className="mt-4 text-sm font-medium tabular-nums text-ink-mute">
        {formatEventDate(e)}
        {e.date_precision === 'approximate' && !e.date_label?.startsWith('c.') && e.lang !== 'ar' && <span className="ms-1 text-xs">{L.event.approximate}</span>}
        {e.location && <> · <span {...fieldLang('location')}>{e.location}</span></>}
      </p>
      <H {...textLang} className="mt-1 font-serif text-[28px] font-medium leading-tight text-ink sm:text-[32px]">{e.title}</H>

      {e.short_description && <p {...fieldLang('short_description')} className="mt-4 text-[17px] leading-relaxed text-ink-soft">{e.short_description}</p>}

      {img && (
        <figure className="mt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt={e.image_caption ?? e.title} className="w-full rounded-md border border-sand-300 object-cover" loading="lazy" referrerPolicy="no-referrer" />
          <figcaption className="mt-2 text-xs text-ink-mute">
              <span {...fieldLang('image_caption')}>{e.image_caption}</span>
              {e.image_attribution && <span className="block">{L.event.source} <span dir="auto">{e.image_attribution}</span></span>}
              <span className="block italic">{L.event.imageRights}</span>
          </figcaption>
        </figure>
      )}

      {e.full_description && (
        <div {...fieldLang('full_description')} className="prose-archive mt-6 text-[15px] text-ink">
          {e.full_description.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
        </div>
      )}

      {e.contested_notes && (
        <section className="mt-6 rounded-md border-s-4 border-olive bg-olive-soft/60 px-4 py-3">
          <h3 className="eyebrow !text-olive">{L.event.disputed}</h3>
          <div {...fieldLang('contested_notes')} className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            {e.contested_notes.split(/\n{2,}/).map((para, i) => <p key={i} className="mb-2 last:mb-0">{para}</p>)}
          </div>
        </section>
      )}

      {e.actors.length > 0 && (
        <section className="mt-6">
          <h3 className="eyebrow">{L.event.actors}</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {e.actors.map((a) => (
              <li key={a.id}>
                {personPath(a)
                  ? <a href={personPath(a)!} className="block rounded-md bg-sand-200 px-2.5 py-1 text-sm text-ink hover:bg-sand-300">{a.name}</a>
                  : <span className="block rounded-md bg-sand-200 px-2.5 py-1 text-sm text-ink">{a.name}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="eyebrow">{L.event.references}</h3>
          {showSuggest && <a href="/sources" className="text-xs text-ink-mute hover:text-ink hover:underline print:hidden">{L.event.allSources}{L.englishOnly}</a>}
        </div>
        {grouped.length === 0 ? (
          <p className="mt-2 text-sm italic text-ink-mute">{L.event.noRefs}</p>
        ) : (
          <div className="mt-2 space-y-4">
            {grouped.map((g) => (
              <div key={g.value}>
                <div className="text-xs font-medium text-ink-mute">{g.label}</div>
                <ul className="mt-1 divide-y divide-sand-200 rounded-md border border-sand-300 bg-paper">
                  {g.items.map((r, i) => (
                    <li key={r.id ?? i}>
                      <a href={safeUrl(r.url)!} target="_blank" rel="noopener noreferrer nofollow" className="group flex items-start justify-between gap-3 px-3 py-2.5 hover:bg-tint">
                        <span dir="auto">
                          <span className="block text-sm font-medium text-ink group-hover:text-pine group-hover:underline">{r.title}</span>
                          <span className="block text-xs text-ink-mute">
                            {[r.publisher, r.publication_date, hostname(r.url)].filter(Boolean).join(' · ')}
                          </span>
                          <span className="hidden break-all text-[8.5pt] text-ink-soft print:block">{r.url}</span>
                        </span>
                        <span aria-hidden className="mt-0.5 text-ink-mute print:hidden">↗</span>
                        <span className="sr-only">{L.event.opensNewTab}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {e.tags.length > 0 && e.lang !== 'ar' && (
        <p className="mt-6 text-xs text-ink-mute">{L.event.keywords} {e.tags.join(', ')}</p>
      )}
      <p className="mt-2 text-xs text-ink-mute">{L.event.updated} {formatTimestamp(e.updated_at, e.lang ?? 'en')}</p>
      {showSuggest && e.verification_status !== 'placeholder' && (
        <p className="mt-4 text-sm text-ink-soft print:hidden">
          {L.event.errorPrompt}{' '}
          <a href={`/suggest?event=${encodeURIComponent(e.slug || e.id)}`} className="font-medium text-oxblood underline underline-offset-2 hover:text-ink">
            {L.event.suggest}
          </a>{L.englishOnly}
        </p>
      )}
      {showCitation && <CiteBox source={citeSourceFor(e)} />}
      {showCitation && (
        <p className="mt-6 hidden border-t border-line pt-3 text-[9pt] leading-relaxed text-ink-soft print:block">
          <strong className="font-medium text-ink">{L.event.citeAs}</strong> <span dir="auto">{citationFor(e)}</span>
          <br />{L.event.licenceLine}
        </p>
      )}
    </article>
  );
}

export function VerificationBadge({ e }: { e: Pick<TimelineEvent, 'verification_status' | 'is_demo' | 'lang'> }) {
  const B = t(e.lang).badge;
  return (
    <>
      {e.verification_status === 'placeholder' && (
        <span className="chip border-oxblood/30 bg-oxblood-soft text-oxblood" title={B.placeholderTitle}>{B.placeholder}</span>
      )}
      {e.verification_status === 'needs_review' && (
        <span className="chip border-olive/30 bg-olive-soft text-olive" title={B.reviewTitle}>{B.review}</span>
      )}
      {e.verification_status === 'verified' && (
        <span className="chip border-pine/25 bg-pine-soft text-pine" title={B.referencedTitle}>{B.referenced}</span>
      )}
      {e.is_demo && <span className="chip border-sand-300 bg-sand-200 text-ink-soft" title={B.demoTitle}>{B.demo}</span>}
    </>
  );
}
