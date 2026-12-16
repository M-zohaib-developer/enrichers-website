/**
 * Enrichers-specific MCP tools.
 *
 * The plugin already generates generic CRUD tools for whichever collections we
 * enable in payload.config.ts. These are the ones that need Enrichers business
 * logic on top:
 *
 *  - block discovery, so an AI builds layouts out of blocks that really exist
 *  - page creation that is pinned to a draft and validated before it is written
 *  - SEO helpers that touch only the three SEO fields
 *  - image upload, which the generic `create` tool cannot do safely — see
 *    ./upload.ts for the file-type, size and address checks
 *  - a sanitised list of existing forms, so a block's `form` field can be
 *    filled with a real id without exposing notification recipients
 *  - the preview link, so a human can look at the design before publishing
 *  - a sanitised view of Settings, because the real global holds the SMTP
 *    password and the YouTube API key
 *
 * Every Payload call below passes `overrideAccess: false` together with the
 * key's user, so the existing collection access rules, field access rules and
 * hooks all run exactly as they do for that person in the admin panel.
 */
import type { PayloadRequest } from 'payload'

import { z } from 'zod'

import { decodeBase64Image, fetchRemoteImage, safeFilename } from './upload'
import { findBlock, listBlocks, validBlockSlugs } from './blockSchema'
import { logMcpAction } from './audit'

type ToolResult = { content: Array<{ text: string; type: 'text' }> }

const text = (body: string): ToolResult => ({ content: [{ text: body, type: 'text' }] })

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

const adminUrl = (id: number | string) => `${SERVER_URL}/admin/collections/pages/${id}`

/**
 * Payload's own live-preview view for a page.
 *
 * Deliberately the admin route and not `generatePreviewPath`: that one puts
 * PREVIEW_SECRET in the query string, and handing a shared secret to a
 * third-party AI client is exactly the kind of leak this integration is
 * supposed to avoid. This link sits behind the admin login instead, so whoever
 * opens it is a real signed-in person.
 */
const previewUrl = (id: number | string) => `${adminUrl(id)}/preview`

/** Turns a thrown error into a tool result instead of a transport-level crash. */
const fail = (req: PayloadRequest, tool: string, error: unknown, collection?: string): ToolResult => {
  const message = error instanceof Error ? error.message : String(error)
  logMcpAction({ collection, detail: message, req, success: false, tool })
  return text(`Error: ${message}`)
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Blocks
 * ────────────────────────────────────────────────────────────────────────── */

const listLayoutBlocks = {
  description:
    'List every layout block that can be used in a page. Returns the exact blockType slug ' +
    'and the human label for each. ALWAYS call this before building a page layout, and only ' +
    'use slugs returned here — any other blockType will be rejected.',
  handler: (args: Record<string, unknown>, req: PayloadRequest): ToolResult => {
    const search = typeof args.search === 'string' ? args.search.toLowerCase() : ''
    const blocks = listBlocks().filter(
      (b) => !search || b.slug.toLowerCase().includes(search) || b.label.toLowerCase().includes(search),
    )
    logMcpAction({ detail: `${blocks.length} blocks`, req, success: true, tool: 'listLayoutBlocks' })
    return text(
      `${blocks.length} layout blocks are available.\n\n` +
        blocks.map((b) => `- ${b.slug} — ${b.label} (${b.fields.length} fields)`).join('\n') +
        `\n\nCall getLayoutBlockSchema with the slugs you want to use to see their fields.`,
    )
  },
  name: 'listLayoutBlocks',
  parameters: {
    search: z.string().optional().describe('Optional filter on slug or label, e.g. "hero".'),
  },
}

const getLayoutBlockSchema = {
  description:
    'Return the real field schema for one or more layout blocks: field names, types, which ' +
    'are required, select options and which collection an upload/relationship field points at. ' +
    'Use this to build valid layout JSON. Never guess field names.',
  handler: (args: Record<string, unknown>, req: PayloadRequest): ToolResult => {
    const slugs = Array.isArray(args.blockSlugs) ? args.blockSlugs.map(String) : []
    if (!slugs.length) return text('Error: pass at least one slug in blockSlugs.')

    const found = slugs.map((slug) => ({ info: findBlock(slug), slug }))
    const unknown = found.filter((f) => !f.info).map((f) => f.slug)
    const known = found.flatMap((f) => (f.info ? [f.info] : []))

    logMcpAction({
      detail: `requested ${slugs.length}, unknown ${unknown.length}`,
      req,
      success: true,
      tool: 'getLayoutBlockSchema',
    })

    const body = known
      .map((b) => `### ${b.slug} (${b.label})\n${JSON.stringify(b.fields, null, 2)}`)
      .join('\n\n')

    const warning = unknown.length
      ? `\n\nThese block slugs do not exist and must not be used: ${unknown.join(', ')}. ` +
        `Call listLayoutBlocks for the real list.`
      : ''

    return text(
      `${body}\n\nEach entry in a page's "layout" array is an object with "blockType" set to the ` +
        `slug above plus that block's fields at the top level, e.g. ` +
        `{"blockType":"${known[0]?.slug ?? 'serviceHero'}", ...}.${warning}`,
    )
  },
  name: 'getLayoutBlockSchema',
  parameters: {
    blockSlugs: z
      .array(z.string())
      .describe('Block slugs exactly as returned by listLayoutBlocks, e.g. ["serviceHero"].'),
  },
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Pages
 * ────────────────────────────────────────────────────────────────────────── */

const createPageDraft = {
  description:
    'Create a new Enrichers page as an UNPUBLISHED DRAFT. The layout must be built from blocks ' +
    'returned by listLayoutBlocks, using the field names from getLayoutBlockSchema. The page is ' +
    'never published and never approved — a human reviews it in the admin panel. Returns the ' +
    'admin link to the new draft. If you are missing real company facts or images, ask the user ' +
    'rather than inventing them.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'createPageDraft'
    try {
      const title = String(args.title ?? '').trim()
      const slug = String(args.slug ?? '').trim().replace(/^\/+|\/+$/g, '')
      if (!title || !slug) return text('Error: both title and slug are required.')

      let layout: unknown
      try {
        layout = JSON.parse(String(args.layout ?? '[]'))
      } catch {
        return text('Error: layout must be a JSON array string.')
      }
      if (!Array.isArray(layout) || layout.length === 0) {
        return text('Error: layout must be a non-empty JSON array of blocks.')
      }

      // Reject invented block names before Payload sees them, so the client
      // gets a useful message instead of a generic validation error.
      const valid = validBlockSlugs()
      const bad = layout
        .map((b, i) => ({ i, type: (b as { blockType?: unknown })?.blockType }))
        .filter((b) => typeof b.type !== 'string' || !valid.has(b.type))
      if (bad.length) {
        return text(
          `Error: these layout entries use a blockType that does not exist: ` +
            bad.map((b) => `index ${b.i} ("${String(b.type)}")`).join(', ') +
            `. Call listLayoutBlocks and use only those slugs.`,
        )
      }

      const meta: Record<string, unknown> = {}
      if (args.metaTitle) meta.title = String(args.metaTitle)
      if (args.metaDescription) meta.description = String(args.metaDescription)

      const doc = await req.payload.create({
        collection: 'pages',
        data: {
          layout: layout as never,
          slug,
          title,
          ...(Object.keys(meta).length ? { meta } : {}),
        },
        // Written as a version-level draft. The mcpWriteGuard hook additionally
        // forces _status to 'draft' no matter who the API key belongs to.
        draft: true,
        overrideAccess: false,
        req,
        user: req.user,
      })

      logMcpAction({
        collection: 'pages',
        detail: `${layout.length} blocks`,
        documentId: doc.id,
        req,
        success: true,
        tool,
      })

      return text(
        `Draft page created.\n\n` +
          `Title: ${doc.title}\nSlug: ${doc.slug}\nStatus: draft (not published)\n` +
          `Blocks used: ${layout.map((b) => (b as { blockType: string }).blockType).join(', ')}\n\n` +
          `Edit it here: ${adminUrl(doc.id)}\n` +
          `See it here: ${previewUrl(doc.id)}`,
      )
    } catch (error) {
      return fail(req, tool, error, 'pages')
    }
  },
  name: 'createPageDraft',
  parameters: {
    layout: z
      .string()
      .describe(
        'JSON array of blocks. Each item needs "blockType" plus that block\'s fields, ' +
          'e.g. [{"blockType":"serviceHero","heading":"About us"}].',
      ),
    metaDescription: z.string().optional().describe('SEO meta description.'),
    metaTitle: z.string().optional().describe('SEO meta title.'),
    slug: z.string().describe('URL slug, no leading slash, e.g. "about-us".'),
    title: z.string().describe('Page title shown in the admin panel.'),
  },
}

/**
 * Deliberately NOT called `findPages`: the plugin generates a tool of that
 * exact name from the `pages` collection slug, and registering a duplicate
 * name throws and takes the whole MCP server down with it. This is the
 * lightweight summary variant; the generated `findPages` returns full
 * documents, which for a 46-block page is a lot of tokens.
 */
const findPagesSummary = {
  description:
    'Search Enrichers pages by title or slug and return a short summary of each: id, title, ' +
    'slug, review status and which blocks it uses. Prefer this over findPages when you only ' +
    'need to locate a page — it returns far less text. Use findPages to read full content.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'findPagesSummary'
    try {
      const search = typeof args.search === 'string' ? args.search.trim() : ''
      const limit = Math.min(Number(args.limit ?? 20) || 20, 100)

      const { docs, totalDocs } = await req.payload.find({
        collection: 'pages',
        depth: 0,
        limit,
        overrideAccess: false,
        req,
        sort: 'slug',
        user: req.user,
        ...(search
          ? { where: { or: [{ title: { like: search } }, { slug: { like: search } }] } }
          : {}),
      })

      logMcpAction({ collection: 'pages', detail: `${docs.length} of ${totalDocs}`, req, success: true, tool })

      if (!docs.length) return text('No pages matched.')
      return text(
        `${docs.length} of ${totalDocs} page(s):\n\n` +
          docs
            .map(
              (d) =>
                `- id ${d.id} | ${d.slug} | "${d.title}" | review: ${d.reviewStatus ?? 'draft'} | ` +
                `published: ${d._status === 'published' ? 'yes' : 'no'} | blocks: ` +
                `${(Array.isArray(d.layout) ? d.layout.map((b) => b.blockType) : []).join(', ') || 'none'}`,
            )
            .join('\n'),
      )
    } catch (error) {
      return fail(req, tool, error, 'pages')
    }
  },
  name: 'findPagesSummary',
  parameters: {
    limit: z.number().int().min(1).max(100).optional().describe('Maximum rows, default 20.'),
    search: z.string().optional().describe('Text to match against title or slug.'),
  },
}

const listBlogArticles = {
  description:
    'List Enrichers blog articles. Blog articles are pages whose slug starts with "blogs/" — ' +
    'there is no separate blogs collection in this project.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'listBlogArticles'
    try {
      const limit = Math.min(Number(args.limit ?? 25) || 25, 100)
      const search = typeof args.search === 'string' ? args.search.trim() : ''

      const { docs, totalDocs } = await req.payload.find({
        collection: 'pages',
        depth: 0,
        limit,
        overrideAccess: false,
        req,
        sort: '-updatedAt',
        user: req.user,
        where: search
          ? { and: [{ slug: { like: 'blogs/' } }, { title: { like: search } }] }
          : { slug: { like: 'blogs/' } },
      })

      logMcpAction({ collection: 'pages', detail: `${docs.length} of ${totalDocs}`, req, success: true, tool })

      if (!docs.length) return text('No blog articles matched.')
      return text(
        `${docs.length} of ${totalDocs} blog article(s):\n\n` +
          docs
            .map(
              (d) =>
                `- id ${d.id} | ${d.slug} | "${d.title}" | review: ${d.reviewStatus ?? 'draft'} | ` +
                `seo: ${d.meta?.title ? 'has title' : 'NO title'}, ` +
                `${d.meta?.description ? 'has description' : 'NO description'}`,
            )
            .join('\n'),
      )
    } catch (error) {
      return fail(req, tool, error, 'pages')
    }
  },
  name: 'listBlogArticles',
  parameters: {
    limit: z.number().int().min(1).max(100).optional().describe('Maximum rows, default 25.'),
    search: z.string().optional().describe('Optional text to match against the article title.'),
  },
}

/* ────────────────────────────────────────────────────────────────────────── *
 * SEO
 * ────────────────────────────────────────────────────────────────────────── */

const findPagesMissingSeo = {
  description:
    'List pages that have no SEO meta title, no meta description or no meta image, so they can ' +
    'be filled in. Returns the page id and which parts are missing.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'findPagesMissingSeo'
    try {
      const limit = Math.min(Number(args.limit ?? 50) || 50, 200)
      const { docs } = await req.payload.find({
        collection: 'pages',
        depth: 0,
        limit,
        overrideAccess: false,
        req,
        sort: 'slug',
        user: req.user,
        where: {
          or: [
            { 'meta.title': { exists: false } },
            { 'meta.description': { exists: false } },
            { 'meta.image': { exists: false } },
          ],
        },
      })

      logMcpAction({ collection: 'pages', detail: `${docs.length} incomplete`, req, success: true, tool })

      if (!docs.length) return text('Every page the key can read has complete SEO metadata.')
      return text(
        `${docs.length} page(s) with incomplete SEO:\n\n` +
          docs
            .map((d) => {
              const gaps = [
                d.meta?.title ? null : 'meta title',
                d.meta?.description ? null : 'meta description',
                d.meta?.image ? null : 'meta image',
              ].filter(Boolean)
              return `- id ${d.id} | ${d.slug} | missing: ${gaps.join(', ')}`
            })
            .join('\n'),
      )
    } catch (error) {
      return fail(req, tool, error, 'pages')
    }
  },
  name: 'findPagesMissingSeo',
  parameters: {
    limit: z.number().int().min(1).max(200).optional().describe('Maximum rows, default 50.'),
  },
}

const updatePageSeo = {
  description:
    'Update only the SEO fields of a page: meta title, meta description and meta image. ' +
    'Nothing else on the page is touched. The meta image must be the id of an existing media ' +
    'item — use the media search tool to find one; images are never uploaded by this tool.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'updatePageSeo'
    try {
      const pageId = args.pageId
      if (pageId === undefined || pageId === null || pageId === '') {
        return text('Error: pageId is required. Use findPages to get it.')
      }

      const meta: Record<string, unknown> = {}
      if (args.metaTitle !== undefined) meta.title = String(args.metaTitle)
      if (args.metaDescription !== undefined) meta.description = String(args.metaDescription)
      if (args.metaImageId !== undefined) meta.image = args.metaImageId
      if (!Object.keys(meta).length) {
        return text('Error: pass at least one of metaTitle, metaDescription or metaImageId.')
      }

      const doc = await req.payload.update({
        collection: 'pages',
        id: pageId as number | string,
        data: { meta } as never,
        depth: 0,
        draft: true,
        overrideAccess: false,
        req,
        user: req.user,
      })

      logMcpAction({
        collection: 'pages',
        detail: Object.keys(meta).join(', '),
        documentId: doc.id,
        req,
        success: true,
        tool,
      })

      return text(
        `SEO updated on "${doc.title}" (${doc.slug}) as a draft.\n` +
          `meta.title: ${doc.meta?.title ?? '(empty)'}\n` +
          `meta.description: ${doc.meta?.description ?? '(empty)'}\n\n` +
          `Edit it here: ${adminUrl(doc.id)}\n` +
          `See it here: ${previewUrl(doc.id)}`,
      )
    } catch (error) {
      return fail(req, tool, error, 'pages')
    }
  },
  name: 'updatePageSeo',
  parameters: {
    metaDescription: z.string().optional().describe('New SEO meta description.'),
    metaImageId: z
      .union([z.number(), z.string()])
      .optional()
      .describe('Id of an existing media document to use as the SEO image.'),
    metaTitle: z.string().optional().describe('New SEO meta title.'),
    pageId: z.union([z.number(), z.string()]).describe('The page id, from findPages.'),
  },
}

const getPagePreviewLink = {
  description:
    'Get the link that shows a page exactly as a visitor would see it, including unsaved draft ' +
    'content. Give this link to the user after you create or change a page so they can check the ' +
    'design. Opening it requires an admin login, which is intentional.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'getPagePreviewLink'
    try {
      const pageId = args.pageId
      if (pageId === undefined || pageId === null || pageId === '') {
        return text('Error: pageId is required. Use findPagesSummary to get it.')
      }

      // Read it first, so the access rules decide whether this key may know
      // the page exists — and so a bad id gets a clear answer, not a dead link.
      const doc = await req.payload.findByID({
        collection: 'pages',
        id: pageId as number | string,
        depth: 0,
        draft: true,
        overrideAccess: false,
        req,
        user: req.user,
      })

      logMcpAction({ collection: 'pages', documentId: doc.id, req, success: true, tool })

      return text(
        `"${doc.title}" (${doc.slug}) — ${doc._status === 'published' ? 'published' : 'draft'}\n\n` +
          `Preview: ${previewUrl(doc.id)}\nEdit: ${adminUrl(doc.id)}`,
      )
    } catch (error) {
      return fail(req, tool, error, 'pages')
    }
  },
  name: 'getPagePreviewLink',
  parameters: {
    pageId: z.union([z.number(), z.string()]).describe('The page id, from findPagesSummary.'),
  },
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Media
 * ────────────────────────────────────────────────────────────────────────── */

const uploadImage = {
  description:
    'Add an image to the Enrichers media library and get back its id, which you then put in a ' +
    'block\'s image field or in updatePageSeo. Pass EITHER sourceUrl (an https link to the image) ' +
    'OR base64 (the raw image bytes, base64 encoded) — not both. Accepted: JPEG, PNG, WebP, AVIF, ' +
    'GIF, up to 8 MB. SVG is refused. Always search the library with the media find tool first; ' +
    'do not upload a copy of an image that is already there, and never upload a picture of a real ' +
    'person, a licence or a certificate without the user telling you to.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'uploadImage'
    try {
      const alt = String(args.alt ?? '').trim()
      if (!alt) {
        return text(
          'Error: alt is required — it is what screen readers read out, and the Media collection ' +
            'rejects an upload without it.',
        )
      }

      const sourceUrl = typeof args.sourceUrl === 'string' ? args.sourceUrl.trim() : ''
      const base64 = typeof args.base64 === 'string' ? args.base64.trim() : ''
      if (Boolean(sourceUrl) === Boolean(base64)) {
        return text('Error: pass exactly one of sourceUrl or base64.')
      }

      const filename = typeof args.filename === 'string' ? args.filename : undefined
      const file = sourceUrl
        ? await fetchRemoteImage(sourceUrl)
        : decodeBase64Image(base64, filename)
      // An explicit filename wins, but it is still sanitised and re-extended.
      const named = filename ? { ...file, name: safeFilename(filename, file.mimetype) } : file

      const doc = await req.payload.create({
        collection: 'media',
        data: { alt } as never,
        file: named,
        overrideAccess: false,
        req,
        user: req.user,
      })

      logMcpAction({
        collection: 'media',
        detail: `${named.name}, ${Math.round(named.size / 1024)} KB, ${sourceUrl ? 'url' : 'base64'}`,
        documentId: doc.id,
        req,
        success: true,
        tool,
      })

      return text(
        `Image uploaded.\n\n` +
          `id: ${doc.id}  ← use this in image fields\n` +
          `filename: ${doc.filename}\nalt: ${doc.alt}\n` +
          `Library entry: ${SERVER_URL}/admin/collections/media/${doc.id}`,
      )
    } catch (error) {
      return fail(req, tool, error, 'media')
    }
  },
  name: 'uploadImage',
  parameters: {
    alt: z
      .string()
      .describe('Required. Plain description of the picture, e.g. "Trading floor in Lahore office".'),
    base64: z
      .string()
      .optional()
      .describe('The image bytes, base64 encoded. A data: prefix is fine. Use instead of sourceUrl.'),
    filename: z.string().optional().describe('Preferred file name, e.g. "lahore-office". Extension is set automatically.'),
    sourceUrl: z.string().optional().describe('https link to the image. Must be publicly reachable.'),
  },
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Forms
 * ────────────────────────────────────────────────────────────────────────── */

const listForms = {
  description:
    'List the forms that already exist in the Forms collection, with the fields each one asks for. ' +
    'Blocks with a "form" field (consultationQualifier, consultationShowcase) need the id of one of ' +
    'these. ALWAYS pick an existing form — forms cannot be created over this connection, and a ' +
    'block without a valid form id will not save.',
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'listForms'
    try {
      const search = typeof args.search === 'string' ? args.search.trim() : ''

      const { docs, totalDocs } = await req.payload.find({
        collection: 'forms',
        depth: 0,
        limit: 100,
        overrideAccess: false,
        req,
        sort: 'title',
        user: req.user,
        ...(search ? { where: { title: { like: search } } } : {}),
      })

      logMcpAction({ collection: 'forms', detail: `${docs.length} of ${totalDocs}`, req, success: true, tool })

      if (!docs.length) return text('No forms found. An admin has to build one in the admin panel first.')

      // Only the id, the title and the questions. A form document also holds
      // the notification recipients, the reply-to address and the confirmation
      // email body — real addresses that an AI client has no reason to see.
      const body = docs
        .map((form) => {
          const fields = (Array.isArray(form.fields) ? form.fields : [])
            .map((f) => {
              const row = f as { blockType?: string; label?: string; name?: string; required?: boolean }
              if (!row?.name) return null
              return `    - ${row.name} (${row.blockType ?? 'field'}${row.required ? ', required' : ''})` +
                `${row.label ? ` — "${row.label}"` : ''}`
            })
            .filter(Boolean)
          return (
            `- id ${form.id} | "${form.title}" | ${fields.length} field(s)\n` +
            (fields.length ? `${fields.join('\n')}` : '    (no fields yet)')
          )
        })
        .join('\n')

      return text(
        `${docs.length} of ${totalDocs} form(s):\n\n${body}\n\n` +
          `Put the id in a block's "form" field, e.g. ` +
          `{"blockType":"consultationShowcase","form":${docs[0].id}, ...}.`,
      )
    } catch (error) {
      return fail(req, tool, error, 'forms')
    }
  },
  name: 'listForms',
  parameters: {
    search: z.string().optional().describe('Optional text to match against the form title.'),
  },
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Site settings — sanitised
 * ────────────────────────────────────────────────────────────────────────── */

/**
 * Only these Settings fields are ever exposed.
 *
 * An allow-list, not a block-list: the Settings global also holds the SMTP
 * host, username and password and the YouTube API key, and a block-list would
 * leak the next secret somebody adds. Anything not named here stays private,
 * which is also why the `site-settings` global is NOT registered with the
 * plugin's generic global tools.
 */
const PUBLIC_SETTINGS_FIELDS = [
  'alternateName',
  'siteDescription',
  'siteName',
  'siteTitle',
  'titleSeparator',
  'whatsappEnabled',
  'whatsappTooltip',
  'whatsappUrl',
] as const

const getSiteInfo = {
  description:
    'Read the safe, public parts of the Enrichers site settings: site title, site name, default ' +
    'meta description and WhatsApp button settings. Email, SMTP and API-key settings are never ' +
    'returned by this tool.',
  handler: async (_args: Record<string, unknown>, req: PayloadRequest): Promise<ToolResult> => {
    const tool = 'getSiteInfo'
    try {
      const settings = (await req.payload.findGlobal({
        slug: 'site-settings',
        depth: 0,
        overrideAccess: false,
        req,
        user: req.user,
      })) as unknown as Record<string, unknown>

      const safe = Object.fromEntries(
        PUBLIC_SETTINGS_FIELDS.filter((k) => settings?.[k] !== undefined).map((k) => [k, settings[k]]),
      )

      logMcpAction({ detail: 'site-settings (allow-listed)', req, success: true, tool })
      return text(`Enrichers site settings (public fields only):\n\n${JSON.stringify(safe, null, 2)}`)
    } catch (error) {
      return fail(req, tool, error)
    }
  },
  name: 'getSiteInfo',
  parameters: {},
}

export const enrichersMcpTools = [
  listLayoutBlocks,
  getLayoutBlockSchema,
  findPagesSummary,
  createPageDraft,
  getPagePreviewLink,
  listBlogArticles,
  findPagesMissingSeo,
  updatePageSeo,
  uploadImage,
  listForms,
  getSiteInfo,
]
