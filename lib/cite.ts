import { SITE_NAME } from './site';

/** What a citation needs about an entry. */
export type CiteSource = { title: string; url: string; modified: string; key: string };

export const CITE_FORMATS = [
  { id: 'chicago', label: 'Chicago' },
  { id: 'apa', label: 'APA' },
  { id: 'mla', label: 'MLA' },
  { id: 'harvard', label: 'Harvard' },
  { id: 'bibtex', label: 'BibTeX' },
  { id: 'ris', label: 'RIS' },
] as const;
export type CiteFormat = (typeof CITE_FORMATS)[number]['id'];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MLA_MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const pad = (n: number) => String(n).padStart(2, '0');

function parts(iso: string | Date) {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() };
}
const dmy = (p: ReturnType<typeof parts>) => `${p.d} ${MONTHS[p.m]} ${p.y}`;
const noProtocol = (u: string) => u.replace(/^https?:\/\//, '');
const bibEscape = (s: string) => s.replace(/([&%$#_{}])/g, '\\$1').replace(/~/g, '\\textasciitilde{}').replace(/\^/g, '\\textasciicircum{}');

/** One entry cited in the chosen style. `accessed` defaults to today. */
export function cite(fmt: CiteFormat, s: CiteSource, accessed: Date = new Date()): string {
  const mod = parts(s.modified);
  const acc = parts(accessed);
  switch (fmt) {
    case 'chicago':
      return `“${s.title}.” ${SITE_NAME}. Last modified ${dmy(mod)}. Accessed ${dmy(acc)}. ${s.url}.`;
    case 'apa':
      // APA 7, webpage with no individual author: the title moves to the author position.
      return `${s.title}. (${mod.y}, ${MONTHS[mod.m]} ${mod.d}). ${SITE_NAME}. Retrieved ${MONTHS[acc.m]} ${acc.d}, ${acc.y}, from ${s.url}`;
    case 'mla':
      return `“${s.title}.” ${SITE_NAME}, ${mod.d} ${MLA_MONTHS[mod.m]} ${mod.y}, ${noProtocol(s.url)}. Accessed ${acc.d} ${MLA_MONTHS[acc.m]} ${acc.y}.`;
    case 'harvard':
      return `${SITE_NAME} (${mod.y}) ${s.title}. Available at: ${s.url} (Accessed: ${dmy(acc)}).`;
    case 'bibtex':
      return [
        `@misc{lot:${s.key},`,
        `  title        = {{${bibEscape(s.title)}}},`,
        `  author       = {{${SITE_NAME}}},`,
        `  year         = {${mod.y}},`,
        `  month        = ${['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'][mod.m]},`,
        `  howpublished = {\\url{${s.url}}},`,
        `  url          = {${s.url}},`,
        `  urldate      = {${acc.y}-${pad(acc.m + 1)}-${pad(acc.d)}},`,
        `  note         = {Last modified ${dmy(mod)}}`,
        `}`,
      ].join('\n');
    case 'ris':
      return [
        'TY  - ELEC',
        `TI  - ${s.title}`,
        `AU  - ${SITE_NAME}`,
        `PY  - ${mod.y}`,
        `DA  - ${mod.y}/${pad(mod.m + 1)}/${pad(mod.d)}`,
        `PB  - ${SITE_NAME}`,
        `DB  - ${SITE_NAME}`,
        `UR  - ${s.url}`,
        `Y2  - ${acc.y}/${pad(acc.m + 1)}/${pad(acc.d)}`,
        'LA  - en',
        'ER  - ',
      ].join('\r\n');
  }
}
