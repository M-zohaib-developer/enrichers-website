'use client'

import { useState } from 'react'
import { Buttons, Eyebrow, type BlockData } from './shared'

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" className="mt-0.5 shrink-0 text-accent" aria-hidden="true">
      <path d="M5 12.5L10 17L19 7" />
    </svg>
  )
}

function GroupCard({ group }: { group: any }) {
  return (
    <div className="rounded-sm border border-border bg-surface p-6 md:p-8">
      <h3 className="font-display text-h4 font-semibold text-text">{group.title}</h3>
      <ul className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {(group.items ?? []).map((item: any, itemIndex: number) => (
          <li key={itemIndex} className="flex gap-3 text-body-sm text-text">
            <CheckIcon />
            <span>{typeof item === 'string' ? item : item.label}</span>
          </li>
        ))}
      </ul>
      <Buttons buttons={group.buttons} showArrow={false} />
    </div>
  )
}

export function RequirementsChecklist({ data }: { data: BlockData }) {
  const groups = Array.isArray(data.groups) ? data.groups : []
  const sectionId = data.sectionId || 'documents'
  const headingId = `${sectionId}-h`
  const asTabs = data.displayAs === 'tabs' && groups.length > 1
  const [active, setActive] = useState(0)

  return (
    <section id={sectionId} aria-labelledby={headingId} className="relative theme-surface py-(--section-y)">
      <div className="container-x">
        <div className="max-w-[760px]">
          <Eyebrow>{data.eyebrow}</Eyebrow>
          <h2 id={headingId} className="font-display text-h2 mt-3 font-normal tracking-[-0.015em] text-text">
            {data.heading}
          </h2>
        </div>

        {asTabs ? (
          <div className="mt-10">
            <div role="tablist" aria-label={data.heading} className="flex flex-wrap gap-2 border-b border-border">
              {groups.map((group: any, index: number) => {
                const selected = index === active
                return (
                  <button
                    key={index}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${sectionId}-panel-${index}`}
                    id={`${sectionId}-tab-${index}`}
                    onClick={() => setActive(index)}
                    className={`-mb-px inline-flex items-center rounded-t-sm border-b-2 px-4 py-2.5 text-button font-semibold transition-colors ${
                      selected
                        ? 'border-accent text-action'
                        : 'border-transparent text-text-muted hover:text-text'
                    }`}
                  >
                    {group.title}
                  </button>
                )
              })}
            </div>
            {groups.map((group: any, index: number) =>
              index === active ? (
                <div
                  key={index}
                  role="tabpanel"
                  id={`${sectionId}-panel-${index}`}
                  aria-labelledby={`${sectionId}-tab-${index}`}
                  className="mt-6"
                >
                  <GroupCard group={group} />
                </div>
              ) : null,
            )}
          </div>
        ) : (
          <div className={`mt-10 grid gap-6 ${groups.length > 1 ? 'lg:grid-cols-2' : ''}`}>
            {groups.map((group: any, index: number) => (
              <GroupCard key={index} group={group} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
