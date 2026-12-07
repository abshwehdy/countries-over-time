/**
 * Readable addresses and spelling variants.
 * `slugify` mirrors public.slugify() in supabase/migrations/0002_slugs.sql, so demo mode
 * and the database produce the same addresses.
 */
import type { Actor, Period, TimelineEvent } from './types';
import { lp } from './i18n';

export function slugify(input: string, maxLen = 80) {
  return (input ?? '')
    .toLowerCase()
    .replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ø/g, 'o')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen)
    .replace(/-+$/g, '');
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Public paths. Fall back to the id when a row has no slug yet (before 0002_slugs.sql is run). */
/* Items prepared for the Arabic site carry lang: 'ar', so their links point to /ar/... */
export const eventPath = (e: Pick<TimelineEvent, 'id' | 'slug' | 'lang'>) => lp(e.lang, `/events/${e.slug || e.id}`);
export const periodPath = (p: Pick<Period, 'id' | 'slug' | 'lang'>) => (p.slug ? lp(p.lang, `/periods/${p.slug}`) : null);
export const personPath = (a: Pick<Actor, 'id' | 'slug' | 'lang'>) => (a.slug ? lp(a.lang, `/people/${a.slug}`) : null);

/* ------------------------------------------------------------------ *
 * Spelling variants of Libyan names and places.
 * Each group: the form used on the site first, then common alternatives.
 * Used to make search match any spelling, and shown on people pages.
 * ------------------------------------------------------------------ */
export const SPELLINGS: string[][] = [
  ['Gaddafi', 'Qaddafi', 'Kadhafi', 'Gadhafi', 'Qadhafi', 'Kaddafi', 'Gadafi', 'Qathafi', 'al-Qadhafi'],
  ['Tripoli', 'Tarabulus', 'Trablus'],
  ['Benghazi', 'Banghazi', 'Bengasi', 'Bingazi'],
  ['Misrata', 'Misurata', 'Misratah'],
  ['Derna', 'Darnah', 'Darna'],
  ['Sirte', 'Surt', 'Sirt'],
  ['Sabha', 'Sebha'],
  ['Tobruk', 'Tubruq'],
  ['Ghadames', 'Ghadamis'],
  ['Zawiya', 'Zawiyah', 'Az-Zawiyah'],
  ['Cyrenaica', 'Barqa', 'Barca'],
  ['Fezzan', 'Fazzan'],
  ['Tripolitania', 'Tarabulus al-Gharb'],
  ['Idris', 'Idriss', 'Idris al-Senussi', 'Idris al-Sanusi'],
  ['Senussi', 'Sanusi', 'Sanussi', 'Senusi'],
  ['Omar al-Mukhtar', 'Omar Mukhtar', 'Umar al-Mukhtar', 'Omar Al Mukhtar'],
  ['Haftar', 'Hafter', 'Hifter', 'Hafatr'],
  ['Dbeibah', 'Dbeiba', 'Dbaiba', 'Dbeibeh'],
  ['Karamanli', 'Qaramanli', 'Caramanli'],
  ['Jamahiriya', 'Jamahiriyah', 'Jamahiria'],
  ['Turgut Reis', 'Dragut'],
];

/** Lower-case, no accents; Arabic: no vowel marks or tatweel, and alef/yaa/taa marbuta forms unified. */
const fold = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
const VARIANT_TO_MAIN = new Map<string, string>();
for (const [main, ...alts] of SPELLINGS) for (const v of [main, ...alts]) VARIANT_TO_MAIN.set(fold(v), fold(main));
// longest first so multi-word variants win over single words
const VARIANTS = [...VARIANT_TO_MAIN.keys()].sort((a, b) => b.length - a.length);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const VARIANT_RE = new RegExp(`(^|[^a-z0-9])(${VARIANTS.map(escapeRe).join('|')})(?=$|[^a-z0-9])`, 'g');

/** Lower-case, accent-free text with every known spelling variant replaced by the site's form. */
export function searchFold(s: string) {
  return fold(s).replace(VARIANT_RE, (_, pre, v) => pre + (VARIANT_TO_MAIN.get(v) ?? v));
}

/** Other spellings for a name, e.g. "Muammar Gaddafi" → ["Muammar Qaddafi", "Muammar Kadhafi", …]. */
export function alternativeSpellings(name: string): string[] {
  const out = new Set<string>();
  for (const [main, ...alts] of SPELLINGS) {
    const re = new RegExp(`\\b${escapeRe(main)}\\b`, 'i');
    if (re.test(name)) alts.forEach((a) => out.add(name.replace(re, a)));
  }
  return [...out].slice(0, 6);
}
