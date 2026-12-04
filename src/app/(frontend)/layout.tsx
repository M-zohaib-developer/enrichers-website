import React from 'react'
import type { Metadata } from 'next'
import { Albert_Sans, Source_Sans_3 } from 'next/font/google'
import './globals.css'
import { Header } from '@/Header/Component'
import { Footer } from '@/Footer/Component'
import { WhatsAppFloat } from '@/components/WhatsAppFloat'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { SITE_TITLE_FALLBACK, SITE_NAME_FALLBACK } from '@/utilities/siteTitle'

// Weights match the reference build exactly: it ships Albert Sans 300/400/600/700
// and Source Sans 3 400/600/700. Dropping 700 here would make `font-bold` render
// as a synthesised faux-bold instead of the real cut.
const albertSans = Albert_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-albert-sans',
  display: 'swap',
})

const sourceSans3 = Source_Sans_3({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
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

  try {
    const settings = (await getCachedGlobal('site-settings', 1)()) as any
    siteTitle = settings?.siteTitle?.trim() || siteTitle
    siteName = settings?.siteName?.trim() || siteName
    description = settings?.siteDescription?.trim() || undefined
    faviconUrl =
      typeof settings?.favicon === 'object' && settings.favicon?.url
        ? settings.favicon.url
        : undefined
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
    icons,
    openGraph: await mergeOpenGraph(),
    twitter: {
      card: 'summary_large_image',
    },
  }
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html lang="en" className={`${albertSans.variable} ${sourceSans3.variable}`}>
      <body>
        <Header />
        <main className="page-blocks">{children}</main>
        <Footer />
        <WhatsAppFloat />
      </body>
    </html>
  )
}
