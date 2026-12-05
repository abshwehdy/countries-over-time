'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import CookieBanner from '@/components/public/CookieBanner';
import { CONSENT_EVENT, getConsent, type Consent } from '@/lib/consent';

/**
 * Google Tag Manager (GTM-…) or a plain Google tag (G-…, AW-…, GT-…), set with NEXT_PUBLIC_GA_ID.
 * Loaded only after the visitor accepts cookies, never on admin pages.
 */
const TAG_ID = process.env.NEXT_PUBLIC_GA_ID?.trim().toUpperCase();
const IS_GTM = !!TAG_ID && /^GTM-[A-Z0-9]+$/.test(TAG_ID);
const IS_GTAG = !!TAG_ID && /^(G|AW|GT|DC)-[A-Z0-9]+$/.test(TAG_ID);
const ENABLED = IS_GTM || IS_GTAG;

// Google consent mode: analytics granted (the visitor accepted), advertising always denied.
const CONSENT_DEFAULT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});`;

export default function Analytics() {
  const pathname = usePathname();
  const [consent, setConsentState] = useState<Consent>(null);

  useEffect(() => {
    setConsentState(getConsent());
    const onChange = (e: Event) => setConsentState((e as CustomEvent).detail as Consent);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  const load = ENABLED && consent === 'granted' && !pathname?.startsWith('/admin') && pathname !== '/embed';

  return (
    <>
      <CookieBanner enabled={ENABLED} />
      {load && IS_GTM && (
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`${CONSENT_DEFAULT}(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${TAG_ID}');`}
        </Script>
      )}
      {load && IS_GTAG && (
        <>
          <Script id="google-tag-consent" strategy="afterInteractive">{CONSENT_DEFAULT}</Script>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${TAG_ID}`} strategy="afterInteractive" />
          <Script id="google-tag" strategy="afterInteractive">{`gtag('js',new Date());gtag('config','${TAG_ID}');`}</Script>
        </>
      )}
    </>
  );
}
