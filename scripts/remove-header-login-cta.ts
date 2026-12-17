/**
 * Client change (DB-side): remove the "Login" button from the header.
 *
 * The header's loginCta group drives the ghost "Login" pill (left of Open
 * Account). The component shows it only when the link has BOTH a label and a
 * url (usable()), so clearing just the label hides the button on every
 * breakpoint — desktop bar and mobile drawer alike. The url is left intact
 * because the link field validates that a url (or file) is present; the field
 * stays in the schema so an editor can restore the button by re-entering a
 * label. No component code changes.
 *
 * Idempotent. Run with push disabled so a fresh getPayload does not try to
 * sync schema:
 *
 *   NODE_ENV=production npx tsx scripts/remove-header-login-cta.ts
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config })

  const header: any = await payload.findGlobal({ slug: 'header', depth: 0 })
  const current = header?.loginCta?.link
  if (current?.label || current?.url) {
    payload.logger.info(`Header login CTA before: label="${current?.label ?? ''}" url="${current?.url ?? ''}"`)
  } else {
    payload.logger.info('Header login CTA already empty — nothing to do')
  }

  // Clear only the label — the url stays so link validation passes, and a
  // blank label is what usable() treats as "hidden".
  await payload.updateGlobal({
    slug: 'header',
    data: { loginCta: { link: { label: null, url: current?.url || '/login/' } } } as never,
    // Standalone script has no Next request store; the afterChange revalidate
    // hook would throw. Skip it here and bust global_header separately.
    context: { skipRevalidate: true },
  })

  payload.logger.info('Header: cleared the Login CTA (button removed). Revalidate global_header to refresh.')
  process.exit(0)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
