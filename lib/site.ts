/** Site-wide constants (safe to import anywhere, including server actions). */
// The values come from site.config.ts, the one file to edit for another country.
import { SITE } from '@/site.config';
export { SITE };
export const SITE_NAME: string = SITE.name.en;
export const SITE_DESCRIPTION: string = SITE.description.en;
export const CONTACT_EMAIL: string = SITE.contactEmail;
export const LICENCE = { name: 'CC BY 4.0', title: 'Creative Commons Attribution 4.0 International', url: 'https://creativecommons.org/licenses/by/4.0/' };
