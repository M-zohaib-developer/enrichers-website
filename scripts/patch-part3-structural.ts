import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const SKIP = { overrideAccess: true, context: { skipRevalidate: true } } as const
const stripIds = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripIds)
  if (v && typeof v === 'object') { const o: any = {}; for (const [k, val] of Object.entries(v)) if (k !== 'id') o[k] = stripIds(val); return o }
  return v
}

// --- Lexical helpers (match the shape used by vision-mission richTextBlocks) ---
const textNode = (text: string) => ({ mode: 'normal', text, type: 'text', style: '', detail: 0, format: 0, version: 1 })
const para = (text: string) => ({ type: 'paragraph', format: '', indent: 0, version: 1, children: [textNode(text)], direction: 'ltr', textStyle: '', textFormat: 0 })
const heading = (text: string, tag: 'h2' | 'h3' | 'h4') => ({ type: 'heading', tag, format: '', indent: 0, version: 1, children: [textNode(text)], direction: 'ltr' })
const richRoot = (children: any[]) => ({ root: { type: 'root', format: '', indent: 0, version: 1, children, direction: 'ltr' } })

const BUSINESS_ECOLOGY =
  'Enrichers was seen as a single cell to start with, which has become a Beehive in the form of ' +
  'Enrichers Investment Group. The logo for Enrichers was created fourteen years ago; nobody knew ' +
  'then what magnitude it reserved, which evolved only later. The hexagonal shape of its logo, the ' +
  'strongest structure architecturally resembles the honeycomb, the snowflake, and the dragonfly. ' +
  'This shape is contrived by Nature herself, stands for superior performance. This logo enigma seems ' +
  'a part of a Divine Plan and insignia with which we are bestowed as a team enriched with high-tech ' +
  'business skills. Enrichers’ culture corresponds with its honeycomb logo, facilitating worthy ' +
  'clients with nectar gathered from varied flowering business sectors committed to being Nafay, ' +
  'proving true to its name: Enrichers.'

const OUR_VISION =
  'To be a distinctive investment group with a goal of making each day better than yesterday, ' +
  'contributing towards Pakistan’s social and economic development, providing diversified yet ' +
  'water-tight investment solutions. Enrichers Investment Group aims to prosper with its human-capital ' +
  'not just through coaching skills but also through building character; envisioned the Day of Judgment.'

const OUR_MISSION =
  'To operate in full compliance with all applicable government regulations while building a consortium ' +
  'of emerging opportunities that caters to our clients’ diverse investment needs. We remain ' +
  'adaptable to evolving market trends through an all-weather approach, delivering customized, ' +
  'comprehensive, and robust investment solutions. We are committed to educating our clients to make ' +
  'informed financial decisions and serving every client with integrity, objectivity, and the highest ' +
  'standards of professional competence. Equally, we strive to provide our employees with enriching ' +
  'professional experiences that foster personal growth and character development, while empowering ' +
  'our workforce through a leadership-centric culture.'

const run = async () => {
  const payload = await getPayload({ config })
  const get = async (slug: string) =>
    (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true, draft: true })).docs[0] as any
  const save = async (page: any) =>
    payload.update({ collection: 'pages', id: page.id, data: { layout: stripIds(page.layout), _status: 'published' } as any, ...SKIP })

  // ============ ITEM 1: latest-insight — remove articleList ("Publications") ============
  {
    const page = await get('latest-insight')
    const before = page.layout.map((b: any) => b.blockType)
    page.layout = page.layout.filter((b: any) => b.blockType !== 'articleList')
    await save(page)
    console.log('latest-insight before:', before.join(', '))
    console.log('latest-insight after :', page.layout.map((b: any) => b.blockType).join(', '))
  }

  // ============ ITEM 2: about-us — Business Ecology + Vision/Mission + remove Leadership ============
  {
    const page = await get('about-us')
    const before = page.layout.map((b: any) => b.blockType)

    const businessEcology = {
      blockType: 'richTextBlock',
      sectionId: 'business-ecology',
      eyebrow: 'Business ecology',
      heading: 'A single cell that became a beehive',
      background: 'white',
      showAccentBar: false,
      body: richRoot([para(BUSINESS_ECOLOGY)]),
      button: {},
    }

    const visionMission = {
      blockType: 'richTextBlock',
      sectionId: 'vision-mission',
      eyebrow: 'Vision & mission',
      heading: '',
      background: 'white',
      showAccentBar: false,
      body: richRoot([
        heading('Our Vision', 'h3'),
        para(OUR_VISION),
        heading('Our Mission', 'h3'),
        para(OUR_MISSION),
      ]),
      button: {},
    }

    const next: any[] = []
    for (const b of page.layout) {
      if (b.blockType === 'teamGrid') continue // remove Leadership (instance-only)
      if (b.blockType === 'processSteps') { next.push(visionMission); continue } // replace Vision & Mission
      next.push(b)
      if (b.blockType === 'founderStatement') next.push(businessEcology) // add after Founder message
    }
    page.layout = next
    await save(page)
    console.log('\nabout-us before:', before.join(', '))
    console.log('about-us after :', page.layout.map((b: any) => `${b.blockType}${b.sectionId ? '#' + b.sectionId : ''}`).join(', '))
  }

  console.log('\nDone.')
  process.exit(0)
}
run()
