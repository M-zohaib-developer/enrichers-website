'use client'

import React from 'react'

import { groupBlocksBySection } from '@/blocks/categories'
import { BlockPreview } from '@/fields/blockPreviews'

const baseClass = 'blocks-overview'

export const BlocksOverviewClient: React.FC<{
  items: { label: string; slug: string }[]
}> = ({ items }) => {
  const groups = groupBlocksBySection(items)

  return (
    <div className={baseClass}>
      <h2 className={`${baseClass}__title`}>Blocks</h2>
      <p className={`${baseClass}__intro`}>
        {items.length} blocks you can add to any page from the <strong>Add Layout</strong> button,
        grouped by the kind of section they build.
      </p>

      {groups.map((group) => (
        <section className={`${baseClass}__section`} key={group.id}>
          <div className={`${baseClass}__section-head`}>
            <h3 className={`${baseClass}__section-title`}>{group.label}</h3>
            <span className={`${baseClass}__section-count`}>{group.items.length}</span>
          </div>
          <p className={`${baseClass}__section-note`}>{group.description}</p>

          <ul className={`${baseClass}__grid`}>
            {group.items.map((item) => (
              <li className={`${baseClass}__card`} key={item.slug}>
                <div className={`${baseClass}__preview`}>
                  <BlockPreview type={item.slug} />
                </div>
                <span className={`${baseClass}__label`}>{item.label}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
