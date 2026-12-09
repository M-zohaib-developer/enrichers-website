/**
 * Issue or revoke an MCP API key from the command line.
 *
 * The admin panel (AI Integrations → MCP Connections) is the normal way to do
 * this. This script exists for local testing and for recovering a connection
 * when someone cannot reach the admin panel.
 *
 *   npx tsx scripts/mcp-issue-key.ts issue <email> "<label>"
 *   npx tsx scripts/mcp-issue-key.ts list [<email>]
 *   npx tsx scripts/mcp-issue-key.ts revoke <keyId>
 *
 * The generated key is printed ONCE. It is stored hashed-indexed by Payload and
 * cannot be read back afterwards — losing it means issuing a new one.
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'
import { randomUUID } from 'node:crypto'

const [action, arg1, arg2] = process.argv.slice(2)

const run = async () => {
  const payload = await getPayload({ config })

  if (action === 'issue') {
    if (!arg1) throw new Error('Usage: issue <email> "<label>"')
    const { docs } = await payload.find({
      collection: 'users',
      limit: 1,
      overrideAccess: true,
      where: { email: { equals: arg1 } },
    })
    const user = docs[0]
    if (!user) throw new Error(`No user with email ${arg1}`)

    // Payload only derives `apiKeyIndex` from an `apiKey` it is given — it
    // does not invent one when `enableAPIKey` is set on its own (the admin
    // panel's "Generate" button is what normally supplies it). Generating it
    // here is what makes the key usable.
    const apiKey = randomUUID()

    const created = await payload.create({
      collection: 'payload-mcp-api-keys',
      data: {
        apiKey,
        enableAPIKey: true,
        label: arg2 || `${arg1} connection`,
        user: user.id,
        /**
         * The plugin defaults every capability checkbox to false, which issues
         * a key that can do nothing. A connection made here is switched on to
         * match what the MCP Connections page advertises; individual boxes can
         * be unticked per key in the admin panel afterwards.
         *
         * These still cannot exceed the owner's own Payload permissions — the
         * tools run with `overrideAccess: false` — and publishing is blocked
         * for every key by mcpWriteGuard.
         */
        footer: { find: true },
        header: { find: true },
        media: { find: true },
        pages: { create: true, find: true, update: true },
      } as never,
      // The `user` field blocks writes on create by design (a key must not be
      // mintable on someone else's behalf through the API). This script is a
      // trusted local operator action, so it overrides — which is exactly why
      // it is a script and not an endpoint.
      overrideAccess: true,
    })

    console.log(`Key id ${created.id} issued for ${arg1}.`)
    console.log(`\nAPI key (shown once, store it now):\n\n  ${apiKey}\n`)
    process.exit(0)
  }

  if (action === 'list') {
    const { docs } = await payload.find({
      collection: 'payload-mcp-api-keys',
      depth: 1,
      limit: 100,
      overrideAccess: true,
      ...(arg1 ? { where: { 'user.email': { equals: arg1 } } } : {}),
    })
    if (!docs.length) console.log('No MCP keys exist.')
    docs.forEach((d) => {
      const owner = d.user as { email?: string } | number
      console.log(
        `id ${d.id} | ${d.label ?? '(no label)'} | owner: ` +
          `${typeof owner === 'object' ? owner.email : owner} | created ${d.createdAt}`,
      )
    })
    process.exit(0)
  }

  if (action === 'revoke') {
    if (!arg1) throw new Error('Usage: revoke <keyId>')
    await payload.delete({ collection: 'payload-mcp-api-keys', id: arg1, overrideAccess: true })
    console.log(`Key ${arg1} revoked.`)
    process.exit(0)
  }

  console.error('Usage: issue <email> "<label>" | list [<email>] | revoke <keyId>')
  process.exit(1)
}

run().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
