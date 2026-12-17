import type { GlobalConfig } from 'payload'

import { can, hiddenWithoutNav, settingsTabVisible } from '@/access/permissions'
import { revalidateSettings } from './hooks/revalidateSettings'

/**
 * Each tab carries an `id` and an `admin.condition`. Payload keys tab
 * visibility off `tab.id` in form state (not off a field path), so a tab
 * without an `id` can never be hidden — see addFieldStatePromise's `tab`
 * branch. The condition receives the logged-in user, which is how a super
 * admin's per-user tab list (users.allowedSettingsTabs) takes effect.
 *
 * The ids here must match SETTINGS_TABS in src/access/permissions.ts — that
 * list is what the Super admin page draws its checkboxes from.
 */

/**
 * Site-wide settings — shows as a "Settings" entry in the admin Globals group.
 *
 * Currently holds the floating WhatsApp button config: a toggle, the chat link,
 * and a tooltip. The frontend `WhatsAppFloat` component reads this global and
 * renders the button when enabled.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Settings',
  access: {
    read: () => true,
    // Only users with the "Edit site settings" permission may change these —
    // previously any logged-in user could.
    update: can('editSettings'),
  },
  admin: {
    // Own sidebar heading "Settings" (separate from the "Globals" group that
    // holds Header/Footer), matching how Collections/Globals are grouped.
    group: 'Settings',
    description: 'Site-wide settings, such as the floating WhatsApp button.',
    hidden: hiddenWithoutNav('settings', 'editSettings'),
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          id: 'tab-whatsapp',
          admin: { condition: settingsTabVisible('whatsapp') },
          label: 'WhatsApp button',
          description: 'A floating WhatsApp button in the bottom-right corner of every page.',
          fields: [
            {
              name: 'whatsappEnabled',
              type: 'checkbox',
              label: 'Show the floating WhatsApp button',
              defaultValue: true,
            },
            {
              name: 'whatsappUrl',
              type: 'text',
              label: 'WhatsApp chat link',
              defaultValue: 'https://api.whatsapp.com/send?phone=9242111111333',
              admin: {
                description: 'Opened when a visitor clicks the button. Use a wa.me or api.whatsapp.com link.',
                condition: (data) => data?.whatsappEnabled !== false,
              },
            },
            {
              name: 'whatsappTooltip',
              type: 'text',
              label: 'Tooltip (optional)',
              defaultValue: 'Chat with us on WhatsApp',
              admin: {
                condition: (data) => data?.whatsappEnabled !== false,
              },
            },
          ],
        },
        {
          id: 'tab-email',
          admin: { condition: settingsTabVisible('email') },
          label: 'Email (SMTP)',
          description:
            'SMTP credentials used to email form enquiries. Entered here, not in .env. The host/username/password are only readable by logged-in admins — they are never exposed on the public API.',
          fields: [
            {
              name: 'smtpEnabled',
              type: 'checkbox',
              label: 'Email form enquiries',
              defaultValue: false,
              admin: { description: 'Turn on once the SMTP details below are filled in.' },
            },
            {
              name: 'reviewNotifyOverrideTo',
              type: 'text',
              label: 'Send page-review notifications to (optional override)',
              admin: {
                description:
                  'Leave blank to notify every admin when an editor submits a page. Fill in to send review emails to a single address instead (e.g. editor-queue@enrichers.com.pk).',
                condition: (data) => Boolean(data?.smtpEnabled),
              },
            },
            {
              name: 'fromName',
              type: 'text',
              label: 'From name',
              defaultValue: 'Enrichers Investment Group',
              admin: { condition: (data) => Boolean(data?.smtpEnabled) },
            },
            {
              name: 'fromAddress',
              type: 'text',
              label: 'From address',
              defaultValue: 'connect@enrichers.com.pk',
              admin: {
                description: 'Must be an address your SMTP server is allowed to send as.',
                condition: (data) => Boolean(data?.smtpEnabled),
              },
            },
            {
              name: 'smtpHost',
              type: 'text',
              label: 'SMTP host',
              access: { read: ({ req }) => Boolean(req?.user) },
              admin: {
                description: 'e.g. mail.enrichers.com.pk',
                condition: (data) => Boolean(data?.smtpEnabled),
              },
            },
            {
              name: 'smtpPort',
              type: 'number',
              label: 'SMTP port',
              defaultValue: 587,
              access: { read: ({ req }) => Boolean(req?.user) },
              admin: {
                description: '587 for STARTTLS, or 465 for SSL.',
                condition: (data) => Boolean(data?.smtpEnabled),
              },
            },
            {
              name: 'smtpSecure',
              type: 'checkbox',
              label: 'Use SSL (port 465)',
              defaultValue: false,
              access: { read: ({ req }) => Boolean(req?.user) },
              admin: {
                description: 'Leave off for port 587 (STARTTLS); turn on for port 465.',
                condition: (data) => Boolean(data?.smtpEnabled),
              },
            },
            {
              name: 'smtpUser',
              type: 'text',
              label: 'SMTP username',
              access: { read: ({ req }) => Boolean(req?.user) },
              admin: { condition: (data) => Boolean(data?.smtpEnabled) },
            },
            {
              name: 'smtpPass',
              type: 'text',
              label: 'SMTP password',
              access: { read: ({ req }) => Boolean(req?.user) },
              admin: {
                description: 'Stored in the database. Use a mail app-password where possible.',
                condition: (data) => Boolean(data?.smtpEnabled),
              },
            },
          ],
        },
        {
          id: 'tab-identity',
          admin: { condition: settingsTabVisible('identity') },
          label: 'Site Identity',
          description:
            'Controls the browser-tab title and social-share defaults across the whole site. These replace the hardcoded constants — an editor can update them without a code change.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'siteTitle',
                  type: 'text',
                  label: 'Site title',
                  defaultValue: 'Enrichers Investment Group (EIG)',
                  admin: {
                    width: '70%',
                    description:
                      'Shown on its own in the browser tab for the home page. Appended to every other page title separated by the character below.',
                  },
                },
                {
                  name: 'titleSeparator',
                  type: 'text',
                  label: 'Title separator',
                  defaultValue: '-',
                  admin: {
                    width: '30%',
                    description: 'Sits between the page name and the site title, e.g. "About - Site".',
                  },
                },
              ],
            },
            {
              name: 'siteName',
              type: 'text',
              label: 'Site name (og:site_name)',
              defaultValue: 'Enrichers',
              admin: {
                description:
                  'Short brand name shown when a link is shared on social. Usually just "Enrichers" rather than the full legal name.',
              },
            },
            {
              name: 'alternateName',
              type: 'text',
              label: 'Short name / abbreviation',
              admin: {
                description:
                  'The abbreviation people also search for, e.g. "EIG". Published as Organization.alternateName in structured data so Google can tie both forms to the same company.',
              },
            },
            {
              name: 'siteDescription',
              type: 'textarea',
              label: 'Default meta description',
              admin: {
                description:
                  'Fallback preview text for pages that have no SEO description of their own. Used as the site-wide og:description default.',
              },
            },
            {
              name: 'favicon',
              type: 'upload',
              relationTo: 'media',
              label: 'Favicon',
              admin: {
                description:
                  'The icon in the browser tab. A square PNG or ICO of at least 192×192 works best. Leave empty to fall back to /public/favicon.ico.',
              },
            },
            {
              name: 'organizationLogo',
              type: 'upload',
              relationTo: 'media',
              label: 'Organization logo (search results)',
              admin: {
                description:
                  'The logo Google may show in the knowledge panel. Google requires at least 112×112 — a square 512×512 PNG is ideal. Leave empty to fall back to the favicon.',
              },
            },
          ],
        },
        {
          id: 'tab-seo',
          admin: { condition: settingsTabVisible('seo') },
          label: 'SEO & Analytics',
          description:
            'Tracking and search-engine verification IDs. Unlike the SMTP and YouTube keys, these are NOT secret — every one of them is printed into the public page HTML by design, which is how Google and Bing read them. Filling a field here overrides the matching NEXT_PUBLIC_* variable in .env, so the IDs can be changed without a redeploy.',
          fields: [
            {
              name: 'gaMeasurementId',
              type: 'text',
              label: 'Google Analytics 4 measurement ID',
              admin: {
                placeholder: 'G-XXXXXXXXXX',
                description:
                  'From analytics.google.com → Admin → Data streams → your web stream. Starts with "G-". Leave blank if GA4 is managed inside Google Tag Manager instead — setting both double-counts every visit.',
              },
            },
            {
              name: 'gtmId',
              type: 'text',
              label: 'Google Tag Manager container ID',
              admin: {
                placeholder: 'GTM-XXXXXXX',
                description:
                  'From tagmanager.google.com → Workspace, top-right of the page. Starts with "GTM-".',
              },
            },
            {
              name: 'googleSiteVerification',
              type: 'text',
              label: 'Google Search Console verification token',
              admin: {
                description:
                  'From search.google.com/search-console → Add property → HTML tag. Paste only the content value, not the whole <meta> tag. Once Search Console says "verified" this must stay in place — removing it un-verifies the site.',
              },
            },
            {
              name: 'bingSiteVerification',
              type: 'text',
              label: 'Bing Webmaster Tools verification token',
              admin: {
                description:
                  'From bing.com/webmasters → Add site → XML meta tag option. Paste only the content value. Published as msvalidate.01.',
              },
            },
          ],
        },
        {
          id: 'tab-youtube',
          admin: { condition: settingsTabVisible('youtube') },
          label: 'YouTube',
          description:
            'YouTube Data API v3 credentials for the Video Gallery block. The API key is only readable by logged-in admins — it is never exposed on the public API or in frontend JavaScript.',
          fields: [
            {
              name: 'youtubeEnabled',
              type: 'checkbox',
              label: 'Enable YouTube sync',
              defaultValue: false,
              admin: {
                description:
                  'Turn on once the API key below is filled in. Video Gallery blocks set to "Using YouTube API" will then auto-fetch all channel videos.',
              },
            },
            {
              name: 'youtubeChannelId',
              type: 'text',
              label: 'YouTube Channel ID',
              defaultValue: 'UC6sWRZs7xmIFmfldEZ_JB5Q',
              admin: {
                description:
                  'The channel ID starting with UC. For @enrichersinvestmentgroup this is UC6sWRZs7xmIFmfldEZ_JB5Q.',
                condition: (data) => Boolean(data?.youtubeEnabled),
              },
            },
            {
              name: 'youtubeCacheMinutes',
              type: 'number',
              label: 'Cache duration (minutes)',
              defaultValue: 1440,
              admin: {
                description:
                  'How long fetched videos are cached before the server re-syncs. 1440 = 24 hours. New uploads appear automatically after this window.',
                condition: (data) => Boolean(data?.youtubeEnabled),
              },
            },
            {
              name: 'youtubeApiKey',
              type: 'text',
              label: 'YouTube API key',
              access: { read: ({ req }) => Boolean(req?.user) },
              admin: {
                description:
                  'Create a key at console.cloud.google.com → enable "YouTube Data API v3" → Credentials → API key. Restrict the key to YouTube Data API v3. Stored in the database, admin-only.',
                condition: (data) => Boolean(data?.youtubeEnabled),
                components: {
                  afterInput: ['@/components/admin/YouTubeHelp#YouTubeHelp'],
                },
              },
            },
          ],
        },
        {
          id: 'tab-popups',
          admin: { condition: settingsTabVisible('popups') },
          label: 'Pop-ups',
          description:
            'Two timed pop-ups: a newsletter sign-up and an investment-enquiry form. Each one shows a form you build in the Forms collection, after a delay you set here. Submissions land in Form Submissions (and are emailed) exactly like any other form.',
          fields: [
            {
              name: 'popupsShowOnAllPages',
              type: 'checkbox',
              label: 'Show pop-ups on all pages',
              defaultValue: false,
              admin: {
                description:
                  'Off (default): the pop-ups appear only on the home page. On: they appear on every page of the site.',
              },
            },
            {
              name: 'newsletterPopup',
              type: 'group',
              label: 'Newsletter pop-up',
              fields: popupGroupFields({
                defaultHeading: 'Stay Ahead of the Market.',
                defaultBody:
                  'Get the latest market insights, investment research, financial news and updates delivered straight to your inbox.',
                defaultConsent:
                  'By subscribing, you agree to receive email communications from Enrichers Investment Group. You can unsubscribe at any time.',
                defaultDelay: 5,
              }),
            },
            {
              name: 'enquiryPopup',
              type: 'group',
              label: 'Enquiry pop-up',
              fields: popupGroupFields({
                defaultHeading: "Let's Talk About Your Investment Goals.",
                defaultBody:
                  'Interested in exploring investment opportunities? Share your details and our representative will get in touch.',
                defaultConsent:
                  'By submitting, you agree to be contacted by an Enrichers representative regarding your enquiry.',
                defaultDelay: 30,
              }),
            },
          ],
        },
      ],
    },
  ],
  hooks: {
    afterChange: [revalidateSettings],
  },
}

/**
 * The fields shared by both pop-ups. The editor picks an existing form from the
 * Forms collection and sets the delay; everything else has a sensible default
 * so a pop-up works the moment it is switched on.
 */
function popupGroupFields({
  defaultHeading,
  defaultBody,
  defaultConsent,
  defaultDelay,
}: {
  defaultHeading: string
  defaultBody: string
  defaultConsent: string
  defaultDelay: number
}): GlobalConfig['fields'] {
  return [
    {
      name: 'enabled',
      type: 'checkbox',
      label: 'Show this pop-up',
      defaultValue: false,
      admin: { description: 'Turn on once a form is selected below.' },
    },
    {
      name: 'form',
      type: 'relationship',
      relationTo: 'forms',
      label: 'Form to show',
      admin: {
        description:
          'Pick a form you built in the Forms collection. Its fields render inside the pop-up and submissions are saved to Form Submissions.',
        condition: (data, siblingData) => Boolean(siblingData?.enabled),
      },
    },
    {
      name: 'delaySeconds',
      type: 'number',
      label: 'Show after (seconds)',
      defaultValue: defaultDelay,
      min: 0,
      admin: {
        description: 'How long a visitor is on the site before the pop-up appears. 0 shows it immediately.',
        condition: (data, siblingData) => Boolean(siblingData?.enabled),
      },
    },
    {
      name: 'frequency',
      type: 'select',
      label: 'How often to show',
      defaultValue: 'once',
      options: [
        { label: 'Once per visitor (remembered forever)', value: 'once' },
        { label: 'Once per browsing session', value: 'session' },
        { label: 'Every page load', value: 'always' },
      ],
      admin: {
        description:
          'How a plain close behaves. "Once per browsing session" hides it until the browser is closed (it returns on a future visit); "Once per visitor" hides it for a year; "Every page load" keeps showing it after a close. Either way, submitting the form or ticking "Don\'t show this again" always hides it permanently. Saved in a cookie.',
        condition: (data, siblingData) => Boolean(siblingData?.enabled),
      },
    },
    {
      name: 'eyebrow',
      type: 'text',
      label: 'Small label (above the heading)',
      defaultValue: 'ENRICHERS INVESTMENT GROUP',
      admin: { condition: (data, siblingData) => Boolean(siblingData?.enabled) },
    },
    {
      name: 'heading',
      type: 'text',
      label: 'Heading',
      defaultValue: defaultHeading,
      admin: { condition: (data, siblingData) => Boolean(siblingData?.enabled) },
    },
    {
      name: 'body',
      type: 'textarea',
      label: 'Sub-text',
      defaultValue: defaultBody,
      admin: { condition: (data, siblingData) => Boolean(siblingData?.enabled) },
    },
    {
      name: 'consentText',
      type: 'textarea',
      label: 'Consent line (below the button)',
      defaultValue: defaultConsent,
      admin: { condition: (data, siblingData) => Boolean(siblingData?.enabled) },
    },
    {
      name: 'dismissLabel',
      type: 'text',
      label: 'Dismiss link text',
      defaultValue: 'Maybe Later',
      admin: { condition: (data, siblingData) => Boolean(siblingData?.enabled) },
    },
  ]
}
