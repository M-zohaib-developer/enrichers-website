/**
 * Home page, two edits (non-destructive, Local API):
 *
 *  1. Leadership — show the full six-person row, copied from the approved
 *     /enrichers-team leaders (names, roles, photos, profile links).
 *
 *  2. Success Stories — four written testimonials + four client-meeting photos
 *     themed around client education & collaboration. The photos are clearly
 *     DUMMY placeholders (public/brand/dummy-client-*.jpg, Unsplash) so an
 *     editor can swap each one in Payload later without touching code.
 *
 * Only the two home blocks are rewritten; every other block is preserved.
 *   npx tsx scripts/patch-home-stories-and-six-leaders.ts
 */
import 'dotenv/config'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const BRAND = path.resolve(dirname, '../public/brand')

const stripIds = (value: any): any => {
  if (Array.isArray(value)) return value.map(stripIds)
  if (value && typeof value === 'object') {
    const out: any = {}
    for (const [k, v] of Object.entries(value)) if (k !== 'id') out[k] = stripIds(v)
    return out
  }
  return value
}

// Dummy client-meeting images → alt (stored on the media doc) + caption.
const STORY_IMAGES = [
  { file: 'dummy-client-meeting-advisor.jpg', alt: 'DUMMY — advisor walking a client through the markets', caption: 'One-to-one guidance (placeholder image)' },
  { file: 'dummy-client-education-session.jpg', alt: 'DUMMY — client education session in progress', caption: 'Investor education workshop (placeholder image)' },
  { file: 'dummy-client-collaboration-table.jpg', alt: 'DUMMY — team and client collaborating around a table', caption: 'Collaborating on a plan (placeholder image)' },
  { file: 'dummy-client-consultation.jpg', alt: 'DUMMY — one-to-one client consultation', caption: 'Personal consultation (placeholder image)' },
]

const TESTIMONIALS = [
  { quote: 'The team walked me through opening my first PSX account and answered every question patiently.', name: 'Client name (placeholder)', role: 'PSX investor, Lahore' },
  { quote: 'They took the time to educate me on the commodity markets before I invested a single rupee.', name: 'Client name (placeholder)', role: 'PMEX trader, Islamabad' },
  { quote: 'A dedicated advisor who understands my goals — not just a call centre reading a script.', name: 'Client name (placeholder)', role: 'Portfolio client' },
  { quote: 'Onboarding was quick and the research support has been genuinely useful month after month.', name: 'Client name (placeholder)', role: 'Equities investor' },
]

const run = async () => {
  const payload = await getPayload({ config })

  /* upload the four dummy photos once, keyed by alt (idempotent) */
  const imageRefs: { image: number; alt: string; caption: string }[] = []
  for (const { file, alt, caption } of STORY_IMAGES) {
    const existing = await payload.find({ collection: 'media', where: { alt: { equals: alt } }, limit: 1, overrideAccess: true })
    const doc = existing.docs[0] ?? (await payload.create({ collection: 'media', data: { alt }, filePath: path.join(BRAND, file), overrideAccess: true }))
    imageRefs.push({ image: doc.id as number, alt, caption })
    console.log(`${existing.docs[0] ? 'reused ' : 'uploaded'}  ${file} -> media ${doc.id}`)
  }

  /* pull the six approved leaders from /enrichers-team */
  const teamRes = await payload.find({ collection: 'pages', where: { slug: { equals: 'enrichers-team' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const teamPage: any = teamRes.docs[0]
  const teamBlock = (teamPage?.layout ?? []).find((b: any) => b.blockType === 'teamGrid')
  const sixLeaders: any[] = (teamBlock?.leaders ?? []).slice(0, 6).map((p: any) => ({
    name: p.name, role: p.role, photo: p.photo, profileUrl: p.profileUrl,
  }))
  if (sixLeaders.length < 6) throw new Error(`expected 6 leaders, got ${sixLeaders.length}`)

  /* load home, rewrite the two blocks only */
  const homeRes = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const home: any = homeRes.docs[0]
  const layout: any[] = JSON.parse(JSON.stringify(home.layout ?? []))

  let didLeaders = false, didStories = false
  for (const b of layout) {
    if (b.blockType === 'teamGrid' && b.sectionId === 'leadership') {
      b.members = sixLeaders
      b.body = 'A senior team accountable for how we serve every client.'
      didLeaders = true
    }
    if (b.blockType === 'successStories') {
      b.testimonials = TESTIMONIALS
      b.images = imageRefs
      b.intro = 'Placeholder testimonials and client-meeting photos — swap for approved quotes and real event photography before launch.'
      didStories = true
    }
  }
  if (!didLeaders) throw new Error('home leadership block not found')
  if (!didStories) throw new Error('home successStories block not found')

  await payload.update({
    collection: 'pages', id: home.id,
    data: { layout: stripIds(layout), _status: 'published' } as any,
    overrideAccess: true, context: { skipRevalidate: true },
  })

  console.log('\nLeadership (6):')
  sixLeaders.forEach((p, i) => console.log('  ', i, p.name, '—', p.role, '| photo', p.photo))
  console.log('Success Stories:', TESTIMONIALS.length, 'testimonials,', imageRefs.length, 'images')
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
