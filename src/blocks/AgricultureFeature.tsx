import Image from 'next/image'
import { Buttons, Eyebrow, imageAlt, imageSrc, type BlockData } from './shared'
import { RichText } from '@/components/RichText'

type ChipGroup = { heading?: string | null; chips?: Array<{ label?: string | null }> | null }

function ChipGroups({ groups }: { groups?: ChipGroup[] | null }) {
  if (!Array.isArray(groups) || groups.length === 0) return null
  return (
    <div className="mt-6 space-y-4">
      {groups.map((group, i) => {
        const chips = (group.chips || []).filter((c) => c?.label)
        if (chips.length === 0) return null
        return (
          <div key={i}>
            {group.heading && <p className="text-caption mb-2 font-semibold uppercase tracking-[0.1em] text-text-muted">{group.heading}</p>}
            <ul className="flex flex-wrap gap-2">
              {chips.map((chip, j) => (
                <li key={j} className="rounded-full border border-border-strong bg-surface px-3 py-1 text-caption font-semibold text-text-secondary">{chip.label}</li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

export function AgricultureFeature({ data }: { data: BlockData }) {
  const image = imageSrc(data.image)
  const imageFirst = data.imagePosition === 'left'
  if (data.sectionId === 'mudarabah') {
    return (
      <section id="mudarabah" aria-labelledby="mudarabah-h" className="relative theme-surface py-(--section-y)">
        <div className="container-x grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6 lg:order-2">
            {data.eyebrow && <Eyebrow>{data.eyebrow}</Eyebrow>}
            <h2 id="mudarabah-h" className="font-display text-h2 font-normal tracking-[-0.015em] text-text">{data.heading}</h2>
            <RichText data={data.body} className="agriculture-rich-text mt-6 text-body-lg text-text-secondary" />
            <ChipGroups groups={data.chipGroups} />
            <Buttons buttons={data.buttons} />
          </div>
          <div className="lg:col-span-6 lg:order-1">
            {image ? <div className="relative aspect-[3/2] overflow-hidden rounded-sm bg-surface-sunken"><Image src={image} alt={imageAlt(data.image, data.imageAlt || data.heading)} fill className="object-cover" sizes="(min-width: 1024px) 50vw, 100vw" /></div> : <div className="relative grid aspect-[3/2] place-items-center overflow-hidden rounded-sm border border-dashed border-line-strong bg-surface-sunken p-6 text-center text-text-muted">Photography to be supplied: Enri-Farms field operations</div>}
          </div>
        </div>
      </section>
    )
  }
  return (
    <section id={data.sectionId || undefined} className="theme-surface py-(--section-y)">
      <div className={`container-x grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${imageFirst ? '' : ''}`}>
        {imageFirst && image && <div className="relative aspect-[16/9] overflow-hidden rounded-sm bg-surface-sunken lg:order-first"><Image src={image} alt={imageAlt(data.image, data.imageAlt || data.heading)} fill className="object-cover" sizes="(min-width: 1024px) 50vw, 100vw" /></div>}
        <div className={imageFirst ? 'lg:order-last' : ''}>
          {data.eyebrow && <Eyebrow>{data.eyebrow}</Eyebrow>}
          <h2 className="font-display text-h3 mt-3 font-semibold text-text">{data.heading}</h2>
          <RichText data={data.body} className="agriculture-rich-text mt-5 text-body-lg text-text-secondary" />
          <ChipGroups groups={data.chipGroups} />
          <Buttons buttons={data.buttons} />
        </div>
        {!imageFirst && image && <div className="relative aspect-[16/9] overflow-hidden rounded-sm bg-surface-sunken"><Image src={image} alt={imageAlt(data.image, data.imageAlt || data.heading)} fill className="object-cover" sizes="(min-width: 1024px) 50vw, 100vw" /></div>}
      </div>
    </section>
  )
}
