import type { Form as PayloadForm } from '@payloadcms/plugin-form-builder/types'
import type { GlobalSlug } from 'payload'

import { getCachedGlobal } from '@/utilities/getGlobals'
import { SitePopupsClient, type PopupConfig } from './Component.client'

type PopupGroup = {
  enabled?: boolean | null
  form?: PayloadForm | number | null
  delaySeconds?: number | null
  frequency?: PopupConfig['frequency'] | null
  eyebrow?: string | null
  heading?: string | null
  body?: string | null
  consentText?: string | null
  dismissLabel?: string | null
}

type SettingsShape = {
  newsletterPopup?: PopupGroup | null
  enquiryPopup?: PopupGroup | null
  popupsShowOnAllPages?: boolean | null
}

/** Build a client-ready config only when the pop-up is enabled AND its form is populated. */
function toConfig(key: PopupConfig['key'], group?: PopupGroup | null): PopupConfig | null {
  if (!group?.enabled) return null
  const form = group.form
  if (!form || typeof form !== 'object' || !Array.isArray((form as PayloadForm).fields)) return null
  return {
    key,
    form: form as PayloadForm,
    delaySeconds: typeof group.delaySeconds === 'number' ? group.delaySeconds : 0,
    frequency: group.frequency || 'once',
    eyebrow: group.eyebrow,
    heading: group.heading,
    body: group.body,
    consentText: group.consentText,
    dismissLabel: group.dismissLabel,
  }
}

/**
 * Timed newsletter + enquiry pop-ups, controlled from Settings → Pop-ups. Reads
 * the site-settings global at depth 1 so the chosen form (and its fields) is
 * populated, then hands the enabled pop-ups to the client timer/modal.
 */
export async function SitePopups() {
  let settings: SettingsShape = {}
  try {
    settings = (await getCachedGlobal('site-settings' as GlobalSlug, 1)()) as SettingsShape
  } catch {
    return null
  }

  const popups = [
    toConfig('newsletter', settings.newsletterPopup),
    toConfig('enquiry', settings.enquiryPopup),
  ].filter(Boolean) as PopupConfig[]

  if (popups.length === 0) return null
  return <SitePopupsClient popups={popups} showOnAllPages={Boolean(settings.popupsShowOnAllPages)} />
}
