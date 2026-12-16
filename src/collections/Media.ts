import type { CollectionConfig } from 'payload'

import { can, hiddenWithoutNav } from '@/access/permissions'
import { validateImageUpload } from '@/hooks/validateImageUpload'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: can('manageMedia'),
    update: can('manageMedia'),
    delete: can('manageMedia'),
  },
  admin: {
    useAsTitle: 'alt',
    // The gallery strip sits above Payload's list table, so you can see which
    // picture is which instead of reading filenames. It renders the same page
    // of results the table does — Payload passes it in as `data` — so search,
    // filters, sort, "Per Page" and the pager drive both halves at once.
    components: {
      beforeListTable: ['@/components/MediaGallery'],
    },
    // `filename` first on purpose: on an upload collection Payload renders that
    // cell as a thumbnail plus the name, so the table shows the picture too.
    // `url` is deliberately left out — it is the address Payload writes down
    // after storing the file, not something an editor ever types, so as a column
    // it only reads as a stray link. It is still available from the Columns
    // picker for anyone who needs to copy it.
    defaultColumns: ['filename', 'alt', 'updatedAt'],
    description: 'Images used in blocks, and PDF documents such as licences and disclosures.',
    hidden: hiddenWithoutNav('media', 'manageMedia'),
    // Browsing pictures is not browsing rows: 10 thumbnails is barely a screen,
    // and the gallery renders whatever this limit returns. 48 fills the grid
    // without pulling the whole library. The larger steps are here so someone
    // hunting for one image can widen it; Payload's default list of options
    // tops out too low to be useful for a 156-file library.
    pagination: {
      defaultLimit: 48,
      limits: [12, 24, 48, 96, 150],
    },
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Alt text / document name',
      admin: {
        description:
          'For an image, describe what it shows. For a PDF, give the document name — it is used as the link label.',
      },
    },
    // Diagnostic report written by the upload hook. Read-only — editors use it
    // to see whether a source is strong enough before publishing. Nothing here
    // changes the stored file; it only surfaces what the file is.
    {
      name: 'imageQuality',
      type: 'group',
      label: 'Image quality check',
      admin: {
        description:
          'Automatic report on the uploaded source. Resizing cannot add detail — if you see a resolution warning, replace the file with a larger original rather than scaling this one up.',
        condition: (data) => Boolean(data?.mimeType?.startsWith('image/')),
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'status', type: 'text', admin: { readOnly: true, width: '30%' } },
            { name: 'format', type: 'text', admin: { readOnly: true, width: '35%' } },
            { name: 'checkedAt', type: 'date', admin: { readOnly: true, width: '35%' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'width', type: 'number', admin: { readOnly: true, width: '25%' } },
            { name: 'height', type: 'number', admin: { readOnly: true, width: '25%' } },
            { name: 'aspectRatio', type: 'number', admin: { readOnly: true, width: '25%' } },
            { name: 'filesizeBytes', type: 'number', admin: { readOnly: true, width: '25%' } },
          ],
        },
        {
          name: 'warnings',
          type: 'array',
          admin: { readOnly: true, description: 'Issues flagged on upload. Empty means the source passed every check.' },
          fields: [
            { name: 'code', type: 'text', admin: { readOnly: true } },
            { name: 'message', type: 'textarea', admin: { readOnly: true } },
          ],
        },
      ],
    },
  ],
  hooks: {
    beforeChange: [validateImageUpload],
  },
  upload: {
    // PDFs are allowed alongside images so an editor can upload a licence or
    // disclosure document instead of pasting a link to a file hosted elsewhere.
    mimeTypes: ['image/*', 'application/pdf'],
    adminThumbnail: 'thumbnail',
    focalPoint: true,
    // Every generated size is written as WebP (not the upload's own format), so a
    // PNG/JPG upload doesn't produce large lossless variants. `withoutEnlargement`
    // stops a small source being upscaled into a bigger variant that adds bytes
    // but no detail. NOTE: adding/removing an entry here is a SCHEMA change (new
    // `sizes_*` columns) — production needs a migration, not just a code deploy.
    imageSizes: [
      { name: 'thumbnail', width: 300, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'square', width: 500, height: 500, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'small', width: 600, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'medium', width: 900, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'large', width: 1400, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 75 } } },
      { name: 'xlarge', width: 1920, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 75 } } },
      // Social cards need exact dimensions, so this one crops and is not
      // `withoutEnlargement` — a short image still has to fill the 1200x630 frame.
      { name: 'og', width: 1200, height: 630, crop: 'center', formatOptions: { format: 'webp', options: { quality: 75 } } },
    ],
  },
}
