/**
 * Schema.org / JSON-LD builders — GEO-ready structured data.
 *
 * These are hardcoded from real company data and require no admin input.
 * Every object is typed as `Record<string, unknown>` so callers can pass it
 * directly to <JsonLd /> without an extra assertion.
 */

const SITE_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'https://enrichers.com.pk'
const LOGO_URL = `${SITE_URL}/brand/enrichers-logo-enhanced.png`

/** Reusable organization node — referenced by @id on every schema that needs it. */
const ORG_ID = `${SITE_URL}/#organization`
const WEBSITE_ID = `${SITE_URL}/#website`

export const buildOrganizationSchema = (logoUrl?: string): Record<string, unknown> => {
  const resolvedLogo = logoUrl || LOGO_URL
  return {
  '@context': 'https://schema.org',
  '@type': 'FinancialService',
  '@id': ORG_ID,
  name: 'Enrichers Investment Group',
  alternateName: ['EIG', 'Enrichers', 'Enrichers Securities'],
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    '@id': `${SITE_URL}/#logo`,
    url: resolvedLogo,
    contentUrl: resolvedLogo,
    caption: 'Enrichers Investment Group logo',
  },
  image: { '@id': `${SITE_URL}/#logo` },
  description:
    'SECP-licensed investment group and financial broker in Pakistan, offering PSX stock broking, PMEX commodity trading, agriculture, real estate, and hospitality investments since 2011.',
  foundingDate: '2011',
  numberOfEmployees: { '@type': 'QuantitativeValue', minValue: 50 },
  address: {
    '@type': 'PostalAddress',
    streetAddress: '3rd Floor, High Q Tower, Gulberg 5',
    addressLocality: 'Lahore',
    addressRegion: 'Punjab',
    postalCode: '54000',
    addressCountry: 'PK',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 31.5204,
    longitude: 74.3587,
  },
  telephone: '+924211111333',
  email: 'connect@enrichers.com.pk',
  areaServed: {
    '@type': 'Country',
    name: 'Pakistan',
  },
  knowsAbout: [
    'Stock Broking',
    'Commodity Trading',
    'PMEX Futures',
    'PSX Equities',
    'Agricultural Investment',
    'Real Estate Investment',
    'Business Brokerage',
    'Financial Planning',
  ],
  hasCredential: [
    {
      '@type': 'EducationalOccupationalCredential',
      name: 'SECP License',
      credentialCategory: 'Securities broker license',
      recognizedBy: { '@type': 'Organization', name: 'Securities and Exchange Commission of Pakistan' },
    },
    {
      '@type': 'EducationalOccupationalCredential',
      name: 'PSX TREC Holder No. 433',
      credentialCategory: 'Trading Right Entitlement Certificate',
      recognizedBy: { '@type': 'Organization', name: 'Pakistan Stock Exchange' },
    },
    {
      '@type': 'EducationalOccupationalCredential',
      name: 'PMEX Member',
      credentialCategory: 'Commodity futures broker membership',
      recognizedBy: { '@type': 'Organization', name: 'Pakistan Mercantile Exchange' },
    },
  ],
  sameAs: [
    'https://www.facebook.com/EnrichersInvestmentGroup',
    'https://www.linkedin.com/company/enrichersinvestmentgroup',
    'https://www.instagram.com/enrichers_investment_group',
    'https://www.threads.net/@enrichers_investment_group',
    'https://www.youtube.com/@enrichersinvestmentgroup',
    'https://x.com/enrichers_pak',
  ],
  parentOrganization: { '@type': 'Organization', name: 'Enrichers Investment Group' },
  subOrganization: [
    { '@type': 'Organization', name: 'Enrichers Securities Private Limited' },
    { '@type': 'Organization', name: 'Enrichers Developers Private Limited' },
    { '@type': 'Organization', name: 'Enrichers Business Brokerage' },
    { '@type': 'Organization', name: 'Enri-Farms' },
  ],
  }
}

export const buildWebSiteSchema = (): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  url: `${SITE_URL}/`,
  name: 'Enrichers Investment Group',
  description:
    "Pakistan's SECP-licensed investment group — PSX stock broking, PMEX commodity trading, agriculture, and hospitality.",
  publisher: { '@id': ORG_ID },
  inLanguage: 'en-PK',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/latest-insight?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
})

export const buildBreadcrumbSchema = (
  items: Array<{ name: string; url: string }>,
): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: item.url,
  })),
})

export const buildArticleSchema = (args: {
  title: string
  description?: string
  url: string
  imageUrl?: string
  publishedAt?: string
  updatedAt?: string
  authorName?: string
}): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: args.title,
  ...(args.description ? { description: args.description } : {}),
  url: args.url,
  ...(args.imageUrl
    ? { image: { '@type': 'ImageObject', url: args.imageUrl } }
    : {}),
  ...(args.publishedAt ? { datePublished: args.publishedAt } : {}),
  ...(args.updatedAt ? { dateModified: args.updatedAt } : {}),
  author: {
    '@type': args.authorName ? 'Person' : 'Organization',
    name: args.authorName || 'Enrichers Investment Group',
    ...(args.authorName ? {} : { '@id': ORG_ID }),
  },
  publisher: { '@id': ORG_ID },
  isPartOf: { '@id': WEBSITE_ID },
  inLanguage: 'en-PK',
})

export const buildFaqSchema = (
  items: Array<{ question: string; answer: string }>,
): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
})
