import React from 'react'
import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { Header } from '@/Header/Component'
import { Footer } from '@/Footer/Component'
import { WhatsAppFloat } from '@/components/WhatsAppFloat'
import { SitePopups } from '@/components/SitePopups'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { SITE_TITLE_FALLBACK, SITE_NAME_FALLBACK } from '@/utilities/siteTitle'
import { JsonLd } from '@/components/JsonLd'
import { buildOrganizationSchema, buildWebSiteSchema } from '@/utilities/schemaOrg'
import { SITE_ORIGIN } from '@/utilities/siteURL'
import { THEME_COLOR } from '@/utilities/brandMeta'
import {
  GoogleTagManagerHead,
  GoogleTagManagerBody,
  GoogleAnalytics,
} from '@/components/Analytics'

// Self-hosted fonts — avoids next/font/google network calls during production build
// on servers without Google Fonts access. Files downloaded to public/fonts/.
const albertSans = localFont({
  src: '../../../public/fonts/albert-sans-latin.woff2',
  variable: '--font-albert-sans',
  display: 'swap',
})

const sourceSans3 = localFont({
  src: '../../../public/fonts/source-sans-3-latin.woff2',
  variable: '--font-source-sans-3',
  display: 'swap',
})

/**
 * Root metadata — now DB-driven via the site-settings global (Settings →
 * Site Identity). Falls back to the previous hardcoded constants so the site
 * is never blank on a fresh database.
 *
 * Title strategy: the layout exports a plain `title` string (no template),
 * because generateMeta on each page already builds a fully-suffixed title
 * ("About - Enrichers Investment Group (EIG)"). A `title.template` here would
 * append the suffix a second time. Each page's generateMetadata overrides this
 * root value completely, so the layout title only shows on pages that have no
 * generateMetadata of their own (admin routes, block-preview, etc.).
 */
export async function generateMetadata(): Promise<Metadata> {
  let siteTitle = SITE_TITLE_FALLBACK
  let siteName = SITE_NAME_FALLBACK
  let description: string | undefined
  let faviconUrl: string | undefined

  // Settings → SEO & Analytics wins over .env, so the tokens can be changed
  // from the admin panel without a redeploy.
  let googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || ''
  let bingVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim() || ''

  try {
    const settings = (await getCachedGlobal('site-settings', 1)()) as any
    siteTitle = settings?.siteTitle?.trim() || siteTitle
    siteName = settings?.siteName?.trim() || siteName
    description = settings?.siteDescription?.trim() || undefined
    faviconUrl =
      typeof settings?.favicon === 'object' && settings.favicon?.url
        ? settings.favicon.url
        : undefined
    googleVerification = settings?.googleSiteVerification?.trim() || googleVerification
    bingVerification = settings?.bingSiteVerification?.trim() || bingVerification
  } catch {
    // keep the fallbacks — the layout must never 500
  }

  const icons: Metadata['icons'] = faviconUrl
    ? { icon: faviconUrl, apple: faviconUrl }
    : { icon: [{ url: '/favicon.ico', sizes: 'any' }] }

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'),
    title: siteTitle,
    ...(description ? { description } : {}),
    robots: { index: true, follow: true },
    applicationName: siteName,
    authors: [{ name: 'Enrichers Investment Group', url: SITE_ORIGIN }],
    icons,
    // Search-engine ownership proof — Settings → SEO & Analytics, falling back
    // to NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION / NEXT_PUBLIC_BING_SITE_VERIFICATION.
    ...(googleVerification || bingVerification
      ? {
          verification: {
            ...(googleVerification ? { google: googleVerification } : {}),
            ...(bingVerification ? { other: { 'msvalidate.01': [bingVerification] } } : {}),
          },
        }
      : {}),
    openGraph: await mergeOpenGraph({
      locale: 'en_PK',
    }),
    twitter: {
      card: 'summary_large_image',
      site: '@Enrichers_Pak',
      creator: '@Enrichers_Pak',
    },
    // Arbitrary meta tags not covered by the Next.js Metadata API
    other: {
      // Local SEO — Lahore, Pakistan
      'geo.region': 'PK-PB',
      'geo.placename': 'Lahore, Punjab, Pakistan',
      'ICBM': '31.5204, 74.3587',
      // Brand colour shown in browser chrome on Android/PWA
      'theme-color': THEME_COLOR,
      // AI / LLM crawler hint
      'llms-txt': `${SITE_ORIGIN}/llms.txt`,
    },
  }
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  let orgLogoUrl: string | undefined
  let gtmId: string | undefined
  let gaId: string | undefined
  try {
    const settings = (await getCachedGlobal('site-settings', 1)()) as any
    orgLogoUrl =
      typeof settings?.organizationLogo === 'object' && settings.organizationLogo?.url
        ? settings.organizationLogo.url
        : undefined
    gtmId = settings?.gtmId || undefined
    gaId = settings?.gaMeasurementId || undefined
  } catch {
    // keep the hardcoded fallback; the Analytics components fall back to .env
  }

  return (
    <html lang="en-PK" className={`${albertSans.variable} ${sourceSans3.variable}`}>
      <head>
        {/* Sitewide structured data — GEO signals for Google AI Mode, Perplexity, ChatGPT */}
        <JsonLd data={buildOrganizationSchema(orgLogoUrl)} />
        <JsonLd data={buildWebSiteSchema()} />
        {/* Google Tag Manager — Settings → SEO & Analytics, or NEXT_PUBLIC_GTM_ID */}
        <GoogleTagManagerHead id={gtmId} />
        {/* GA4 direct — only if NOT routing through GTM */}
        <GoogleAnalytics id={gaId} />
      </head>
      <body>
        {/* GTM <noscript> fallback must be the first element inside <body> */}
        <GoogleTagManagerBody id={gtmId} />
        <Header />
        <main className="page-blocks">{children}</main>
        <Footer />
        <WhatsAppFloat />
        <SitePopups />
      </body>
    </html>
  )
}
