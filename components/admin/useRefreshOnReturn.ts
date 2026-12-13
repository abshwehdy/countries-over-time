'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';

/**
 * Keeps an admin list current. Edit and View open in a new tab, so changes made there
 * (publishing, moving to draft, renaming) don't reach this tab by themselves. This reloads
 * the page's data, without a full reload and without losing filters or selections, when
 * the tab is shown again, and whenever `refresh()` is called (e.g. on a filter change).
 * At most once every 2 seconds.
 */
export function useRefreshOnReturn() {
  const router = useRouter();
  const last = useRef(0);
  const refresh = useCallback(() => {
    const now = Date.now();
    if (now - last.current < 2000) return;
    last.current = now;
    router.refresh();
  }, [router]);
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('focus', onShow);
    window.addEventListener('pageshow', onShow);
    return () => {
      document.removeEventListener('visibilitychange', onShow);
      window.removeEventListener('focus', onShow);
      window.removeEventListener('pageshow', onShow);
    };
  }, [refresh]);
  return refresh;
}
