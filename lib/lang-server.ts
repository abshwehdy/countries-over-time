import 'server-only';
import { headers } from 'next/headers';
import { LANG_HEADER, PATH_HEADER, type Lang } from './i18n';

/** The language of the current request ("ar" for /ar/... addresses, set by the middleware). */
export async function getLang(): Promise<Lang> {
  return (await headers()).get(LANG_HEADER) === 'ar' ? 'ar' : 'en';
}

/** The address the visitor requested, including /ar and the query string. */
export async function getRequestPath(): Promise<string> {
  return (await headers()).get(PATH_HEADER) || '/';
}
