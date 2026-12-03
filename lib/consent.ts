'use client';

/** Visitor's cookie choice, kept in their browser. */
export type Consent = 'granted' | 'denied' | null;

const KEY = 'lot_cookie_consent';
export const CONSENT_EVENT = 'lot:consent-change';
export const OPEN_SETTINGS_EVENT = 'lot:open-cookie-settings';

export function getConsent(): Consent {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(value: 'granted' | 'denied') {
  const before = getConsent();
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    /* storage unavailable: choice lasts for this page only */
  }
  const w = window as any;
  if (typeof w.gtag === 'function') {
    w.gtag('consent', 'update', { analytics_storage: value, ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  }
  if (value === 'denied' && before === 'granted') {
    // remove Google Analytics cookies set earlier
    const host = window.location.hostname;
    const domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga|^_gid|^_gat/.test(n)).forEach((name) => {
      domains.forEach((d) => { document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`; });
    });
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
}

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
