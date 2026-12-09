import type { CollectionBeforeChangeHook } from 'payload'

import { APIError } from 'payload'

/**
 * Keeps AI clients out of the publishing workflow.
 *
 * `pagesReviewGuard` already forces drafts for anyone without "Approve &
 * publish" — but an MCP API key is bound to a real user, and that user may well
 * be an admin who *does* hold that capability. Without this hook, "write me an
 * About page" from ChatGPT would go straight to the live site.
 *
 * So this is a second, narrower rule: over MCP nothing publishes and nothing
 * approves, whoever the key belongs to. A human still has to open the draft in
 * the admin panel and move it through review. Editing an already-approved page
 * over MCP is refused outright rather than silently unpublishing it.
 *
 * `req.payloadAPI` is set to 'MCP' by the plugin's endpoint handler before the
 * tool runs (see dist/endpoints/mcp.js), so this only affects MCP traffic —
 * the admin panel, REST, GraphQL and local API are untouched.
 *
 * Runs BEFORE pagesReviewGuard so that guard sees already-sanitised values.
 */
export const mcpWriteGuard: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
  if (req?.payloadAPI !== 'MCP') return data

  // A published page that an AI edits must not be republished behind a
  // reviewer's back, and silently dropping it to draft would pull a live page
  // off the site. Refusing is the only non-destructive option.
  if (operation === 'update' && originalDoc?._status === 'published') {
    throw new APIError(
      'This page is published. Published pages cannot be edited over MCP — ' +
        'open it in the admin panel instead.',
      403,
    )
  }

  if (data?.reviewStatus === 'approved') {
    throw new APIError('Pages cannot be approved over MCP. A reviewer must approve in the admin panel.', 403)
  }

  if (data?._status === 'published') {
    throw new APIError('Pages cannot be published over MCP. Submit the draft for review instead.', 403)
  }

  data._status = 'draft'
  // A new page always starts at the beginning of the workflow. On update the
  // existing reviewStatus is left alone unless the client tried to move it
  // forward, which `pagesReviewGuard` then re-checks against the user's rights.
  if (operation === 'create') data.reviewStatus = 'draft'

  return data
}
