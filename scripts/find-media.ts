import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
const run = async () => {
  const payload = await getPayload({ config })
  const res = await payload.find({ collection: 'media', limit: 300, depth: 0, overrideAccess: true })
  for (const m of res.docs as any[]) {
    if (/psx|market|brokerage|stock|trad|laptop|phone/i.test(m.alt ?? '') ) console.log(m.id, '::', m.alt, '::', m.filename)
  }
  process.exit(0)
}
run().catch((e) => { console.error(e); process.exit(1) })
