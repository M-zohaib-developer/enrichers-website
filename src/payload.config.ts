import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { seoPlugin } from '@payloadcms/plugin-seo'
import type { GenerateTitle, GenerateURL } from '@payloadcms/plugin-seo/types'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { sendFormNotification } from './utilities/sendFormNotification'
import { dbSmtpAdapter } from './utilities/payloadEmailAdapter'
import {
  buildPageTitle,
  SITE_TITLE_FALLBACK,
  TITLE_SEPARATOR_FALLBACK,
} from './utilities/siteTitle'
import { can, hiddenWithoutNav } from './access/permissions'
import { enrichersMcpPlugin } from './mcp/plugin'

import type { Page } from './payload-types'

const NEXT_PUBLIC_SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

// `serverURL` is deliberately NEVER set.
//
// When it is set, Payload prefixes every media `url` with it, so an image becomes
// e.g. http://localhost:3000/api/media/file/logo.webp. That absolute URL is baked
// into the rendered HTML and breaks the moment the site is served from any other
// origin than the one in the env var — which is exactly what happened in
// production: NEXT_PUBLIC_SERVER_URL was unset on the server, the fallback
// `http://localhost:3000` was used, and every image 404'd for real visitors.
//
// With serverURL unset, Payload returns relative paths (/api/media/file/…) which
// resolve against whatever origin is actually serving the page. They work on
// localhost, on the staging domain and on the final domain with no config change,
// and next/image serves them via `localPatterns` with no SSRF check.
//
// SEO canonical/OG URLs do NOT come from here — they read NEXT_PUBLIC_SERVER_URL
// directly via getCanonicalURL(), so absolute URLs are still correct in metadata.

const generateTitle: GenerateTitle<Page> = async ({ doc, req }) => {
  let siteTitle = SITE_TITLE_FALLBACK
  let separator = TITLE_SEPARATOR_FALLBACK
  try {
    const s = await req.payload.findGlobal({ slug: 'site-settings', depth: 0 })
    siteTitle = (s as any)?.siteTitle?.trim() || siteTitle
    separator = (s as any)?.titleSeparator?.trim() || separator
  } catch {
    // keep the fallbacks
  }
  return buildPageTitle(doc?.title, { siteTitle, separator })
}

const generateURL: GenerateURL<Page> = ({ doc }) => {
  if (doc?.slug === 'home') return `${NEXT_PUBLIC_SERVER_URL}/`
  return doc?.slug ? `${NEXT_PUBLIC_SERVER_URL}/${doc.slug}` : NEXT_PUBLIC_SERVER_URL
}

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Header } from './Header/config'
import { Footer } from './Footer/config'
import { SiteSettings } from './globals/SiteSettings/config'
import { Pages } from './collections/Pages'
import { BlogArticles } from './collections/BlogArticles'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  // serverURL intentionally omitted — see the note at the top of this file.
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: ' — Enrichers',
      description: '',
      icons: {
        icon: [{ sizes: 'any', url: '/favicon.ico' }],
      },
      openGraph: {
        description: '',
        siteName: 'Enrichers Investment Group',
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    theme: 'light',
    components: {
      graphics: {
        Logo: '@/components/admin/Logo#AdminLogo',
        Icon: '@/components/admin/Logo#AdminIcon',
      },
      beforeLogin: ['@/components/admin/BeforeLogin'],
      afterLogin: ['@/components/admin/LoginAside', '@/components/admin/LoginPlaceholders'],
      afterDashboard: [
        '@/admin/components/PendingApprovalWidget#default',
        '@/components/BlocksOverview',
      ],
      // Sidebar entry for the Super admin page; renders nothing for everyone else.
      afterNavLinks: [
        '@/admin/components/SuperAdminNavLink#default',
        '@/admin/components/McpNavLink#default',
      ],
      views: {
        /**
         * /admin/super-admin — where a super admin hands out per-user access to
         * the layout blocks and the Settings tabs.
         *
         * `exact` keeps this from swallowing any future /super-admin/* route.
         */
        superAdmin: {
          Component: '@/admin/views/SuperAdmin#default',
          exact: true,
          path: '/super-admin',
        },
        /**
         * /admin/mcp-connections — AI Integrations. Plain-language setup for
         * connecting Claude, ChatGPT or Cursor, plus key creation and
         * revocation. Open to any logged-in user: a key can only ever do what
         * its owner can already do.
         */
        mcpConnections: {
          Component: '@/admin/views/McpConnections#default',
          exact: true,
          path: '/mcp-connections',
        },
      },
    },
    livePreview: {
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 375, height: 667 },
        { label: 'Tablet', name: 'tablet', width: 768, height: 1024 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
  },
  collections: [Pages, BlogArticles, Users, Media],
  globals: [Header, Footer, SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    /**
     * Dev pushes the schema straight to the database; anywhere else the schema
     * comes from the committed migrations instead. Leaving push on in
     * production would let a deploy silently reshape live tables — and the
     * rename prompt it can stop on has no one to answer it on a server.
     */
    push: process.env.NODE_ENV === 'development',
    /**
     * Hides tables left over from the previous Header/Footer field shape.
     *
     * The globals were restructured (flat `tradeInvest`/`theGroup`/`about`/
     * `directLinks` arrays → nested `navItems.groups.items`, and footer
     * `offices` → `officesLine`). That makes the dev schema push see tables
     * disappearing and new ones appearing in the same pass, so drizzle-kit
     * cannot tell a CREATE from a RENAME and stops on an interactive prompt.
     * In a non-TTY (next dev, a script) that prompt never gets an answer, so
     * init hangs — which is why /admin would spin forever and nothing could
     * be saved.
     *
     * Excluding these from introspection means the push sees no deletions,
     * so it creates the new tables without asking. The old tables are left
     * alone rather than dropped: they are empty, and a filter is reversible
     * where a DROP is not. To remove them for good once this has settled,
     * run `npm run setup:globals` (it refuses to touch non-empty tables).
     *
     * Pure-negation patterns only exclude; every other table stays included.
     */
    tablesFilter: [
      '!header_trade_invest_links',
      '!header_the_group_links',
      '!header_about_links',
      '!header_direct_links',
      '!footer_offices',
      '!pages_blocks_research_library_articles',
      // Short-lived 'leads' collection, replaced by the Forms-based lead capture.
      // Filtered (not dropped) so the dev push doesn't stop on a delete prompt.
      '!leads',
    ],
  }),
  email: dbSmtpAdapter,
  sharp,
  plugins: [
    // MCP server at POST /api/mcp — see src/mcp/plugin.ts for what is and is
    // not exposed, and src/collections/hooks/mcpWriteGuard.ts for the rule
    // that keeps AI clients out of publishing.
    enrichersMcpPlugin,
    seoPlugin({
      uploadsCollection: 'media',
      generateTitle,
      generateURL,
    }),
    formBuilderPlugin({
      // SMTP credentials live in the admin (Settings → Email), not in .env — so
      // the real notification is sent at submission time by this hook, which
      // reads the current settings from the database and mails them through the
      // Enrichers branded template. (Payload's own console-log adapter stays the
      // default for system emails; it is never used for form notifications.)
      //
      // Disable the plugin's OWN email send. Its built-in sender (sendEmail
      // hook) renders the raw message with no brand wrapper, appends an internal
      // `formSubmissionID` row to the {{*:table}} output, and prints
      // "unknown node" for lexical nodes it can't convert (e.g. an auto-linked
      // email address) — exactly the unbranded mail editors were receiving.
      // `beforeEmail` is called with the plugin's formatted emails immediately
      // before it sends them; returning [] means it sends none, leaving our
      // branded sendFormNotification (below) as the single sender for every form.
      beforeEmail: () => [],
      formSubmissionOverrides: {
        // Visitors must stay able to CREATE submissions from the public site;
        // reading/deleting them in the admin needs the "Forms" permission.
        access: {
          create: () => true,
          read: can('manageForms'),
          delete: can('manageForms'),
        },
        admin: {
          hidden: hiddenWithoutNav('formSubmissions', 'manageForms'),
        },
        hooks: {
          afterChange: [
            async ({ doc, operation, req: { payload } }) => {
              if (operation === 'create') {
                await sendFormNotification({ payload, submission: doc })
              }
              return doc
            },
          ],
        },
      },
      formOverrides: {
        // Form definitions stay publicly readable (the frontend renders them);
        // building/editing forms needs the "Forms" permission.
        access: {
          create: can('manageForms'),
          update: can('manageForms'),
          delete: can('manageForms'),
        },
        admin: {
          hidden: hiddenWithoutNav('forms', 'manageForms'),
        },
        fields: ({ defaultFields }) => ([
          // Rewrite the "Emails" array's admin descriptions so editors see the
          // full placeholder cheat-sheet instead of the plugin's one-liner.
          // The plugin's own field definition is kept intact; only the two
          // `admin.description` strings are replaced.
          ...defaultFields.map((f: any) => {
            if (f?.name !== 'emails') return f
            const emailDescription = [
              'Send custom confirmation / notification emails when this form is submitted. One row per email — leave the array empty to disable and let the default admin notification fire.',
              '',
              'PLACEHOLDERS you can use in any text field (To, CC, BCC, Reply-To, From, Subject, Message):',
              '  • {{fieldName}}  — inserts the value the visitor typed for that field. The name must match the "Name" you set on the form field above (e.g. {{name}}, {{email}}, {{phone}}).',
              '  • {{email}}      — the visitor\'s email, when the form has an email field. Typical in "Reply To" so hitting Reply reaches them.',
              '  • {{*}}          — every submitted field joined into one block of text.',
              '  • {{*:table}}    — every submitted field rendered as a tidy two-column HTML table (recommended for the Message body).',
              '',
              'RECIPIENTS (To / CC / BCC) accept a single address or a comma-separated list, e.g. "ops@enrichers.com.pk, investors@enrichers.com.pk".',
              '',
              'REPLY TO is usually "{{email}}" so the admin can hit Reply to answer the lead directly. Leave blank to fall back to the From address.',
              '',
              'EMAIL FROM should normally be left blank — the system uses the SMTP user from Settings → Email (SMTP). Overriding it to a different address can land the message in Spam because Gmail only DKIM-signs mail whose From matches the authenticated user.',
              '',
              'A plain-text version, a List-Unsubscribe header, and the Enrichers brand wrapper are added automatically — just write the message body.',
            ].join('\n')
            const messageDescription = [
              'The body of the email. Rich text supported.',
              '',
              'Drop {{*:table}} on its own line to render every submitted field as a two-column table. Reference a single field inline as {{fieldName}} (e.g. "Thanks {{name}}, we received your enquiry about {{primaryGoal}}.").',
              '',
              'Keep it short and conversational — one paragraph of context, then the table, then a closing line. Gmail penalises long image-heavy promotional HTML.',
            ].join('\n')
            return {
              ...f,
              admin: { ...(f.admin || {}), description: emailDescription },
              fields: (f.fields || []).map((sub: any) =>
                sub?.name === 'message'
                  ? { ...sub, admin: { ...(sub.admin || {}), description: messageDescription } }
                  : sub,
              ),
            }
          }),
          {
            name: 'submitButtonColor',
            type: 'select',
            label: 'Submit Button Color',
            defaultValue: 'primary',
            options: [
              { label: 'Primary', value: 'primary' },
              { label: 'Dark / Navy', value: 'dark' },
              { label: 'Outline', value: 'outline' },
              { label: 'Ghost', value: 'ghost' },
            ],
            admin: { position: 'sidebar' },
          },
          {
            name: 'submitButtonIcon',
            type: 'text',
            label: 'Submit Button Icon',
            admin: { position: 'sidebar', description: 'Optional icon name, for example arrow-right.' },
          },
          ...(['step1', 'step2', 'step3', 'step4'] as const).flatMap((step) => [
            { name: `${step}Heading`, type: 'text', label: `${step} heading`, admin: { position: 'sidebar' } },
            { name: `${step}Intro`, type: 'text', label: `${step} intro`, admin: { position: 'sidebar' } },
          ]),
        ] as any),
      },
    }),
  ],
})
