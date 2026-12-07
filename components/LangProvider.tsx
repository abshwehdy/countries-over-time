'use client';

import { createContext, useContext } from 'react';
import { t, type Lang } from '@/lib/i18n';

const LangContext = createContext<Lang>('en');

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** The page language in client components. */
export const useLang = () => useContext(LangContext);
/** Interface text for the page language. */
export const useT = () => t(useContext(LangContext));
