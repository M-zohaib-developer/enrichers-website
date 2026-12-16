import 'dotenv/config'

import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'

import { getPayload } from 'payload'

import config from '../src/payload.config'

/**
 * Renders the four business-vertical DRAFTS through the real Next.js server and
 * checks that every heading stored in the draft actually appears in the HTML.
 *
 * Why this exists: the verify script proves the data is in the database. It
 * cannot prove a component reads it. Payload stores a field happily even when
 * no component renders it, so a section can be fully populated and still show
 * up blank. The only proof is the rendered HTML.
 *
 * Nothing is published. This uses the PREVIEW_SECRET route, which turns on
 * Next draft mode for one request chain. The secret is read from the
 * environment and never printed.
 */

const ORIGIN = process.env.RENDER_ORIGIN || 'http://localhost:3004'
const SLUGS = ['agriculture', 'real-estate', 'business-brokerage', 'aibi']
// Rendered HTML is dumped here so a failure can be inspected by hand.
const OUT = process.env.RENDER_OUT || tmpdir()

const secret = process.env.PREVIEW_SECRET
if (!secret) {
  console.error('PREVIEW_SECRET is not set — cannot open a draft without logging in.')
  process.exit(1)
}

/** Turn rendered HTML into plain comparable text. */
const toText = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/&#x27;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

const normalise = (value: string) =>
  value
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()

/** Every bit of visible copy the draft claims to have, per block. */
const COPY_FIELDS = ['eyebrow', 'heading', 'headingAccent', 'tagline', 'title', 'label']

const collectStrings = (node: unknown, found: string[] = []): string[] => {
  if (typeof node === 'string') return found
  if (Array.isArray(node)) {
    node.forEach((child) => collectStrings(child, found))
    return found
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      // A form's own `title` is its name in the admin list, not copy on the page.
      // Its field labels and submit text are copy, so keep walking into it.
      if (key === 'form' && value && typeof value === 'object') {
        const { title: _adminName, ...rest } = value as Record<string, unknown>
        collectStrings(rest, found)
        continue
      }
      if (COPY_FIELDS.includes(key) && typeof value === 'string' && value.trim().length > 2) {
        found.push(value.trim())
      } else {
        collectStrings(value, found)
      }
    }
  }
  return found
}

const run = async () => {
  const payload = await getPayload({ config })
  let problems = 0

  for (const slug of SLUGS) {
    const found = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2,
      draft: true,
    })
    const page = found.docs[0]
    if (!page) {
      console.log(`\n✗ /${slug} — draft not found`)
      problems += 1
      continue
    }

    // Step 1: swap the preview secret for a draft-mode cookie.
    const gate = await fetch(
      `${ORIGIN}/next/preview?path=${encodeURIComponent(`/${slug}`)}&previewSecret=${encodeURIComponent(secret)}`,
      { redirect: 'manual' },
    )
    const cookie = (gate.headers.getSetCookie?.() ?? [])
      .map((entry) => entry.split(';')[0])
      .join('; ')
    if (!cookie) {
      console.log(`\n✗ /${slug} — preview route returned ${gate.status}, no draft cookie`)
      problems += 1
      continue
    }

    // Step 2: render the page with draft mode on.
    const response = await fetch(`${ORIGIN}/${slug}`, { headers: { cookie } })
    const html = await response.text()
    writeFileSync(`${OUT}/draft-${slug}.html`, html)

    const text = normalise(toText(html))
    const blocks = (page.layout ?? []) as Array<Record<string, unknown>>
    const expected = Array.from(new Set(collectStrings(blocks).map(normalise)))
    const missing = expected.filter((value) => !text.includes(value))

    const status = response.status === 200 && missing.length === 0 ? '✓' : '✗'
    console.log(
      `\n${status} /${slug} — HTTP ${response.status}, ${blocks.length} blocks, ` +
        `${(html.length / 1024).toFixed(0)}kB html, ` +
        `${expected.length - missing.length}/${expected.length} strings rendered`,
    )

    // A draft that silently fell back to the published copy is the trap here.
    if (text.includes('this page is not rebuilt')) {
      console.log('     ✗ placeholder copy present — draft did not load')
      problems += 1
    }
    if (/Application error|digest=|Unhandled Runtime Error/.test(html)) {
      console.log('     ✗ Next.js error boundary rendered')
      problems += 1
    }
    if (response.status !== 200) problems += 1
    missing.forEach((value) => {
      problems += 1
      console.log(`     ✗ stored but NOT rendered: "${value.slice(0, 70)}"`)
    })

    // Count the <section> elements and their ids, so a dropped block is visible.
    const ids = [...html.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1])
    console.log(`     sections with id   : ${ids.join(', ') || '(none)'}`)
  }

  console.log(problems === 0 ? '\nAll drafts render correctly.' : `\n${problems} problem(s) found.`)
  process.exit(problems === 0 ? 0 : 1)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
