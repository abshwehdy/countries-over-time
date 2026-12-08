import { getArchiveData, localizeData } from '@/lib/data';
import { llmsTxt } from '@/lib/markdown';
import { markdownResponse } from '@/lib/md-response';

/** Index for AI tools: https://llmstxt.org */
export const dynamic = 'force-dynamic';

export function GET() {
  return markdownResponse('/llms.txt', async () => {
    const en = await getArchiveData();
    return llmsTxt(en, localizeData(en, 'ar'));
  }, { contentType: 'text/plain' });
}
