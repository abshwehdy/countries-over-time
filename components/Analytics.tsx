'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';

/**
 * Google Tag Manager (GTM-…) or a plain Google tag (G-…, AW-…, GT-…).
 * Set NEXT_PUBLIC_GA_ID in .env.local and in Cloudflare's build variables.
 * Not loaded on admin pages.
 */
const TAG_ID = process.env.NEXT_PUBLIC_GA_ID?.trim().toUpperCase();
const IS_GTM = !!TAG_ID && /^GTM-[A-Z0-9]+$/.test(TAG_ID);
const IS_GTAG = !!TAG_ID && /^(G|AW|GT|DC)-[A-Z0-9]+$/.test(TAG_ID);

export default function Analytics() {
  const pathname = usePathname();
  if (!TAG_ID || (!IS_GTM && !IS_GTAG) || pathname?.startsWith('/admin')) return null;

  if (IS_GTM) {
    return (
      <>
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${TAG_ID}');`}
        </Script>
        <noscript>
          <iframe src={`https://www.googletagmanager.com/ns.html?id=${TAG_ID}`} height="0" width="0" style={{ display: 'none', visibility: 'hidden' }} />
        </noscript>
      </>
    );
  }

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${TAG_ID}`} strategy="afterInteractive" />
      <Script id="google-tag" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${TAG_ID}');`}
      </Script>
    </>
  );
}
