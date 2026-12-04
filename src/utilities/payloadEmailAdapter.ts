import nodemailer from 'nodemailer'
import type { EmailAdapter } from 'payload'

/**
 * Payload email adapter that reads SMTP credentials from the site-settings
 * global on every send, so changes in Admin → Settings → Email take effect
 * immediately without a server restart.
 *
 * Used for system emails (password reset, user invite) — the same SMTP
 * configuration that form notifications use, with no duplicate settings.
 *
 * Silently skips when SMTP is disabled or the host is blank, matching the
 * behaviour of sendFormNotification.
 */
export const dbSmtpAdapter: EmailAdapter = ({ payload }) => ({
  name: 'db-smtp',
  // Static fallbacks shown at startup only — actual values come from DB at send time.
  defaultFromAddress: 'noreply@enrichers.com.pk',
  defaultFromName: 'Enrichers Investment Group',

  sendEmail: async (message) => {
    let settings: any
    try {
      settings = await payload.findGlobal({
        slug: 'site-settings',
        depth: 0,
        overrideAccess: true,
      })
    } catch (err) {
      payload.logger.warn(`System email skipped — could not read site settings: ${err instanceof Error ? err.message : String(err)}`)
      return
    }

    if (!settings?.smtpEnabled || !settings?.smtpHost) {
      payload.logger.info('System email skipped — SMTP not enabled in Settings → Email.')
      return
    }

    const port = Number(settings.smtpPort ?? 587)
    const fromName = settings.fromName || 'Enrichers Investment Group'
    const authUser = settings.smtpUser || settings.fromAddress || 'noreply@enrichers.com.pk'
    const fromAddress = settings.fromAddress || authUser
    const fromDomain = fromAddress.split('@')[1] ?? ''
    const fromHeader =
      fromDomain === 'enrichers.com.pk'
        ? `"${fromName}" <${fromAddress}>`
        : fromAddress

    const transport = nodemailer.createTransport({
      host: settings.smtpHost,
      port,
      secure: settings.smtpSecure ?? port === 465,
      auth: settings.smtpUser ? { user: settings.smtpUser, pass: settings.smtpPass } : undefined,
    })

    try {
      // Put `from` AFTER spreading message: Payload passes its own static
      // `from` (built from defaultFromName/defaultFromAddress) in the message
      // object. We must override it with the DB-fetched address so the email
      // actually comes from the configured sender, not the static fallback.
      return await transport.sendMail({
        ...message,
        from: fromHeader,
      })
    } catch (err) {
      payload.logger.error(`System email failed: ${err instanceof Error ? err.message : String(err)}`)
      throw err
    }
  },
})
