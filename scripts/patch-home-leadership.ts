/**
 * Populate the home "Led by an experienced team" section with the real,
 * already-approved leadership profiles from the About page (names, roles,
 * photos and profile links). Replaces the three placeholder members only.
 *
 * Non-destructive: only the home teamGrid (sectionId=leadership) is touched;
 * every other block is left byte-for-byte as it was. Through the Local API.
 *
 *   npx tsx scripts/patch-home-leadership.ts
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

const run = async () => {
  const payload = await getPayload({ config })

  // Pull the approved leaders straight from the About page so names/roles/
  // photos stay the single source of truth (edit About → copy here again).
  const aboutRes = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'about-us' } },
    limit: 1, depth: 0, overrideAccess: true, draft: true,
  })
  const about: any = aboutRes.docs[0]
  if (!about) throw new Error('about-us page not found')
  const aboutTeam = (about.layout ?? []).find(
    (b: any) => b.blockType === 'teamGrid' && b.sectionId === 'leadership',
  )
  const approved: any[] = (aboutTeam?.leaders ?? []).map((p: any) => ({
    name: p.name, role: p.role, photo: p.photo, profileUrl: p.profileUrl,
  }))
  if (approved.length === 0) throw new Error('no approved leaders found on about-us')

  const homeRes = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    limit: 1, depth: 0, overrideAccess: true, draft: true,
  })
  const home: any = homeRes.docs[0]
  if (!home) throw new Error('home page not found')
  const layout: any[] = JSON.parse(JSON.stringify(home.layout ?? []))

  let patched = false
  for (const b of layout) {
    if (b.blockType === 'teamGrid' && b.sectionId === 'leadership') {
      b.members = approved
      // No longer placeholders — drop the "replace me" note.
      b.body = 'A senior team accountable for how we serve every client.'
      patched = true
    }
  }
  if (!patched) throw new Error('home leadership teamGrid not found')

  await payload.update({
    collection: 'pages',
    id: home.id,
    data: { layout: stripIds(layout), _status: 'published' } as any,
    overrideAccess: true,
    context: { skipRevalidate: true },
  })

  console.log('Home leadership populated from About page:')
  approved.forEach((p, i) => console.log('  ', i, p.name, '—', p.role, '| photo', p.photo))
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
