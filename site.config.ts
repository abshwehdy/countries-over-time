/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SITE SETTINGS: the one file to edit when you run this code for another country.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  Everything country-specific that the code needs lives here: the site's name, address,
 *  contact email, the country's name in each language, its time zone, hashtags and the
 *  spelling variants search should understand.
 *
 *  Also change, outside this file:
 *   - the About page text: app/about/page.tsx (English) and components/public/AboutAr.tsx (Arabic);
 *   - the logo: components/LogoMark.tsx, public/icon*.png, public/og.png;
 *   - colours, if you want: tailwind.config.ts.
 *  Your content (events, periods, people) lives in your own database, not in the code.
 *
 *  The names "Libya Over Time" / "ليبيا عبر الزمن" and the logo belong to the original
 *  archive: please give your copy its own name and logo (see NOTICE.md).
 */

export const SITE = {
  /** The site's name, in each language. */
  name: { en: 'Libya Over Time', ar: 'ليبيا عبر الزمن' },

  /** Public address, without https:// (used in images, emails and text). The full URL comes from NEXT_PUBLIC_SITE_URL. */
  domain: 'libyaovertime.org',

  /** Where visitors and the email form write to. */
  contactEmail: 'contact@libyaovertime.org',
  /** Sender of the suggestion emails (the domain must be verified in Resend). Can be overridden with EMAIL_FROM. */
  emailFrom: 'Libya Over Time <noreply@libyaovertime.org>',

  /** Short name used in file names (downloads, images). Lower case and hyphens. */
  fileSlug: 'libya-over-time',

  /** The country, as it appears in sentences. */
  country: {
    en: 'Libya',
    /** "Libya's" */
    enPossessive: "Libya's",
    /** "Libyan" (as in "Libyan history") */
    enAdjective: 'Libyan',
    ar: 'ليبيا',
  },

  /** One-line description, in each language (homepage, search results, sharing). */
  description: {
    en: 'Explore the modern history of Libya through an interactive timeline documenting the events, people, and turning points that have shaped the country.',
    ar: 'استكشف تاريخ ليبيا الحديث عبر خط زمني تفاعلي يوثّق الأحداث والشخصيات والمنعطفات التي شكّلت البلاد.',
  },

  /** Short description for the footer, in each language. */
  footerBlurb: {
    en: 'An independent, referenced archive of Libya’s modern history: events, people and turning points, with sources for every entry.',
    ar: 'أرشيف مستقل وموثّق لتاريخ ليبيا الحديث: أحداث وشخصيات ومنعطفات، مع مصادر لكل مادة.',
  },

  /** The country's time zone: decides which day "On this day" shows. https://en.wikipedia.org/wiki/List_of_tz_database_time_zones */
  timeZone: 'Africa/Tripoli',

  /** Locale codes for social-media previews (Open Graph). */
  locale: { en: 'en_GB', ar: 'ar_LY' },

  /** Hashtags added to shared "On this day" posts. */
  hashtags: {
    en: ['#Libya', '#LibyanHistory', '#OnThisDay', '#LibyaOverTime'],
    ar: ['#ليبيا', '#تاريخ_ليبيا', '#في_مثل_هذا_اليوم', '#ليبيا_عبر_الزمن'],
  },

  /** Public repository of the code. The AGPL asks you to offer your version's source to your visitors: this is linked in the footer. */
  sourceCodeUrl: 'https://github.com/abshwehdy/countries-over-time',

  /**
   * Spelling variants of names and places, so search finds any spelling.
   * Each group: the form used on the site first, then common alternatives.
   */
  searchVariants: [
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
  ] as string[][],
} as const;

export type SiteConfig = typeof SITE;
