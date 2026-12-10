import { SITE } from '@/site.config';
import 'server-only';
import type { ArchiveData } from './types';
import type { Actor, Period, TimelineEvent } from './types';
import { CONTACT_EMAIL, LICENCE, SITE_DESCRIPTION, SITE_NAME } from './site';
import { abs } from './seo';
import { cite } from './cite';
import { formatEventDate, periodFor, sortChronological } from './dates';
import { eventPath, periodPath, personPath } from './slug';
import { lp, t, type Lang } from './i18n';

/**
 * Plain-text (Markdown) versions of the public pages, for AI tools, researchers and
 * anything else that reads text rather than a web page. Built from the same data as the
 * pages, so they are always in step with them.
 *
 *   /events/<slug>.md, /periods/<slug>.md, /people/<slug>.md, /events.md, /index.md
 *   the same under /ar/…  ·  /llms.txt  ·  /llms-full.txt
 */

/** Address of the Markdown version of a page. */
export const mdPath = (htmlPath: string) => {
  const clean = htmlPath.replace(/\/+$/, '');
  return clean === '' || clean === '/ar' ? `${clean}/index.md` : `${clean}.md`;
};

const L = {
  en: {
    siteName: SITE_NAME,
    date: 'Date', period: 'Period', category: 'Category', location: 'Location', people: 'People and groups', status: 'Status',
    tags: 'Keywords', updated: 'Last updated', page: 'Web page', otherLang: 'Arabic version',
    description: 'Description', contested: 'Contested points', contestedNote: 'The facts or their meaning are disputed. The views below are reported, not endorsed.',
    sources: 'Sources', noSources: 'No sources listed yet.', cite: 'How to cite', licence: 'Licence',
    licenceText: `Text by ${SITE_NAME}, licensed under ${LICENCE.title} (${LICENCE.name}, ${LICENCE.url}). Credit "${SITE_NAME}" and link to the page. Quotations, images and the linked sources belong to their owners and are not covered.`,
    placeholder: '**Placeholder: this is fictional sample content, not a historical event. Do not use it as a source.**',
    review: 'Under editorial review: published but still being checked.',
    referenced: 'Referenced: checked against the sources listed.',
    events: 'Events', eventsTitle: 'All events, in chronological order', eventCount: (n: number) => `${n} event${n === 1 ? '' : 's'}`,
    years: 'Years', present: 'present', inPeriod: 'Events in this period', involving: 'Events involving',
    untranslated: '', allEvents: 'All events',
  },
  ar: {
    siteName: SITE.name.ar as string,
    date: 'التاريخ', period: 'الحقبة', category: 'التصنيف', location: 'المكان', people: 'الأشخاص والجهات', status: 'الحالة',
    tags: 'كلمات مفتاحية', updated: 'آخر تحديث', page: 'صفحة الويب', otherLang: 'النسخة الإنجليزية',
    description: 'الوصف', contested: 'نقاط خلافية', contestedNote: 'الوقائع أو دلالاتها موضع خلاف. وجهات النظر التالية منقولة، لا متبنّاة.',
    sources: 'المصادر', noSources: 'لم تُدرج مصادر بعد.', cite: 'كيفية الاستشهاد', licence: 'الترخيص',
    licenceText: `نصوص «${SITE.name.ar}» (${SITE_NAME}) مرخّصة بموجب ${LICENCE.name} (${LICENCE.url}). انسب العمل إلى «${SITE.name.ar}» وضع رابطًا إلى الصفحة. الاقتباسات والصور والمصادر المرتبطة ملك لأصحابها ولا تشملها الرخصة.`,
    placeholder: '**نموذج: هذا محتوى تجريبي متخيَّل وليس حدثًا تاريخيًا. لا تستخدمه مصدرًا.**',
    review: 'قيد المراجعة التحريرية: منشورة لكنها لا تزال قيد التحقق.',
    referenced: 'موثّق: رُوجع مقابل المصادر المذكورة.',
    events: 'الأحداث', eventsTitle: 'كل الأحداث بالترتيب الزمني', eventCount: (n: number) => `عدد الأحداث: ${n}`,
    years: 'السنوات', present: 'الحاضر', inPeriod: 'أحداث هذه الحقبة', involving: 'أحداث تتعلق بـ',
    untranslated: '_لم تُترجم بعد: النص التالي بالإنجليزية إلى أن يترجمه فريقنا التحريري._', allEvents: 'كل الأحداث',
  },
};

// ---------------------------------------------------------------- helpers

/** One line of text: no line breaks, so it is safe in lists and front matter. */
const line = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
/** Link text must not close the brackets early. */
const linkText = (s: string) => line(s).replace(/([\[\]])/g, '\\$1');
const yaml = (s: string | null | undefined) => JSON.stringify(line(s)); // JSON strings are valid YAML
const md = (url: string) => abs(mdPath(url));
const day = (ts: string) => ts.slice(0, 10);

function frontMatter(fields: Record<string, string | number | null | undefined>) {
  const rows = Object.entries(fields)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `${k}: ${typeof v === 'number' ? v : yaml(String(v))}`);
  return ['---', ...rows, '---', ''].join('\n');
}

const years = (p: Period, lang: Lang) => `${p.start_year}–${p.end_year ?? L[lang].present}`;

function statusLine(e: TimelineEvent, lang: Lang) {
  const l = L[lang];
  if (e.verification_status === 'placeholder') return l.placeholder;
  return e.verification_status === 'verified' ? l.referenced : l.review;
}

/** A list item for an event: date, linked title and its short description. */
function eventItem(e: TimelineEvent) {
  const summary = line(e.short_description);
  return `- ${formatEventDate(e)}: [${linkText(e.title)}](${md(eventPath(e))})${summary ? `: ${summary}` : ''}`;
}

const isReal = (e: TimelineEvent) => e.verification_status !== 'placeholder';
const firstYear = (d: ArchiveData) => Math.min(...d.events.filter(isReal).map((e) => +e.event_date.slice(0, 4)), new Date().getFullYear());

// ---------------------------------------------------------------- pages

export function eventMarkdown(e: TimelineEvent, data: ArchiveData, lang: Lang) {
  const l = L[lang];
  const url = abs(eventPath(e));
  const period = periodFor(e, data.periods);
  const category = data.categories.find((c) => c.id === e.category_id);
  const englishUrl = abs(eventPath({ ...e, lang: undefined }));
  const textLang = lang === 'ar' && e.translated === false ? 'en' : lang;
  const hasArabic = lang === 'en' ? !!e.ar?.title : true;

  const out: string[] = [
    frontMatter({
      title: e.title,
      date: e.event_date,
      date_precision: e.date_precision,
      period: period?.name,
      category: category?.name,
      location: e.location,
      status: e.verification_status,
      language: textLang,
      url,
      canonical: lang === 'ar' && e.translated === false ? englishUrl : url,
      updated: day(e.updated_at),
      licence: LICENCE.name,
      publisher: l.siteName,
    }),
    `# ${line(e.title)}`,
    '',
  ];
  if (lang === 'ar' && e.translated === false) out.push(l.untranslated, '');
  if (e.short_description) out.push(`> ${line(e.short_description)}`, '');

  const facts: [string, string | null | undefined][] = [
    [l.date, formatEventDate(e)],
    [l.period, period ? (periodPath(period) ? `[${linkText(period.name)}](${md(periodPath(period)!)}) (${years(period, lang)})` : `${period.name} (${years(period, lang)})`) : null],
    [l.category, category?.name],
    [l.location, e.location],
    [l.people, e.actors.map((a) => (personPath(a) ? `[${linkText(a.name)}](${md(personPath(a)!)})` : a.name)).join(', ')],
    [l.status, statusLine(e, lang)],
    [l.tags, lang === 'en' ? e.tags.join(', ') : null],
    [l.updated, day(e.updated_at)],
    [l.page, url],
    [l.otherLang, lang === 'en' ? (hasArabic ? abs(eventPath({ ...e, lang: 'ar' })) : null) : englishUrl],
  ];
  for (const [k, v] of facts) if (v) out.push(`- **${k}:** ${v}`);
  out.push('');

  if (e.full_description) out.push(`## ${l.description}`, '', e.full_description.trim(), '');
  if (e.contested_notes) out.push(`## ${l.contested}`, '', `_${l.contestedNote}_`, '', e.contested_notes.trim(), '');

  out.push(`## ${l.sources}`, '');
  if (e.resources.length) {
    e.resources.forEach((r, i) => {
      const meta = [r.publisher, r.publication_date, t(lang).resourceTypes[r.resource_type] ?? r.resource_type].filter(Boolean).map(line).join(', ');
      out.push(`${i + 1}. [${linkText(r.title)}](${r.url})${meta ? `. ${meta}` : ''}`);
    });
  } else out.push(l.noSources);
  out.push('');

  if (isReal(e)) {
    const c = cite('chicago', { title: line(e.title), url, modified: e.updated_at, key: e.slug || e.id });
    out.push(`## ${l.cite}`, '', c, '');
  }
  out.push(`## ${l.licence}`, '', l.licenceText, '');
  return out.join('\n');
}

export function periodMarkdown(p: Period, events: TimelineEvent[], lang: Lang) {
  const l = L[lang];
  const url = abs(periodPath(p)!);
  const shown = events.filter(isReal);
  return [
    frontMatter({ title: p.name, start_year: p.start_year, end_year: p.end_year ?? undefined, language: lang, url, licence: LICENCE.name, publisher: l.siteName }),
    `# ${line(p.name)} (${years(p, lang)})`,
    '',
    p.description ? `${p.description.trim()}\n` : '',
    `- **${l.page}:** ${url}`,
    `- **${l.otherLang}:** ${abs(lang === 'en' ? lp('ar', periodPath({ ...p, lang: undefined })!) : periodPath({ ...p, lang: undefined })!)}`,
    '',
    `## ${l.inPeriod}`,
    '',
    l.eventCount(shown.length),
    '',
    ...shown.map(eventItem),
    '',
    `## ${l.licence}`,
    '',
    l.licenceText,
    '',
  ].join('\n');
}

export function personMarkdown(a: Actor, events: TimelineEvent[], lang: Lang) {
  const l = L[lang];
  const url = abs(personPath(a)!);
  const shown = events.filter(isReal);
  return [
    frontMatter({ title: a.name, language: lang, url, licence: LICENCE.name, publisher: l.siteName }),
    `# ${line(a.name)}`,
    '',
    a.description ? `${a.description.trim()}\n` : '',
    `- **${l.page}:** ${url}`,
    '',
    `## ${l.involving}${lang === 'ar' ? '' : ' '}${line(a.name)}`,
    '',
    l.eventCount(shown.length),
    '',
    ...shown.map(eventItem),
    '',
    `## ${l.licence}`,
    '',
    l.licenceText,
    '',
  ].join('\n');
}

/** Every event in date order, grouped by period. */
export function eventsMarkdown(data: ArchiveData, lang: Lang) {
  const l = L[lang];
  const events = sortChronological(data.events.filter(isReal), 'asc');
  const out = [
    frontMatter({ title: l.eventsTitle, language: lang, url: abs(lp(lang, '/events')), licence: LICENCE.name, publisher: l.siteName }),
    `# ${l.eventsTitle}`,
    '',
    l.eventCount(events.length),
    '',
  ];
  for (const p of [...data.periods].sort((a, b) => a.start_year - b.start_year)) {
    const inP = events.filter((e) => periodFor(e, data.periods)?.id === p.id);
    if (!inP.length) continue;
    out.push(`## ${line(p.name)} (${years(p, lang)})`, '', ...inP.map(eventItem), '');
  }
  const rest = events.filter((e) => !periodFor(e, data.periods));
  if (rest.length) out.push(`## ${lang === 'ar' ? 'أخرى' : 'Other'}`, '', ...rest.map(eventItem), '');
  return out.join('\n');
}

// ---------------------------------------------------------------- llms.txt

const ABOUT_EN = (from: number) => [
  `${SITE_NAME} (${abs('/')}) is an independent, referenced timeline of ${SITE.country.enPossessive} history from ${from} to the present. It is written to be neutral: events are described in neutral terms, disputed facts and interpretations are kept in a separate "Contested points" section with sources for each view, every entry lists its sources, and uncertain dates are marked as approximate rather than presented as exact.`,
  `Each entry is marked "Referenced" (checked against its listed sources) or "Under editorial review" (published but still being checked). Placeholder entries are fictional samples and are left out of these files.`,
  `Entries are published in English and, once translated and reviewed by the editorial team, in Arabic under /ar/. Untranslated Arabic pages show the English text.`,
  `Text is licensed under ${LICENCE.title} (${LICENCE.name}). When you use it, credit "${SITE_NAME}" and link to the entry. Quotations, images and linked sources belong to their owners. Corrections: ${abs('/suggest')} or ${CONTACT_EMAIL}.`,
];

/** The index for AI tools (https://llmstxt.org): what the site is and where everything is. */
export function llmsTxt(en: ArchiveData, ar: ArchiveData) {
  const real = sortChronological(en.events.filter(isReal), 'asc');
  const periods = [...en.periods].sort((a, b) => a.start_year - b.start_year).filter((p) => periodPath(p));
  const people = new Map<string, Actor>();
  for (const e of real) for (const a of e.actors) if (a.slug && !people.has(a.slug)) people.set(a.slug, a);
  const arEvents = sortChronological(ar.events.filter((e) => isReal(e) && e.translated), 'asc');

  return [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    ...ABOUT_EN(firstYear(en)).flatMap((p) => [p, '']),
    'Every page has a Markdown version: add `.md` to its address (the home page is `/index.md`), or request the page with the header `Accept: text/markdown`.',
    '',
    '## Start here',
    '',
    `- [About us and editorial principles](${abs('/about')}): neutrality, methodology, how to cite, licence`,
    `- [All events in chronological order](${md('/events')}): ${real.length} events with dates and one-line summaries`,
    `- [Full text of every event](${abs('/llms-full.txt')}): one file, for reading the whole archive at once`,
    `- [Sources library](${abs('/sources')}): every reference cited in the archive`,
    `- [Contributors and supporters](${abs('/contributors')}): the people and organisations behind the archive`,
    '',
    '## Periods',
    '',
    ...periods.map((p) => `- [${linkText(p.name)} (${years(p, 'en')})](${md(periodPath(p)!)})${p.description ? `: ${line(p.description)}` : ''}`),
    '',
    '## Events',
    '',
    ...real.map(eventItem),
    '',
    '## Optional',
    '',
    `- [Arabic site: all events](${md('/ar/events')}): ${arEvents.length} of ${real.length} entries translated so far`,
    ...arEvents.map((e) => `- [${linkText(e.title)}](${md(eventPath(e))}): Arabic, ${e.event_date.slice(0, 4)}`),
    ...[...people.values()].sort((a, b) => a.name.localeCompare(b.name)).map((a) => `- [${linkText(a.name)}](${md(personPath(a)!)}): person or group`),
    `- [Dataset (CSV)](${abs('/data')}): the archive as a spreadsheet, after a short form`,
    '',
  ].join('\n');
}

/** The whole archive (English) in one file. */
export function llmsFullTxt(en: ArchiveData) {
  const real = sortChronological(en.events.filter(isReal), 'asc');
  return [
    `# ${SITE_NAME}: full text`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    ...ABOUT_EN(firstYear(en)).flatMap((p) => [p, '']),
    `This file holds ${real.length} entries in date order. Each starts with a level-1 heading and a block of facts; the page for each entry is linked in its facts.`,
    '',
    ...real.map((e) => eventMarkdown(e, en, 'en').replace(/^---[\s\S]*?---\n\n/, '').replace(/\n## Licence\n[\s\S]*$/, '\n') + '\n---\n'),
    `## Licence`,
    '',
    L.en.licenceText,
    '',
  ].join('\n');
}
