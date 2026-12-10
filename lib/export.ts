import { SITE } from '@/site.config';
import type { ArchiveData, TimelineEvent } from './types';
import { periodFor, sortChronological } from './dates';
import { eventPath } from './slug';
import { abs } from './seo';

const VERIFICATION_LABEL = { verified: 'Referenced', needs_review: 'Under editorial review', placeholder: 'Placeholder' } as const;

type Ctx = { data: ArchiveData };

/** The dataset's columns, in order. Descriptions are shown on the /data page. */
export const DATA_COLUMNS: { key: string; description: string; get: (e: TimelineEvent, c: Ctx) => string }[] = [
  { key: 'id', description: 'Permanent identifier of the entry.', get: (e) => e.id },
  { key: 'url', description: `Address of the entry on ${SITE.domain}.`, get: (e) => abs(eventPath(e)) },
  { key: 'title', description: 'Title of the event.', get: (e) => e.title },
  { key: 'date', description: 'Date as YYYY-MM-DD. For month or year precision, the day or month is a placeholder (01).', get: (e) => e.event_date },
  { key: 'date_precision', description: 'exact, month, year or approximate.', get: (e) => e.date_precision },
  { key: 'date_label', description: 'Date as written on the site when it differs from the plain date, e.g. a range.', get: (e) => e.date_label ?? '' },
  { key: 'period', description: 'Historical period the event belongs to.', get: (e, c) => periodFor(e, c.data.periods)?.name ?? '' },
  { key: 'category', description: 'Type of event, e.g. Political, Military, Economic.', get: (e, c) => c.data.categories.find((x) => x.id === e.category_id)?.name ?? '' },
  { key: 'location', description: 'Where the event took place.', get: (e) => e.location ?? '' },
  { key: 'people_and_organisations', description: 'People, institutions and groups involved, separated by " | ".', get: (e) => e.actors.map((a) => a.name).join(' | ') },
  { key: 'tags', description: 'Keywords, separated by " | ".', get: (e) => e.tags.join(' | ') },
  { key: 'summary', description: 'Short description.', get: (e) => e.short_description ?? '' },
  { key: 'description', description: 'Full description.', get: (e) => e.full_description ?? '' },
  { key: 'disputed_points', description: 'Contested facts or differing interpretations, where noted.', get: (e) => e.contested_notes ?? '' },
  { key: 'editorial_status', description: 'Referenced or Under editorial review (see About us).', get: (e) => VERIFICATION_LABEL[e.verification_status] },
  { key: 'source_count', description: 'Number of references listed.', get: (e) => String(e.resources.length) },
  { key: 'sources', description: 'References as "Title (Publisher, date) URL", separated by " | ".', get: (e) =>
      e.resources.map((r) => {
        const meta = [r.publisher, r.publication_date].filter(Boolean).join(', ');
        return `${r.title}${meta ? ` (${meta})` : ''} ${r.url}`.trim();
      }).join(' | ') },
  { key: 'last_updated', description: 'When the entry was last changed (UTC).', get: (e) => e.updated_at.slice(0, 19).replace('T', ' ') },
];

/** Entries included in the download: everything published except placeholder entries, oldest first. */
export function exportableEvents(data: ArchiveData) {
  return sortChronological(data.events.filter((e) => e.verification_status !== 'placeholder'), 'asc');
}

/** Quote a CSV cell and defuse spreadsheet formulas (=, +, -, @ at the start). */
export function csvCell(v: string) {
  let s = v.replace(/\r\n?/g, '\n');
  if (/^[=+\-@\t]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: string[][]) {
  // BOM so Excel opens accented and Arabic text correctly.
  return '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function buildEventsCsv(data: ArchiveData) {
  const ctx = { data };
  const header = DATA_COLUMNS.map((c) => c.key);
  return toCsv([header, ...exportableEvents(data).map((e) => DATA_COLUMNS.map((c) => c.get(e, ctx)))]);
}

export const exportFileName = (prefix = `${SITE.fileSlug}-events`) => `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`;
