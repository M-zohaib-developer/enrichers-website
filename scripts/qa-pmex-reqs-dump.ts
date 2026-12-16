import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })
  for (const slug of ['stock-broking', 'commodity-brokerage']) {
    const page = (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
    const rc = page.layout.find((b: any) => b.blockType === 'requirementsChecklist')
    console.log(`\n==== ${slug} / requirementsChecklist ====`)
    console.log(JSON.stringify(rc, null, 2))
  }
  process.exit(0)
}
run()
