import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  images: {
    // Payload no longer sets serverURL, so media URLs are relative and served
    // via `localPatterns` below — no network fetch and no SSRF check. This flag
    // only matters for stale ISR entries still holding absolute localhost URLs
    // from before that change; it can be dropped once caches have rolled over.
    dangerouslyAllowLocalIP: true,
    // Safety net for any absolute media URL that predates the relative-URL
    // change (cached ISR payloads, seeded rows). New renders don't need these.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'enrichers-final.innovidio.com',
        pathname: '/api/media/file/**',
      },
      {
        protocol: 'https',
        hostname: 'enrichers.com.pk',
        pathname: '/api/media/file/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        pathname: '/api/media/file/**',
      },
    ],
    // localPatterns is an allowlist: once it exists, any local path missing
    // from it is a hard 500 from next/image, not a silent fallback.
    localPatterns: [
      {
        // Payload uploads.
        pathname: '/api/media/file/**',
      },
      {
        // Bundled brand artwork (the logo shipped in public/brand).
        pathname: '/brand/**',
      },
    ],
    // Serve AVIF first (≈20–30% smaller than WebP) with WebP as the fallback for
    // browsers that don't accept AVIF, and the original for the rest. Additive:
    // the optimiser reads the stored WebP variants and only changes its OUTPUT
    // format; stored files, variants and Cache-Control headers are untouched.
    formats: ['image/avif', 'image/webp'],
    // Qualities we pass to next/image (its default is 75). Anything not listed
    // here returns a 400 from the optimiser. 90 is used by hero images where
    // a sharper encode is worth the extra bytes on retina/full-HD screens.
    qualities: [75, 90],
    // Capped at 1920 (Next's default runs to 3840). Nothing is art-directed for
    // 4K, and each extra size is another variant the server has to encode/store.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    // Cache the optimised image for a year (default is 4h). The /_next/image URL
    // carries the source path + width + quality, so the key changes when the
    // source changes — a replaced image gets a fresh key.
    minimumCacheTTL: 31536000,
  },
  // Payload serves uploads from /api/media/file/... with no Cache-Control, so the
  // browser re-requests them every visit. A short, self-correcting window makes
  // repeat visits instant while still letting a *replaced* image (filenames are
  // not content-hashed) work its way out of the cache within ~1 hour.
  async redirects() {
    return [
      // Legacy slug stubs superseded by their canonical pages. Permanent so
      // search engines + the router cache both roll over.
      { source: '/mt5-app', destination: '/download-metatrader-5-for-your-device', permanent: true },
      { source: '/mt5-app/', destination: '/download-metatrader-5-for-your-device', permanent: true },
      { source: '/our-story', destination: '/about-us', permanent: true },
      { source: '/our-story/', destination: '/about-us', permanent: true },
      // Vision & Mission is no longer a standalone page — the content lives on
      // /about-us (client feedback: it was duplicated across both). Redirect so
      // old links + the router cache roll over to the single source.
      { source: '/vision-mission', destination: '/about-us', permanent: true },
      { source: '/vision-mission/', destination: '/about-us', permanent: true },
      // Business verticals merged under a single page. Arid Land Development is
      // now part of Agriculture; Tourism & Hospitality now part of Real Estate.
      { source: '/arid-land-development', destination: '/agriculture', permanent: true },
      { source: '/arid-land-development/', destination: '/agriculture', permanent: true },
      { source: '/tourism-hospitality', destination: '/real-estate', permanent: true },
      { source: '/tourism-hospitality/', destination: '/real-estate', permanent: true },
    ]
  },
  async headers() {
    const mediaCache = [
      { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
    ]
    return [
      { headers: mediaCache, source: '/api/media/file/:path*' },
      { headers: mediaCache, source: '/brand/:path*' },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
