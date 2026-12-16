import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({
    collection: 'pages',
    limit: 200, depth: 0, overrideAccess: true, draft: true,
  })
  console.log('TOTAL pages:', res.docs.length)
  res.docs
    .sort((a: any, b: any) => (a.slug || '').localeCompare(b.slug || ''))
    .forEach((p: any) => console.log(' ', (p.slug || '(no slug)').padEnd(28), '| status:', p._status, '| blocks:', (p.layout || []).length, '| title:', p.title))
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
