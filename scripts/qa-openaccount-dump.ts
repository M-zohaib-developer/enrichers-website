import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })
  const page = (await payload.find({ collection: 'pages', where: { slug: { equals: 'open-account' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  for (const b of page.layout) {
    if (['serviceHero', 'investmentPathCards', 'processSteps', 'requirementsChecklist'].includes(b.blockType)) {
      console.log(`\n==== ${b.blockType}${b.sectionId ? '#' + b.sectionId : ''} ====`)
      console.log(JSON.stringify(b, null, 2))
    } else {
      console.log(`\n(skipped ${b.blockType})`)
    }
  }
  process.exit(0)
}
run()
