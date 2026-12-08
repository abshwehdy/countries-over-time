import { getArchiveData } from '@/lib/data';
import { llmsFullTxt } from '@/lib/markdown';
import { markdownResponse } from '@/lib/md-response';

/** The whole archive (English) as one text file, for AI tools. */
export const dynamic = 'force-dynamic';

export function GET() {
  return markdownResponse('/llms-full.txt', async () => llmsFullTxt(await getArchiveData()), { contentType: 'text/plain' });
}
