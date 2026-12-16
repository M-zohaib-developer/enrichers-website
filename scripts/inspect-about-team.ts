import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })
  const pages = await payload.find({ collection: 'pages', limit: 100, depth: 0, overrideAccess: true, draft: true })
  console.log('SLUGS:', pages.docs.map((p: any) => p.slug).join(', '))

  // find the about-ish page(s)
  for (const p of pages.docs as any[]) {
    const layout: any[] = p.layout ?? []
    const teams = layout.filter((b) => b.blockType === 'teamGrid')
    if (teams.length) {
      console.log(`\n=== PAGE slug=${p.slug} has ${teams.length} teamGrid block(s) ===`)
      for (const t of teams) {
        console.log(' sectionId:', t.sectionId, '| heading:', t.heading, '| variant:', t.displayVariant)
        const dump = (label: string, arr: any[]) => {
          if (!Array.isArray(arr) || !arr.length) return
          console.log(`   ${label}:`)
          arr.forEach((person: any, i: number) => {
            console.log(`     [${i}] name=${JSON.stringify(person.name)} role=${JSON.stringify(person.role)} photo=${JSON.stringify(person.photo)} profileUrl=${JSON.stringify(person.profileUrl)}`)
          })
        }
        dump('leaders', t.leaders)
        dump('members', t.members)
      }
    }
  }
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
