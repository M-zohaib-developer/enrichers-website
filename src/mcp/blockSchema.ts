/**
 * Block introspection for the MCP tools.
 *
 * Everything here is read from the real `HomeBlocks` array that the Pages
 * collection uses, so an AI client can never be told about a block or a field
 * that does not exist. Nothing is hard-coded: add a block to src/blocks/home.ts
 * and it shows up here with no change to this file.
 */
import type { Block, Field } from 'payload'

import { HomeBlocks } from '@/blocks/home'

export type McpFieldInfo = {
  /** Nested fields for array / group / blocks fields. */
  fields?: McpFieldInfo[]
  label?: string
  name: string
  /** Allowed values for a select or radio field. */
  options?: string[]
  required: boolean
  /** The Payload field type, e.g. text, textarea, upload, array. */
  type: string
  /** For upload/relationship fields: which collection the id must come from. */
  relationTo?: string
}

export type McpBlockInfo = {
  fields: McpFieldInfo[]
  /** The human label shown in the admin's Add Layout picker. */
  label: string
  /** The exact value that must go in `blockType`. */
  slug: string
}

const labelToString = (label: unknown, fallback: string): string => {
  if (typeof label === 'string') return label
  if (label && typeof label === 'object' && 'en' in label) {
    const en = (label as { en?: unknown }).en
    if (typeof en === 'string') return en
  }
  return fallback
}

const humanise = (slug: string): string =>
  slug.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())

/**
 * Presentational field types carry no data, so an AI client has no use for
 * them and listing them only invites invalid payloads.
 */
const LAYOUT_ONLY = new Set(['collapsible', 'row', 'tabs', 'ui'])

const describeField = (field: Field): McpFieldInfo[] => {
  // Row/collapsible wrappers hold real fields one level down; flatten them so
  // the shape matches the JSON the client actually has to send.
  if (field.type === 'row' || field.type === 'collapsible') {
    return field.fields.flatMap(describeField)
  }
  if (field.type === 'tabs') {
    return field.tabs.flatMap((tab) =>
      'name' in tab && tab.name
        ? [
            {
              fields: tab.fields.flatMap(describeField),
              name: tab.name,
              required: false,
              type: 'group',
            },
          ]
        : tab.fields.flatMap(describeField),
    )
  }
  if (LAYOUT_ONLY.has(field.type) || !('name' in field) || !field.name) return []

  const info: McpFieldInfo = {
    label: labelToString((field as { label?: unknown }).label, humanise(field.name)),
    name: field.name,
    required: Boolean((field as { required?: boolean }).required),
    type: field.type,
  }

  if (field.type === 'select' || field.type === 'radio') {
    info.options = field.options.map((o) => (typeof o === 'string' ? o : o.value))
  }

  if (field.type === 'upload' || field.type === 'relationship') {
    const rel = field.relationTo
    info.relationTo = Array.isArray(rel) ? rel.join(' | ') : String(rel)
  }

  if ((field.type === 'array' || field.type === 'group') && Array.isArray(field.fields)) {
    info.fields = field.fields.flatMap(describeField)
  }

  if (field.type === 'blocks') {
    info.fields = field.blocks.flatMap((b) =>
      typeof b === 'string'
        ? []
        : [{ fields: b.fields.flatMap(describeField), name: b.slug, required: false, type: 'block' }],
    )
  }

  return [info]
}

export const describeBlock = (block: Block): McpBlockInfo => ({
  fields: block.fields.flatMap(describeField),
  label: labelToString(block.labels?.singular, humanise(block.slug)),
  slug: block.slug,
})

/** Every layout block registered on the Pages collection, alphabetically. */
export const listBlocks = (): McpBlockInfo[] =>
  (HomeBlocks as Block[]).map(describeBlock).sort((a, b) => a.slug.localeCompare(b.slug))

/** The set of valid `blockType` values, used to reject invented block names. */
export const validBlockSlugs = (): Set<string> =>
  new Set((HomeBlocks as Block[]).map((b) => b.slug))

export const findBlock = (slug: string): McpBlockInfo | undefined => {
  const block = (HomeBlocks as Block[]).find((b) => b.slug === slug)
  return block ? describeBlock(block) : undefined
}
