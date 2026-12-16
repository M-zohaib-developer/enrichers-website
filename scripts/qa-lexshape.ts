import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
async function main() {
  const payload = await getPayload({ config })
  const vm = (await payload.find({ collection: 'pages', where: { slug: { equals: 'vision-mission' } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const b = vm.layout.find((x: any) => x.blockType === 'richTextBlock')
  console.log(JSON.stringify(b.body, null, 2).slice(0, 1600))
  process.exit(0)
}
main()
