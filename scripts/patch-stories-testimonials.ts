/**
 * Success Stories — four written testimonials with sample (dummy) names,
 * written around the PDF's "primary focus on Client Education & Collaboration".
 *
 * These names/quotes are ILLUSTRATIVE SAMPLES, not real clients. The section
 * intro says so, and each name carries a "(sample)" tag, so no one mistakes
 * them for verified testimonials. An editor swaps them in Payload before launch.
 *
 * Images are left as set previously (dummy-client-*). Non-destructive, Local API.
 *   npx tsx scripts/patch-stories-testimonials.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const stripIds = (value: any): any => {
  if (Array.isArray(value)) return value.map(stripIds)
  if (value && typeof value === 'object') {
    const out: any = {}
    for (const [k, v] of Object.entries(value)) if (k !== 'id') out[k] = stripIds(v)
    return out
  }
  return value
}

// Dummy/sample names — education & collaboration focused (per PDF).
const TESTIMONIALS = [
  {
    quote: 'Before I invested a single rupee, the team sat with me and explained how the PSX actually works. I opened my account understanding exactly what I was doing.',
    name: 'Ahmed Raza (sample)',
    role: 'First-time PSX investor, Lahore',
  },
  {
    quote: 'What I value most is the education. My advisor walks me through every decision together — it genuinely feels like a partnership, not a sales call.',
    name: 'Fatima Noor (sample)',
    role: 'PMEX commodities trader, Islamabad',
  },
  {
    quote: 'They ran a session that broke down IPOs and portfolio management in plain language. I finally felt confident enough to build a real plan.',
    name: 'Bilal Hassan (sample)',
    role: 'Portfolio client, Karachi',
  },
  {
    quote: 'The onboarding was quick, but the ongoing collaboration is what keeps me here — regular research and a team that takes the time to teach, not just trade.',
    name: 'Ayesha Siddiqui (sample)',
    role: 'Equities investor, Faisalabad',
  },
]

const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
  const home: any = res.docs[0]
  const layout: any[] = JSON.parse(JSON.stringify(home.layout ?? []))

  let done = false
  for (const b of layout) {
    if (b.blockType === 'successStories') {
      b.testimonials = TESTIMONIALS
      b.intro = 'Sample testimonials shown for layout — names and quotes are illustrative placeholders to be replaced with approved client stories before launch.'
      done = true
    }
  }
  if (!done) throw new Error('successStories block not found')

  await payload.update({
    collection: 'pages', id: home.id,
    data: { layout: stripIds(layout), _status: 'published' } as any,
    overrideAccess: true, context: { skipRevalidate: true },
  })
  console.log('Testimonials updated:')
  TESTIMONIALS.forEach((t, i) => console.log('  ', i, t.name, '—', t.role))
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
