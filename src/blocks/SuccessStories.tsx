import Image from 'next/image'
import { Buttons, Eyebrow, imageSrc, imageAlt, type BlockData } from './shared'
import { DragMarquee } from '@/components/DragMarquee'

function QuoteMark() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" className="text-accent" aria-hidden="true">
      <path d="M9.5 6C6.5 7.3 5 9.8 5 13.5V18h5v-5H7.8c0-2 .9-3.4 2.7-4.2L9.5 6Zm9 0c-3 1.3-4.5 3.8-4.5 7.5V18h5v-5h-2.2c0-2 .9-3.4 2.7-4.2L18.5 6Z" />
    </svg>
  )
}

export function SuccessStories({ data }: { data: BlockData }) {
  const testimonials = Array.isArray(data.testimonials) ? data.testimonials : []
  const images = Array.isArray(data.images) ? data.images : []
  const sectionId = data.sectionId || 'success-stories'
  const headingId = `${sectionId}-h`
  const themeClass = data.background === 'sunken' ? 'theme-sunken' : 'theme-surface'
  // More than 4 images scroll as an interactive strip; up to 4 stay a tidy
  // static grid (4 fills one row of the 4-column grid exactly).
  const imagesScroll = images.length > 4

  return (
    <section id={sectionId} aria-labelledby={headingId} className={`relative ${themeClass} py-(--section-y)`}>
      <div className="container-x">
        <div className="max-w-measure">
          <Eyebrow>{data.eyebrow}</Eyebrow>
          <h2 id={headingId} className="font-display text-h2 mt-3 text-text">
            {data.heading}
          </h2>
          {data.intro ? <p className="text-body-lg mt-4 text-text-secondary">{data.intro}</p> : null}
        </div>

        {testimonials.length > 0 && (
          <DragMarquee ariaLabel="Client testimonials — auto-scrolls, hover to pause, drag to move" className="mt-10">
            {[...testimonials, ...testimonials].map((t: any, i: number) => (
              <div key={i} aria-hidden={i >= testimonials.length} className="w-80 shrink-0 pr-6 md:w-96">
                <figure className="flex h-full flex-col rounded-sm border border-border bg-surface p-6 md:p-8">
                  <QuoteMark />
                  <blockquote className="text-body-lg mt-4 text-text">{t.quote}</blockquote>
                  {(t.name || t.role) && (
                    <figcaption className="mt-6 border-t border-border-subtle pt-4">
                      {t.name ? <span className="block font-display text-h5 font-semibold text-text">{t.name}</span> : null}
                      {t.role ? <span className="text-body-sm mt-0.5 block text-text-muted">{t.role}</span> : null}
                    </figcaption>
                  )}
                </figure>
              </div>
            ))}
          </DragMarquee>
        )}

        {images.length > 0 &&
          (imagesScroll ? (
            <DragMarquee
              ariaLabel="Client-meeting photographs — auto-scrolls, hover to pause, drag to move"
              className="mt-10"
              speed={0.6}
            >
              {[...images, ...images].map((item: any, i: number) => {
                const src = imageSrc(item.image)
                if (!src) return null
                return (
                  <figure
                    key={i}
                    aria-hidden={i >= images.length}
                    className="relative aspect-[4/3] w-72 shrink-0 overflow-hidden rounded-sm bg-surface-sunken md:w-80 [&:not(:last-child)]:mr-4"
                  >
                    <Image
                      src={src}
                      alt={imageAlt(item.image, item.alt || data.heading)}
                      fill
                      draggable={false}
                      className="pointer-events-none object-cover"
                      sizes="(min-width: 768px) 320px, 288px"
                    />
                    {item.caption ? (
                      <figcaption className="absolute inset-x-0 bottom-0 bg-overlay px-3 py-2 text-caption text-text-inverse">
                        {item.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                )
              })}
            </DragMarquee>
          ) : (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {images.map((item: any, i: number) => {
                const src = imageSrc(item.image)
                if (!src) return null
                return (
                  <figure key={i} className="relative aspect-[4/3] overflow-hidden rounded-sm bg-surface-sunken">
                    <Image
                      src={src}
                      alt={imageAlt(item.image, item.alt || data.heading)}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    />
                    {item.caption ? (
                      <figcaption className="absolute inset-x-0 bottom-0 bg-overlay px-3 py-2 text-caption text-text-inverse">
                        {item.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                )
              })}
            </div>
          ))}

        <Buttons buttons={data.buttons} />
      </div>
    </section>
  )
}
