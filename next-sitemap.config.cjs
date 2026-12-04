const SITE_URL = 'https://enrichers.com.pk'

/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: SITE_URL,
  generateRobotsTxt: true,
  // Exclude the dynamic sitemap route — it is served by Next.js directly.
  // Also exclude catch-all patterns that have no stable content.
  exclude: ['/pages-sitemap.xml', '/*'],
  robotsTxtOptions: {
    policies: [
      { userAgent: '*', disallow: '/admin' },
      { userAgent: '*', disallow: '/block-preview' },
    ],
    additionalSitemaps: [`${SITE_URL}/pages-sitemap.xml`],
  },
}
