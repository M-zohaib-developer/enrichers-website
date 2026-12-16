/**
 * Proves the images are actually on screen, not merely in the database.
 *
 * For each page it renders the real URL, finds the optimiser URL that Next
 * emitted for the expected file, then fetches that URL and checks the response
 * is really an image. A filename present in the markup is not proof on its own:
 * a broken upload still prints its name into the `src`.
 */
export {} // Without an import or export this file shares global scope with the other check scripts.

const ORIGIN = process.env.ORIGIN ?? 'http://localhost:3004'

/** page slug -> the file the images document assigns to its hero. */
const EXPECT: Record<string, string[]> = {
  // The four slider images, plus the first vertical card. The other three cards
  // live in unselected tab panels, so they are not in the server markup at all —
  // the explorer swaps them in on the client when a tab is pressed. Checking for
  // them here would report a failure for something that is working correctly.
  home: [
    'hero-slider-markets',
    'dubai-skyline',
    'hero-slider-bull-bear',
    'hero-slider-arid-land',
    'vertical-real-estate-sketch',
  ],
  'stock-broking': ['psx-laptop'],
  'commodity-brokerage': ['commodities-basket'],
  'download-metatrader-5-for-your-device': ['mt5-devices'],
  agriculture: ['agriculture-sprout'],
  'arid-land-development': ['agriculture-sprout'],
  'real-estate': ['dubai-skyline'],
  'tourism-hospitality': ['dubai-skyline'],
  'business-brokerage': ['meeting-table-hex'],
  aibi: ['aibi-robot'],
  'latest-insight': ['research-magnifier'],
  'video-gallery': ['video-clapperboard'],
  'financial-glossary': ['glossary-book'],
  blogs: ['articles-podium'],
  'about-us': ['about-verticals-hex'],
  regulation: ['regulation-shield'],
  'enrichers-team': ['team-hex-collage'],
  strategicpartner: ['partners-robot-hand'],
  'open-account': ['open-account-phone'],
  careers: ['careers-arrow'],
}

const run = async () => {
  let bad = 0

  for (const [slug, names] of Object.entries(EXPECT)) {
    const response = await fetch(`${ORIGIN}/${slug}`, { cache: 'no-store' })
    const html = await response.text()
    const notes: string[] = []

    for (const name of names) {
      // Next rewrites the upload through its optimiser, so the markup holds
      // `/_next/image?url=...<name>...`. Pull that back out and fetch it.
      const match = html.match(new RegExp(`/_next/image\\?url=[^"'\\\\\\s]*${name}[^"'\\\\\\s]*`, 'i'))
      if (!match) {
        notes.push(`${name}: NOT IN MARKUP`)
        bad += 1
        continue
      }
      const url = match[0].replace(/&amp;/g, '&')
      const image = await fetch(`${ORIGIN}${url}`, { cache: 'no-store' })
      const type = image.headers.get('content-type') ?? ''
      const bytes = Number(image.headers.get('content-length') ?? '0')
      if (image.status !== 200 || !type.startsWith('image/')) {
        notes.push(`${name}: ${image.status} ${type || 'no type'}`)
        bad += 1
      } else {
        notes.push(`${name}: ok ${type}${bytes ? ` ${bytes}b` : ''}`)
      }
    }

    const failed = notes.some((note) => !note.includes(': ok'))
    console.log(`${failed ? '✗' : '✓'} /${slug}  HTTP ${response.status}`)
    notes.forEach((note) => console.log(`    ${note}`))
  }

  console.log(bad === 0 ? '\nAll images render and serve as real images.' : `\n${bad} problem(s) above.`)
  process.exit(bad === 0 ? 0 : 1)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
