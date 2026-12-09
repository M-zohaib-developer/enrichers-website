/**
 * Promotes an existing account to super admin.
 *
 * This exists because of a chicken-and-egg problem: only a super admin can
 * tick the "Super admin" box, so the very first one cannot be created through
 * the admin UI. Run this once against whichever account should sit at the top,
 * then every later super admin can be made from /admin/super-admin.
 *
 *   npm run make:super-admin -- someone@example.com
 *
 * It only sets `permissions.superAdmin`; the hidden `role` is derived by the
 * Users beforeChange hook. `overrideAccess` is required — the field is
 * writable only by a super admin, and at this point there isn't one.
 */
import 'dotenv/config'

import { getPayload } from 'payload'

import config from '../src/payload.config'

const email = process.argv[2]

/**
 * Only used when the account does not exist yet. Taken from the environment
 * rather than an argument so the value does not end up in shell history or in
 * this file:
 *
 *   SUPER_ADMIN_PASSWORD='…' npm run make:super-admin -- new@example.com
 */
const password = process.env.SUPER_ADMIN_PASSWORD

const run = async () => {
  if (!email) {
    console.error('Usage: npm run make:super-admin -- <email>')
    console.error('       SUPER_ADMIN_PASSWORD=… npm run make:super-admin -- <new-email>')
    process.exit(1)
  }

  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'users',
    limit: 1,
    overrideAccess: true,
    where: { email: { equals: email } },
  })

  const existing = docs[0]

  if (!existing) {
    if (!password) {
      console.error(
        `No user found with email "${email}". To create one, set SUPER_ADMIN_PASSWORD and run again.`,
      )
      process.exit(1)
    }

    const created = await payload.create({
      collection: 'users',
      data: {
        email,
        password,
        // Every capability is implied by superAdmin (see hasPermission), but
        // they are written out so the Users form shows the account as fully
        // provisioned rather than as a row of empty checkboxes.
        permissions: {
          approvePublish: true,
          createPages: true,
          deletePages: true,
          editHeaderFooter: true,
          editPages: true,
          editSettings: true,
          manageForms: true,
          manageMedia: true,
          manageUsers: true,
          submitForApproval: true,
          superAdmin: true,
        },
        role: 'super-admin',
      },
      overrideAccess: true,
    })

    console.log(`Created ${created.email} as a super admin (role: ${created.role}).`)
    process.exit(0)
  }

  const updated = await payload.update({
    collection: 'users',
    data: {
      permissions: {
        ...(existing.permissions ?? {}),
        superAdmin: true,
      },
    },
    id: existing.id,
    overrideAccess: true,
  })

  console.log(`${updated.email} is now a super admin (role: ${updated.role}).`)
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
