import Image from 'next/image'
import { bandClass, Buttons, Eyebrow, imageAlt, imageSrc, type BlockData } from './shared'

type Chip = { label?: string | null }

// A labelled row of pill chips — same treatment as agricultureFeature, so the
// Features/Nearby lists look consistent across the site.
function ChipRow({ heading, chips }: { heading: string; chips?: Chip[] | null }) {
  const items = (chips || []).filter((c) => c?.label)
  if (items.length === 0) return null
  return (
    <div className="mt-5">
      <p className="text-caption mb-2 font-semibold uppercase tracking-[0.1em] text-text-muted">{heading}</p>
      <ul className="flex flex-wrap gap-2">
        {items.map((chip, i) => (
          <li key={i} className="rounded-full border border-border-strong bg-surface px-3 py-1 text-caption font-semibold text-text-secondary">{chip.label}</li>
        ))}
      </ul>
    </div>
  )
}

export function SkarduHotelFeature({ data }: { data: BlockData }) {
  return (
    <section id={data.sectionId || undefined} className={`${bandClass(data.background)} py-(--section-y)`}>
      <div className="container-x">
        {/* One card, one link. The border and background belong to the card,
            not to container-x, and the two halves sit flush with no gap —
            padding lives on the text column so the image reaches the edge. */}
        <div className="group grid overflow-hidden rounded-sm border border-border bg-surface md:grid-cols-2">
          {/* Two looks, chosen per page by the `imageFillHeight` toggle:
              • default — the photo keeps its own 4:3/5:4 shape, centered, so it
                never becomes a tall over-cropped strip; the sunken frame shows
                as a slim band above/below when the text side is taller.
              • fill — the photo covers the full card height (cropped to fit).
                On mobile it still falls back to 4:3 so it has a height to
                render against (the column isn't matched to the text there). */}
          <figure
            className={`relative overflow-hidden bg-surface-sunken ${
              data.imageFillHeight ? 'md:h-full' : 'flex items-center'
            }`}
          >
            <Image
              src={imageSrc(data.image, '/brand/skardu-hotel.webp')}
              alt={imageAlt(data.image, 'Skardu Riverside Hotel')}
              width={1200}
              height={900}
              className={
                data.imageFillHeight
                  ? 'aspect-[4/3] w-full object-cover md:aspect-auto md:h-full'
                  : 'aspect-[4/3] w-full object-cover md:aspect-[5/4]'
              }
              sizes="(min-width: 768px) 50vw, 100vw"
            />
            {data.imageCaption ? (
              <figcaption className="text-caption absolute right-0 bottom-0 left-0 z-[1] bg-surface-inverse/75 px-3 py-1.5 text-white">
                {data.imageCaption}
              </figcaption>
            ) : null}
          </figure>

          <div className="flex flex-col p-6 md:p-10">
            <Eyebrow>{data.eyebrow}</Eyebrow>
            <h2 className="font-display text-h2 mt-4 text-text underline-offset-4 group-hover:underline">
              {data.heading}
            </h2>
            <p className="mt-4 text-text-secondary">{data.body}</p>
            {data.status ? (
              <p className="text-caption mt-4 inline-flex w-fit items-center gap-2 rounded-sm bg-surface-sunken px-3 py-1 font-semibold text-text-secondary">
                Status: {data.status}
              </p>
            ) : null}
            <ChipRow heading="Features" chips={data.features} />
            <ChipRow heading="Nearby" chips={data.nearby} />
            {data.designPartner ? (
              <p className="text-caption mt-5 text-text-muted">
                <span className="font-semibold text-text-secondary">Design partner: </span>
                {data.designPartner}
              </p>
            ) : null}
            {/* mt-auto pins the stats to the bottom of the taller column. */}
            <dl className="mt-auto grid grid-cols-2 gap-4 pt-8">
              {(data.facts ?? []).map((fact: any, i: number) => (
                <div key={i}>
                  <dd className="font-display text-h3 font-light text-text">{fact.value}</dd>
                  <dt className="text-caption text-text-muted">{fact.label}</dt>
                </div>
              ))}
            </dl>
            <Buttons buttons={data.buttons} fallback={[data.button]} />
          </div>
        </div>
      </div>
    </section>
  )
}
