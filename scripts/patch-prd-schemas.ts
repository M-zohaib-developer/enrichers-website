/**
 * Populate the fields added in the schema/component pass:
 *   - serviceHero.headingLineTwo (4 vertical pages)
 *   - richTextBlock.eyebrow / button  (/real-estate Dubai section, /aibi Flagship)
 *   - tabbedContent.tabs[].button     (/aibi — Division 1/2)
 *   - agricultureFeature.chipGroups   (/real-estate Skardu, /agriculture Baab-ul-Ilm)
 *
 * Idempotent.  npx tsx scripts/patch-prd-schemas.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const cfg = await config
const payload = await getPayload({ config: cfg })

async function loadPage(slug: string) {
  const { docs } = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, overrideAccess: true })
  return docs[0] as any
}
async function save(slug: string, page: any, msg: string) {
  await payload.update({ collection: 'pages', id: page.id, data: { layout: page.layout, _status: 'published' } as any, overrideAccess: true, context: { skipRevalidate: true } })
  console.log(`[${slug}] ${msg}`)
}

// 1. serviceHero.headingLineTwo — split each vertical heading at a natural break
const heroSplits: Record<string, { heading: string; lineTwo: string }> = {
  agriculture:          { heading: 'Sustainable agriculture',          lineTwo: 'investment in Pakistan' },
  'real-estate':        { heading: 'Real estate and hospitality',      lineTwo: 'in Pakistan and the UAE' },
  'business-brokerage': { heading: 'Business brokerage',               lineTwo: 'in Pakistan' },
  aibi:                 { heading: 'Management consultancy',           lineTwo: 'for the UAE and Pakistan' },
}
for (const [slug, split] of Object.entries(heroSplits)) {
  const page = await loadPage(slug)
  if (!page) { console.warn(`[${slug}] not found`); continue }
  const hero = (page.layout as any[]).find((b) => b.blockType === 'serviceHero')
  if (!hero) { console.warn(`[${slug}] no serviceHero`); continue }
  if (hero.heading === split.heading && hero.headingLineTwo === split.lineTwo) {
    console.log(`[${slug}] hero heading already split`)
  } else {
    hero.heading = split.heading
    hero.headingLineTwo = split.lineTwo
    await save(slug, page, `hero split → "${split.heading}" / "${split.lineTwo}"`)
  }
}

// 2. /real-estate Dubai richTextBlock: eyebrow + button
{
  const page = await loadPage('real-estate')
  if (page) {
    const block = (page.layout as any[]).find(
      (b) => b.blockType === 'richTextBlock' && /dubai|property brokerage/i.test(b.heading || b.sectionId || ''),
    )
    if (block) {
      const want = {
        eyebrow: 'PROPERTY BROKERAGE · DUBAI',
        button: { label: 'Visit Enrichers Properties', url: 'https://enrichersproperties.com', variant: 'primary', newTab: true },
      }
      if (block.eyebrow === want.eyebrow && block.button?.label === want.button.label) {
        console.log('[real-estate] Dubai richTextBlock already has eyebrow+button')
      } else {
        block.eyebrow = want.eyebrow
        block.button = want.button
        await save('real-estate', page, 'Dubai section: eyebrow + button set')
      }
    }
  }
}

// 3. /aibi Flagship richTextBlock: eyebrow + button
{
  const page = await loadPage('aibi')
  if (page) {
    const block = (page.layout as any[]).find(
      (b) => b.blockType === 'richTextBlock' && /flagship|business process/i.test(b.heading || b.sectionId || ''),
    )
    if (block) {
      const want = {
        eyebrow: 'FLAGSHIP SERVICE',
        button: { label: 'Optimise your operations', url: 'https://aibi.ae', variant: 'primary', newTab: true },
      }
      if (block.eyebrow === want.eyebrow && block.button?.label === want.button.label) {
        console.log('[aibi] Flagship richTextBlock already has eyebrow+button')
      } else {
        block.eyebrow = want.eyebrow
        block.button = want.button
        await save('aibi', page, 'Flagship section: eyebrow + button set')
      }
    }
  }
}

// 4. /aibi tabbedContent per-tab buttons
{
  const page = await loadPage('aibi')
  if (page) {
    const tc = (page.layout as any[]).find((b) => b.blockType === 'tabbedContent')
    if (tc && Array.isArray(tc.tabs)) {
      const wantTabs = [
        { label: 'Explore AiBi Consulting', url: 'https://aibi.ae/consulting', newTab: true },
        { label: 'Explore AiBi Intelligence', url: 'https://aibi.ae/intelligence', newTab: true },
      ]
      let changed = false
      for (let i = 0; i < Math.min(tc.tabs.length, wantTabs.length); i++) {
        const existing = tc.tabs[i].button
        if (existing?.label === wantTabs[i].label && existing?.url === wantTabs[i].url) continue
        tc.tabs[i].button = wantTabs[i]
        changed = true
      }
      if (changed) await save('aibi', page, 'tabbedContent: Division 1/2 per-tab buttons set')
      else console.log('[aibi] tabbedContent per-tab buttons already set')
    }
  }
}

// 5. /real-estate Skardu agricultureFeature chipGroups
{
  const page = await loadPage('real-estate')
  if (page) {
    const sk = (page.layout as any[]).find(
      (b) => b.blockType === 'agricultureFeature' && /skardu/i.test(b.heading || ''),
    )
    if (sk) {
      const want = [
        { heading: 'Status', chips: [{ label: 'Design stage' }] },
        { heading: 'Features', chips: [
          { label: 'Luxury rooms' },
          { label: 'Balti-style signature huts' },
          { label: 'Riverside experience' },
          { label: 'Architecture inspired by local heritage' },
        ]},
        { heading: 'Nearby', chips: [
          { label: 'Shigar Valley' },
          { label: 'Gateway to K2 Base Camp' },
          { label: 'Sarfaranga Cold Desert' },
          { label: 'Deosai Plains' },
          { label: 'Sadpara Lake' },
        ]},
      ]
      const have = JSON.stringify(sk.chipGroups || [])
      if (have === JSON.stringify(want)) {
        console.log('[real-estate] Skardu chipGroups already set')
      } else {
        sk.chipGroups = want
        await save('real-estate', page, 'Skardu chipGroups set (Status / Features / Nearby)')
      }
    }
  }
}

// 6. /agriculture Baab-ul-Ilm agricultureFeature chipGroups
{
  const page = await loadPage('agriculture')
  if (page) {
    const b = (page.layout as any[]).find(
      (x) => x.blockType === 'agricultureFeature' && /baab-ul-ilm/i.test(x.heading || ''),
    )
    if (b) {
      const want = [
        { heading: 'Focus areas', chips: [
          { label: 'Farm management' },
          { label: 'Smart farming' },
          { label: 'Farm-to-market' },
          { label: 'Food security' },
          { label: 'Field data' },
          { label: 'Training' },
        ]},
      ]
      const have = JSON.stringify(b.chipGroups || [])
      if (have === JSON.stringify(want)) {
        console.log('[agriculture] Baab-ul-Ilm chipGroups already set')
      } else {
        b.chipGroups = want
        await save('agriculture', page, 'Baab-ul-Ilm chipGroups set (Focus areas)')
      }
    }
  }
}

console.log('\nAll PRD schema-field patches applied.')
process.exit(0)
