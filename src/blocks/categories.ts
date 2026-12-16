/**
 * Block sections — the one place that says which group a block belongs to.
 *
 * With 46 blocks a single flat, alphabetical grid is unreadable: a hero sits
 * next to a FAQ accordion next to a form. Both places that show blocks (the
 * dashboard overview and the "Add Layout" picker) render these groups in this
 * order, so an editor looking for a hero only scans the hero row.
 *
 * Adding a block? Put its slug in one group below. A slug that is missing from
 * every group still shows up, under `OTHER_SECTION`, so nothing disappears.
 */

export type BlockCategory = {
  /** Short line under the heading — what this group of sections is for. */
  description: string
  id: string
  label: string
  slugs: string[]
}

export const BLOCK_CATEGORIES: BlockCategory[] = [
  {
    description: 'The top band of a page.',
    id: 'hero',
    label: 'Hero sections',
    slugs: ['serviceHero', 'marketHero', 'knowledgeHero'],
  },
  {
    description: 'Jump links and tabs inside a page.',
    id: 'navigation',
    label: 'Page navigation',
    slugs: ['sectionNavigation', 'tabbedContent'],
  },
  {
    description: 'Headings, paragraphs and quotes.',
    id: 'text',
    label: 'Intro and text',
    slugs: ['richIntro', 'richTextBlock', 'businessIntro', 'founderStatement'],
  },
  {
    description: 'A picture on one side, words on the other.',
    id: 'image-text',
    label: 'Image and text',
    slugs: ['imageTextFeature', 'agricultureFeature', 'splitContentList', 'skarduHotelFeature'],
  },
  {
    description: 'Video, galleries and location showcases.',
    id: 'media',
    label: 'Video and media',
    slugs: [
      'videoTextFeature',
      'videoGallery',
      'immersiveMediaGallery',
      'destinationLocationShowcase',
    ],
  },
  {
    description: 'Numbers, licences and credentials.',
    id: 'stats',
    label: 'Stats and trust',
    slugs: ['statsBand', 'licensingCredentials'],
  },
  {
    description: 'Repeating cards in rows.',
    id: 'cards',
    label: 'Cards and grids',
    slugs: [
      'benefitsGrid',
      'focusAreasGrid',
      'hospitalityExperienceGrid',
      'productRange',
      'investmentPathCards',
    ],
  },
  {
    description: 'What the group offers and who it serves.',
    id: 'services',
    label: 'Services and business',
    slugs: ['clientServices', 'serviceOfferings', 'businessGroupCards', 'groupBusinessExplorer'],
  },
  {
    description: 'Numbered steps and tick lists.',
    id: 'steps',
    label: 'Steps and checklists',
    slugs: ['processSteps', 'accountOpeningSteps', 'requirementsChecklist'],
  },
  {
    description: 'Accordions that open and close.',
    id: 'faq',
    label: 'Questions and answers',
    slugs: ['faqAccordion', 'accountFaq', 'guideAccordion'],
  },
  {
    description: 'Blog, research and glossary listings.',
    id: 'articles',
    label: 'Articles and research',
    slugs: [
      'articleList',
      'articleDetail',
      'marketResearchCards',
      'researchLibrary',
      'glossaryLetterGrid',
    ],
  },
  {
    description: 'Staff grids, profiles and client testimonials.',
    id: 'people',
    label: 'People and team',
    slugs: ['teamGrid', 'teamMemberProfile', 'successStories'],
  },
  {
    description: 'Sections with a form the visitor fills in.',
    id: 'forms',
    label: 'Forms and enquiries',
    slugs: ['consultationQualifier', 'consultationShowcase'],
  },
  {
    description: 'Phone, email, offices and app downloads.',
    id: 'contact',
    label: 'Contact and downloads',
    slugs: ['contactDetails', 'platformDownloads'],
  },
  {
    description: 'The closing band that asks for the next step.',
    id: 'cta',
    label: 'Call to action',
    slugs: ['readyWhenYouAre'],
  },
]

/** Bucket for any block that is not listed above. */
export const OTHER_SECTION = {
  description: 'Not yet placed in a section.',
  id: 'other',
  label: 'Other sections',
}

const categoryBySlug: Record<string, string> = {}
for (const category of BLOCK_CATEGORIES) {
  for (const slug of category.slugs) categoryBySlug[slug] = category.id
}

export const getBlockCategoryId = (slug: string): string => categoryBySlug[slug] ?? OTHER_SECTION.id

export type BlockGroup<T> = {
  description: string
  id: string
  items: T[]
  label: string
}

/**
 * Splits a flat list of blocks into the groups above, in the order above.
 * Empty groups are dropped — the picker filters by search, so a group with no
 * match should not leave a dangling heading behind.
 */
export const groupBlocksBySection = <T extends { slug: string }>(items: T[]): BlockGroup<T>[] => {
  const buckets = new Map<string, T[]>()
  for (const item of items) {
    const id = getBlockCategoryId(item.slug)
    const bucket = buckets.get(id)
    if (bucket) bucket.push(item)
    else buckets.set(id, [item])
  }

  const groups: BlockGroup<T>[] = []
  for (const category of [...BLOCK_CATEGORIES, OTHER_SECTION]) {
    const bucketItems = buckets.get(category.id)
    if (!bucketItems?.length) continue
    groups.push({
      description: category.description,
      id: category.id,
      items: bucketItems,
      label: category.label,
    })
  }
  return groups
}
