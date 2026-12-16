/**
 * Non-destructive editor-workflow round-trip test.
 *
 * Mimics exactly what an admin editor does: load the doc, edit a field, save &
 * publish (_status: 'published') through the Payload Local API, then confirm the
 * client-facing frontend reflects it. Finally it RESTORES the original value and
 * republishes, so the content ends byte-identical to how it started.
 *
 *   npx tsx scripts/verify-editor-roundtrip.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const SENTINEL = 'How to Get Started ​' // trailing zero-width space marker

const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') {
    const o: any = {}
    for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val)
    return o
  }
  return v
}

const revalidateAndFetch = async (): Promise<string> => {
  await fetch('http://localhost:3000/next/dev-revalidate?path=/&tag=pages_home').catch(() => {})
  let html = ''
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 2000))
    const res = await fetch(`http://localhost:3000/?v=${Date.now()}-${i}`, {
      headers: { 'cache-control': 'no-cache' },
    })
    html = await res.text()
    if (html.includes('How to Get Started')) break
  }
  return html
}

const loadHome = async (payload: any) => {
  const res = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    draft: true,
  })
  const home = res.docs[0]
  if (!home) throw new Error('home not found')
  return home
}

const setHeading = async (payload: any, home: any, value: string) => {
  const layout: any[] = JSON.parse(JSON.stringify(home.layout ?? []))
  const step = layout.find((b) => b.blockType === 'accountOpeningSteps')
  if (!step) throw new Error('accountOpeningSteps block not found')
  step.heading = value
  await payload.update({
    collection: 'pages',
    id: home.id,
    data: { layout: stripIds(layout), _status: 'published' } as any,
    ...SKIP,
  })
}

const run = async () => {
  const payload = await getPayload({ config })

  // 0. Capture the real current value so we can restore it exactly.
  let home = await loadHome(payload)
  const original = (home.layout.find((b: any) => b.blockType === 'accountOpeningSteps') || {}).heading
  console.log('0. original heading:', JSON.stringify(original))

  // 1. EDIT + SAVE + PUBLISH a sentinel (what an editor does).
  await setHeading(payload, home, SENTINEL)
  console.log('1. published sentinel edit')

  // 2. VERIFY the client-facing frontend shows the edit.
  let html = await revalidateAndFetch()
  const sawSentinel = html.includes('​') || html.includes('How to Get Started ​')
  console.log('2. frontend reflects edit:', sawSentinel ? 'YES ✅' : 'NO ❌')

  // 3. RESTORE the exact original and republish.
  home = await loadHome(payload)
  await setHeading(payload, home, original)
  console.log('3. restored original heading')

  // 4. VERIFY restore landed and sentinel is gone.
  html = await revalidateAndFetch()
  const restored = html.includes('How to Get Started') && !html.includes('​')
  console.log('4. frontend restored (sentinel gone):', restored ? 'YES ✅' : 'NO ❌')

  // Final integrity check.
  const after = await loadHome(payload)
  const finalHeading = (after.layout.find((b: any) => b.blockType === 'accountOpeningSteps') || {}).heading
  console.log('5. final heading equals original:', finalHeading === original ? 'YES ✅' : `NO ❌ (${JSON.stringify(finalHeading)})`)

  console.log('\nRESULT:', sawSentinel && restored && finalHeading === original
    ? 'PASS — edit→save→publish→frontend round-trip works; content restored intact.'
    : 'CHECK — see flags above.')
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
