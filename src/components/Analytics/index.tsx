import Script from 'next/script'

/**
 * The IDs now come from Settings → SEO & Analytics, passed down by the layout
 * which reads the site-settings global. The NEXT_PUBLIC_* env vars stay as the
 * fallback so an existing .env keeps working and the components still render
 * correctly if the global read fails.
 *
 * These IDs are not secret — they are printed into the public page HTML by
 * design, which is how Google and Bing read them.
 */
function resolveId(fromCms: string | null | undefined, fromEnv: string | undefined) {
  return fromCms?.trim() || fromEnv?.trim() || ''
}

type IdProp = { id?: string | null }

/**
 * Google Tag Manager — fires before the page is interactive so the dataLayer
 * is ready when the first events arrive. The <noscript> fallback is injected
 * into the <body> by the layout; this component covers the <head> portion.
 */
export function GoogleTagManagerHead({ id: cmsId }: IdProp = {}) {
  const id = resolveId(cmsId, process.env.NEXT_PUBLIC_GTM_ID)
  if (!id) return null
  return (
    <Script id="gtm-head" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${id}');`}
    </Script>
  )
}

/** GTM <noscript> fallback — place directly after the opening <body> tag. */
export function GoogleTagManagerBody({ id: cmsId }: IdProp = {}) {
  const id = resolveId(cmsId, process.env.NEXT_PUBLIC_GTM_ID)
  if (!id) return null
  return (
    <noscript>
      {/* GTM's published snippet uses an inline style here; `hidden` + the
          zero dimensions are equivalent and keep the no-inline-styles rule. */}
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${id}`}
        height="0"
        width="0"
        className="invisible hidden"
      />
    </noscript>
  )
}

/**
 * Google Analytics 4 — only needed when GTM is NOT managing GA4.
 * If you route GA4 through GTM (the recommended setup), leave this unset and
 * configure GA4 inside GTM instead — setting both double-counts every visit.
 */
export function GoogleAnalytics({ id: cmsId }: IdProp = {}) {
  const id = resolveId(cmsId, process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID)
  if (!id) return null
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${id}', { page_path: window.location.pathname });`}
      </Script>
    </>
  )
}
