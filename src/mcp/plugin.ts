/**
 * MCP server configuration for Enrichers.
 *
 * Kept out of payload.config.ts because the security decisions here need
 * explaining, and that file is already long.
 *
 * What is deliberately NOT exposed:
 *
 *  - `users` — account records and the permission matrix. The collection is
 *    still the `userCollection` that API keys bind to, but it is not listed
 *    below, so no find/create/update/delete tool is generated for it.
 *  - `site-settings` — the global holds the SMTP host, username and password
 *    and the YouTube API key. Its own `read` access is open, so registering it
 *    with the generic global tools would hand those straight to an AI client.
 *    The `getSiteInfo` custom tool returns an allow-listed subset instead.
 *  - `forms` / `form-submissions` — real enquiries from real people.
 *  - delete on everything. Deleting content is not something an AI should do
 *    over a chat connection; it stays in the admin panel.
 *  - the plugin's `experimental` tools, which write collection and config
 *    FILES to disk and can run jobs. They stay off.
 */
import { mcpPlugin } from '@payloadcms/plugin-mcp'

import { mcpAuditEvent } from './audit'
import { enrichersMcpTools } from './tools'

const SERVER_INSTRUCTIONS = `
This server manages the Enrichers Investment Group website, which runs on Payload CMS.

Rules you must follow:
1. Pages are built from a fixed set of layout blocks. Call listLayoutBlocks first and
   getLayoutBlockSchema second. Never invent a blockType or a field name.
2. New pages are always created as drafts via createPageDraft. You cannot publish or
   approve anything — a human reviews every page in the admin panel.
3. Blog articles are pages whose slug starts with "blogs/". There is no separate blogs
   collection.
4. If you need company facts, figures, contact details or images that you have not been
   given, ask the user. Do not invent them.
5. Media cannot be uploaded through this connection. Pick an existing media id instead.
`.trim()

export const enrichersMcpPlugin = mcpPlugin({
  collections: {
    media: {
      description:
        'Enrichers media library: images and documents. Read-only over MCP — use these ids ' +
        'for page images and SEO images. Uploading new files is not supported here.',
      // find only. `create` would mean accepting a file over the tool channel,
      // and `delete` would orphan images that live pages still reference.
      enabled: { create: false, delete: false, find: true, update: false },
    },
    pages: {
      description:
        'Enrichers website pages, including blog articles (slug starts with "blogs/"). Each ' +
        'page has a "layout" array built from the registered layout blocks. Pages created or ' +
        'edited here are always drafts awaiting human review.',
      // No delete: removing a live page is not an AI decision.
      enabled: { create: true, delete: false, find: true, update: true },
    },
  },
  globals: {
    // Read-only. The nav is small, heavily structured and easy to corrupt with
    // a whole-object write, and the generic global update tool has no way to
    // patch a single field — it replaces what it is given. Nav edits stay in
    // the admin panel; see the limitations note in the MCP Connections page.
    footer: {
      description: 'Enrichers site footer: link groups, regulatory text and social links. Read-only.',
      enabled: { find: true, update: false },
    },
    header: {
      description: 'Enrichers site header: primary navigation, CTA buttons and the risk notice. Read-only.',
      enabled: { find: true, update: false },
    },
  },
  mcp: {
    handlerOptions: {
      // Every JSON-RPC call is logged with its outcome; arguments are redacted.
      onEvent: mcpAuditEvent,
      verboseLogs: process.env.NODE_ENV === 'development',
    },
    serverOptions: {
      instructions: SERVER_INSTRUCTIONS,
      serverInfo: { name: 'Enrichers CMS', version: '1.0.0' },
    },
    tools: enrichersMcpTools,
  },
  /**
   * The plugin's own API-key collection already does the important part: a key
   * is bound to the user who created it, that binding cannot be changed, and
   * every user sees and revokes only their own keys. So there is one key per
   * person rather than one shared admin key, and deleting the row revokes it.
   *
   * Only presentation is changed here, plus hiding the raw collection from the
   * sidebar — people manage keys from the MCP Connections page instead.
   */
  overrideApiKeyCollection: (collection) => ({
    ...collection,
    admin: {
      ...collection.admin,
      description:
        'One key per person. A key can do exactly what its owner can do, minus publishing. ' +
        'Delete a row to revoke that connection immediately.',
      group: 'AI Integrations',
      useAsTitle: 'label',
    },
  }),
  userCollection: 'users',
})
