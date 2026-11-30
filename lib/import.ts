/**
 * Spreadsheet import: turns rows from the import template (xlsx or csv) into
 * event payloads for `save_event`, with per-row errors and warnings.
 * Pure functions, used in the browser for the preview and on the server.
 */
import { eventSchema, type EventInput } from './validation';
import { safeUrl } from './url';
import type { Category, DatePrecision, Period, ResourceType } from './types';

export const MAX_SOURCES = 5;

/** Column headers, in template order. Matching is case/space/punctuation-insensitive. */
export const TEMPLATE_COLUMNS: { header: string; required?: boolean; help: string }[] = [
  { header: 'Title', required: true, help: 'Short, descriptive title (max 200 characters).' },
  { header: 'Date', required: true, help: '1951 · 1951-12 · 1951-12-24 · 24/12/1951 · December 1951 · c. 1551' },
  { header: 'Date precision', help: 'exact, month, year or approximate. Leave blank to work it out from the date.' },
  { header: 'Date label', help: 'Optional wording shown instead of the date, e.g. "Night of 10–11 September 2023".' },
  { header: 'Short description', help: 'One or two sentences (max 600 characters).' },
  { header: 'Full description', help: 'Longer text. Leave a blank line between paragraphs.' },
  { header: 'Disputed points', help: 'Contested facts or differing interpretations (shown publicly in a separate box).' },
  { header: 'Period', help: 'Exact period name, or blank to choose it from the date.' },
  { header: 'Category', help: 'Political, Military, Economic, Social, Constitutional, Diplomatic, Cultural or Institutional.' },
  { header: 'Location', help: 'City or region.' },
  { header: 'People involved', help: 'Individuals, institutions or groups, separated by semicolons (;).' },
  { header: 'Keywords', help: 'Separated by semicolons or commas.' },
  ...Array.from({ length: MAX_SOURCES }, (_, i) => [
    { header: `Source ${i + 1} title`, help: 'Title of the reference.' },
    { header: `Source ${i + 1} URL`, help: 'Full link starting with https://' },
    { header: `Source ${i + 1} type`, help: 'Academic, News, Official document, UN document, Book, Archive, Multimedia or Other.' },
    { header: `Source ${i + 1} publisher`, help: 'Publisher, institution or author.' },
    { header: `Source ${i + 1} date`, help: 'Publication date (optional).' },
  ]).flat(),
  { header: 'Image URL', help: 'Optional link to an image (https://).' },
  { header: 'Image caption', help: 'Optional.' },
  { header: 'Image credit', help: 'Source and licence of the image.' },
  { header: 'Verification', help: 'verified, needs review or placeholder. Blank = needs review.' },
  { header: 'Status', help: 'draft or published. Blank = the default chosen on the import page.' },
  { header: 'Featured', help: 'yes to show on the homepage.' },
  { header: 'Editorial notes', help: 'Internal only, never shown publicly.' },
  { header: 'Source notes', help: 'Internal: where the information came from.' },
];

export const keyOf = (h: unknown) =>
  String(h ?? '')
    .toLowerCase()
    .replace(/\*/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

const ALIASES: Record<string, string> = {
  event_title: 'title', event_date: 'date', year: 'date', precision: 'date_precision',
  description: 'short_description', summary: 'short_description', details: 'full_description',
  contested_notes: 'disputed_points', disputed: 'disputed_points', actors: 'people_involved',
  main_actors: 'people_involved', people: 'people_involved', tags: 'keywords', image_attribution: 'image_credit',
  verification_status: 'verification', is_featured: 'featured',
};

export type Cell = string | number | boolean | Date | null | undefined;

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const pad = (n: number) => String(n).padStart(2, '0');
const validYmd = (y: number, m: number, d: number) => {
  if (y < 1 || y > 3000 || m < 1 || m > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
};

/** Parse the many ways a date may be written in a spreadsheet. */
export function parseDate(v: Cell): { date: string; precision: DatePrecision } | { error: string } {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return { date: `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`, precision: 'exact' };
  }
  if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 3000) return { date: `${v}-01-01`, precision: 'year' };
  const s = String(v ?? '').trim().replace(/\s+/g, ' ');
  if (!s) return { error: 'Date is missing' };
  let m: RegExpMatchArray | null;

  if ((m = s.match(/^(?:c\.?|ca\.?|circa|about|approx\.?|~)\s*(\d{3,4})s?$/i))) return { date: `${m[1].padStart(4, '0')}-01-01`, precision: 'approximate' };
  if ((m = s.match(/^(\d{3,4})$/))) return { date: `${m[1].padStart(4, '0')}-01-01`, precision: 'year' };
  if ((m = s.match(/^(\d{4})-(\d{1,2})$/)) && +m[2] >= 1 && +m[2] <= 12) return { date: `${m[1]}-${pad(+m[2])}-01`, precision: 'month' };
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/)) && validYmd(+m[1], +m[2], +m[3])) return { date: `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`, precision: 'exact' };
  // Day first (UK / Libya): 24/12/1951, 24.12.1951, 24-12-1951
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)) && validYmd(+m[3], +m[2], +m[1])) return { date: `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`, precision: 'exact' };
  if ((m = s.match(/^(\d{1,2})[/.](\d{4})$/)) && +m[1] >= 1 && +m[1] <= 12) return { date: `${m[2]}-${pad(+m[1])}-01`, precision: 'month' };
  // Month names: "December 1951", "24 December 1951", "December 24, 1951", "Dec 1951"
  const monthIdx = (w: string) => MONTHS.findIndex((mm) => mm.startsWith(w.toLowerCase().replace('.', '')) && w.length >= 3);
  if ((m = s.match(/^([A-Za-z.]+) (\d{4})$/)) && monthIdx(m[1]) >= 0) return { date: `${m[2]}-${pad(monthIdx(m[1]) + 1)}-01`, precision: 'month' };
  if ((m = s.match(/^(\d{1,2}) ([A-Za-z.]+),? (\d{4})$/)) && monthIdx(m[2]) >= 0 && validYmd(+m[3], monthIdx(m[2]) + 1, +m[1]))
    return { date: `${m[3]}-${pad(monthIdx(m[2]) + 1)}-${pad(+m[1])}`, precision: 'exact' };
  if ((m = s.match(/^([A-Za-z.]+) (\d{1,2}),? (\d{4})$/)) && monthIdx(m[1]) >= 0 && validYmd(+m[3], monthIdx(m[1]) + 1, +m[2]))
    return { date: `${m[3]}-${pad(monthIdx(m[1]) + 1)}-${pad(+m[2])}`, precision: 'exact' };
  return { error: `Could not read the date "${s}"` };
}

const text = (v: Cell) => (v instanceof Date ? parseDateToIso(v) : String(v ?? '').trim());
const parseDateToIso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const list = (v: Cell, allowComma = false) =>
  [...new Set(text(v).split(allowComma ? /[;,\n]+/ : /[;\n]+/).map((s) => s.trim()).filter(Boolean))];

const RESOURCE_TYPES: Record<string, ResourceType> = {
  academic: 'academic', journal: 'academic', research: 'academic', news: 'news', newspaper: 'news', media: 'news',
  official: 'official', official_document: 'official', government: 'official', un: 'un', un_document: 'un', united_nations: 'un',
  book: 'book', archive: 'archive', archival: 'archive', multimedia: 'multimedia', video: 'multimedia', photo: 'multimedia', other: 'other',
};
const PRECISIONS: Record<string, DatePrecision> = { exact: 'exact', exact_date: 'exact', day: 'exact', month: 'month', month_and_year: 'month', year: 'year', year_only: 'year', approximate: 'approximate', approx: 'approximate', circa: 'approximate' };
const VERIF: Record<string, EventInput['verification_status']> = { verified: 'verified', referenced: 'verified', needs_review: 'needs_review', review: 'needs_review', unverified: 'needs_review', placeholder: 'placeholder' };
const STATUS: Record<string, EventInput['status']> = { draft: 'draft', published: 'published', publish: 'published', live: 'published', archived: 'archived' };
const truthy = (v: Cell) => ['yes', 'y', 'true', '1', 'x'].includes(text(v).toLowerCase());

export interface ImportRow {
  row: number;                 // spreadsheet row number (1-based, as shown in Excel)
  payload: EventInput | null;  // null when the row has errors
  title: string;
  date: string;
  errors: string[];
  warnings: string[];
  duplicate: boolean;
}

export interface ImportContext {
  periods: Period[];
  categories: Category[];
  existing: { title: string; event_date: string }[];
  defaultStatus: 'draft' | 'published';
}

const normTitle = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();

/** Rows (arrays of cells) from one sheet → validated import rows. */
export function buildImport(sheet: Cell[][], ctx: ImportContext): { rows: ImportRow[]; headerError?: string; unknownColumns: string[] } {
  const headerIdx = sheet.findIndex((r) => r.some((c) => (ALIASES[keyOf(c)] ?? keyOf(c)) === 'title'));
  if (headerIdx < 0) return { rows: [], headerError: 'Could not find the header row. The first row must contain the column names from the template, including "Title".', unknownColumns: [] };
  const known = new Set(TEMPLATE_COLUMNS.map((c) => keyOf(c.header)));
  const cols = sheet[headerIdx].map((h) => ALIASES[keyOf(h)] ?? keyOf(h));
  const unknownColumns = sheet[headerIdx].filter((h, i) => text(h) && !known.has(cols[i])).map((h) => text(h));

  const seen = new Map<string, number>();
  ctx.existing.forEach((e) => seen.set(`${normTitle(e.title)}|${e.event_date.slice(0, 4)}`, -1));
  const rows: ImportRow[] = [];

  for (let r = headerIdx + 1; r < sheet.length; r++) {
    const cells = sheet[r];
    if (!cells || cells.every((c) => text(c) === '')) continue;
    const get = (k: string) => {
      const i = cols.indexOf(k);
      return i >= 0 ? cells[i] : null;
    };
    const errors: string[] = [];
    const warnings: string[] = [];

    const title = text(get('title'));
    if (/^example\s*[:\-–—]/i.test(title)) continue; // template example rows are never imported
    if (!title) errors.push('Title is missing');
    else if (title.length < 3) errors.push('Title is too short');
    else if (title.length > 200) errors.push(`Title is ${title.length} characters (max 200)`);

    const d = parseDate(get('date'));
    let date = '';
    let precision: DatePrecision = 'exact';
    if ('error' in d) errors.push(d.error);
    else {
      date = d.date;
      precision = d.precision;
      const p = text(get('date_precision'));
      if (p) {
        const mapped = PRECISIONS[keyOf(p)];
        if (mapped) precision = mapped;
        else warnings.push(`Unknown date precision "${p}", used "${precision}"`);
      }
    }
    const year = date ? +date.slice(0, 4) : NaN;

    // Period: by name, or inferred from the year
    let period_id = '';
    const pName = text(get('period'));
    if (pName) {
      const p = ctx.periods.find((pp) => pp.name.toLowerCase() === pName.toLowerCase());
      if (p) period_id = p.id;
      else errors.push(`Unknown period "${pName}". Use one of: ${ctx.periods.map((p) => p.name).join('; ')}`);
    } else if (!Number.isNaN(year)) {
      const p = ctx.periods.find((pp) => year >= pp.start_year && year < (pp.end_year ?? 99999));
      if (p) period_id = p.id;
      else warnings.push('No period covers this year');
    }

    let category_id = '';
    const cName = text(get('category'));
    if (cName) {
      const c = ctx.categories.find((cc) => cc.name.toLowerCase() === cName.toLowerCase());
      if (c) category_id = c.id;
      else errors.push(`Unknown category "${cName}". Use one of: ${ctx.categories.map((c) => c.name).join(', ')}`);
    } else warnings.push('No category');

    const resources: EventInput['resources'] = [];
    for (let i = 1; i <= 20; i++) {
      const t = text(get(`source_${i}_title`));
      const u = text(get(`source_${i}_url`));
      if (!t && !u) continue;
      if (!u) { errors.push(`Source ${i} has a title but no URL`); continue; }
      if (!safeUrl(u)) { errors.push(`Source ${i} URL is not a valid http(s) link`); continue; }
      const typeRaw = text(get(`source_${i}_type`));
      const type = RESOURCE_TYPES[keyOf(typeRaw)] ?? 'other';
      if (typeRaw && !RESOURCE_TYPES[keyOf(typeRaw)]) warnings.push(`Source ${i}: unknown type "${typeRaw}", used Other`);
      const pd = text(get(`source_${i}_date`));
      let publication_date = '';
      if (pd) {
        const parsed = parseDate(get(`source_${i}_date`));
        if ('error' in parsed) warnings.push(`Source ${i}: could not read date "${pd}", left blank`);
        else publication_date = parsed.date;
      }
      resources.push({ title: t || (safeUrl(u) ? new URL(u).hostname : u), url: safeUrl(u)!, resource_type: type, publisher: text(get(`source_${i}_publisher`)), publication_date });
    }
    if (!resources.length) warnings.push('No sources');

    const short = text(get('short_description'));
    if (!short) warnings.push('No short description');
    if (short.length > 600) errors.push(`Short description is ${short.length} characters (max 600)`);

    const imageUrl = text(get('image_url'));
    if (imageUrl && !safeUrl(imageUrl)) errors.push('Image URL is not a valid http(s) link');

    const vRaw = text(get('verification'));
    const verification_status = vRaw ? VERIF[keyOf(vRaw)] : 'needs_review';
    if (vRaw && !verification_status) errors.push(`Unknown verification "${vRaw}" (use verified, needs review or placeholder)`);
    const sRaw = text(get('status'));
    const status = sRaw ? STATUS[keyOf(sRaw)] : ctx.defaultStatus;
    if (sRaw && !status) errors.push(`Unknown status "${sRaw}" (use draft or published)`);

    // duplicates: same title and year, in the database or earlier in this file
    let duplicate = false;
    if (title && date) {
      const k = `${normTitle(title)}|${date.slice(0, 4)}`;
      if (seen.has(k)) {
        duplicate = true;
        const where = seen.get(k)!;
        warnings.push(where < 0 ? 'Looks like an event already in the archive' : `Looks like a duplicate of row ${where}`);
      } else seen.set(k, r + 1);
    }

    let payload: EventInput | null = null;
    if (!errors.length) {
      const candidate = {
        id: '', title, event_date: date, date_precision: precision, date_label: text(get('date_label')),
        short_description: short, full_description: text(get('full_description')), contested_notes: text(get('disputed_points')),
        period_id, category_id, location: text(get('location')),
        tags: list(get('keywords'), true).slice(0, 30), actors: list(get('people_involved')).slice(0, 50), resources,
        image_url: imageUrl, image_caption: text(get('image_caption')), image_attribution: text(get('image_credit')),
        verification_status: verification_status!, is_demo: false, is_featured: truthy(get('featured')), status: status!,
        editorial_notes: text(get('editorial_notes')), source_notes: text(get('source_notes')),
      };
      const parsed = eventSchema.safeParse(candidate);
      if (parsed.success) payload = parsed.data;
      else parsed.error.issues.forEach((i) => errors.push(`${i.path.join(' ')}: ${i.message}`));
    }

    rows.push({ row: r + 1, payload, title, date: 'error' in d ? text(get('date')) : date, errors, warnings, duplicate });
  }
  return { rows, unknownColumns };
}
