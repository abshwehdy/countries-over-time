import { redirect } from 'next/navigation';
import { getLang } from '@/lib/lang-server';
import { lp } from '@/lib/i18n';

/** The story-mode test page became the Scroll view on the homepage. */
export default async function OldTest() {
  redirect(`${lp(await getLang(), '/')}?view=scroll`);
}
