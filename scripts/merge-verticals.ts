import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const

// Pages merged into another vertical. They are unpublished (set to draft) so
// they stop rendering; next.config.ts 301-redirects the old URLs to the merged
// page so existing links and search engines land on the right place.
const MERGED = [
  { slug: 'arid-land-development', into: '/agriculture' },
  { slug: 'tourism-hospitality', into: '/real-estate' },
]

const run = async () => {
  const payload = await getPayload({ config })
  for (const { slug, into } of MERGED) {
    const page = (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
    if (!page) { console.log(`${slug}: not found — skipping`); continue }
    if (page._status === 'draft') { console.log(`${slug}: already unpublished`); continue }
    await payload.update({ collection: 'pages', id: page.id, data: { _status: 'draft' } as any, ...SKIP })
    console.log(`${slug}: published -> draft (redirects to ${into})`)
  }
  process.exit(0)
}
run()
