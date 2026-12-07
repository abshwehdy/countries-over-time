'use client';

import { useT } from '@/components/LangProvider';

import { useEffect, useState } from 'react';

export const THEME_KEY = 'lot_theme';

/** Runs in <head> before the page paints, so the right theme shows at once (no flash). */
export const themeInitScript = `(function(){try{var s=localStorage.getItem('${THEME_KEY}');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(location.pathname==='/embed'){var q=new URLSearchParams(location.search).get('theme');d=q==='dark'?true:q==='light'?false:window.matchMedia('(prefers-color-scheme: dark)').matches}document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}})()`;

const current = () => (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

/**
 * Light/dark switch. Until the visitor chooses, the site follows their device setting;
 * the choice is then kept in this browser only (localStorage, no cookie).
 */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const L = useT();

  useEffect(() => {
    setTheme(current());
    // Follow the device setting while the visitor hasn't chosen.
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      try { if (localStorage.getItem(THEME_KEY)) return; } catch { /* ignore */ }
      document.documentElement.dataset.theme = e.matches ? 'dark' : 'light';
      setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  function toggle() {
    const next = current() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* private mode */ }
    setTheme(next);
  }

  // The knob's position comes from CSS ([data-theme=dark]), so it is right even before React loads.
  return (
    <button type="button" role="switch" aria-checked={theme === 'dark'} aria-label={L.darkMode} title={L.darkMode} onClick={toggle}
      className={`theme-switch relative inline-flex h-[26px] w-[48px] shrink-0 items-center rounded-full border border-sand-300 bg-tint transition-colors hover:border-ink-mute focus:outline-none focus-visible:ring-2 focus-visible:ring-pine/50 ${className}`}>
      <span className="theme-knob absolute start-[3px] top-[3px] flex h-[18px] w-[18px] items-center justify-center rounded-full bg-paper text-ink shadow-[0_1px_2px_rgba(0,0,0,0.25)] transition-transform">
        {/* sun */}
        <svg className="theme-sun" viewBox="0 0 20 20" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="10" cy="10" r="3.4" />
          <path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" />
        </svg>
        {/* moon */}
        <svg className="theme-moon" viewBox="0 0 20 20" width="12" height="12" aria-hidden="true" fill="currentColor">
          <path d="M15.8 12.6A6.6 6.6 0 0 1 7.4 4.2a6.6 6.6 0 1 0 8.4 8.4Z" />
        </svg>
      </span>
    </button>
  );
}
