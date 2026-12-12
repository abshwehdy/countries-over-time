import { getArchiveData, getPublicEvent, getPublicPeriod, getPublicPerson, localizeData } from '@/lib/data';
import { eventMarkdown, eventsMarkdown, llmsTxt, periodMarkdown, personMarkdown } from '@/lib/markdown';
import { markdownResponse } from '@/lib/md-response';
import { permanentRedirect } from 'next/navigation';
import { eventPath, periodPath, personPath } from '@/lib/slug';
import { t, type Lang } from '@/lib/i18n';

// Reached through middleware: /events/<slug>.md (or Accept: text/markdown) → /md/events/<slug>.
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  let parts = (await params).path.map((p) => decodeURIComponent(p));
  let lang: Lang = 'en';
  if (parts[0] === 'ar') { lang = 'ar'; parts = parts.slice(1); }
  const key = `/${lang}/${parts.join('/')}`;
  const [section, slug, ...extra] = parts;
  if (extra.length) return markdownResponse(key, async () => null);

  // Home and the list of events.
  if (!section || section === 'index') {
    return markdownResponse(key, async () => {
      const en = await getArchiveData();
      if (lang === 'en') return llmsTxt(en, localizeData(en, 'ar'));
      const T = t('ar');
      return `# ${T.siteName}\n\n> ${T.siteDescription}\n\n${eventsMarkdown(localizeData(en, 'ar'), 'ar').replace(/^---[\s\S]*?---\n\n/, '')}`;
    }, { canonical: lang === 'ar' ? '/ar' : '/' });
  }
  if (section === 'events' && !slug) {
    return markdownResponse(key, async () => eventsMarkdown(localizeData(await getArchiveData(), lang), lang), { canonical: lang === 'ar' ? '/ar/events' : '/events' });
  }

  if (section === 'events' && slug) {
    const found = await getPublicEvent(slug, lang);
    if (!found) return markdownResponse(key, async () => null);
    if (found.redirectTo) permanentRedirect(`${found.redirectTo}.md`);
    const { event, data } = found;
    const canonical = lang === 'ar' && (event.translated === false || !!event.en_fields?.length) ? eventPath({ ...event, lang: undefined }) : eventPath(event);
    return markdownResponse(`/${lang}/events/${event.slug || event.id}`, async () => eventMarkdown(event, data, lang), { canonical });
  }
  if (section === 'periods' && slug) {
    const found = await getPublicPeriod(slug, lang);
    if (!found) return markdownResponse(key, async () => null);
    if (found.redirectTo) permanentRedirect(`${found.redirectTo}.md`);
    return markdownResponse(key, async () => periodMarkdown(found.period, found.events, lang), { canonical: periodPath(found.period)! });
  }
  if (section === 'actors' && slug) {
    const found = await getPublicPerson(slug, lang);
    if (!found) return markdownResponse(key, async () => null);
    if (found.redirectTo) permanentRedirect(`${found.redirectTo}.md`);
    return markdownResponse(key, async () => personMarkdown(found.person, found.events, lang), { canonical: personPath(found.person)! });
  }
  return markdownResponse(key, async () => null);
}
