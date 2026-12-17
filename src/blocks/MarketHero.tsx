import Image from 'next/image'
import NextLink from 'next/link'
import { ArrowRightIcon, JunctionMark } from '@/components/Icon'
import { HeroImageSlider } from './HeroImageSlider'
import { imageAlt, imageSrc, linkOk, type BlockData, type MediaValue } from './shared'

type HeroButton = {
  label?: string | null
  url?: string | null
  variant?: 'primary' | 'secondary' | null
}

/**
 * One button component for both CTAs. The variant comes from the CMS, so an
 * editor flips Primary/Secondary per button without touching code. The arrow
 * appears on primary buttons only, matching the reference.
 */
function HeroButton({ data }: { data?: HeroButton | null }) {
  // Pull the variant off BEFORE narrowing — linkOk's type guard projects to
  // { label, url } and strips every other property.
  const variant = data?.variant ?? 'primary'
  if (!linkOk(data)) return null
  const isPrimary = variant !== 'secondary'
  const base =
    'group inline-flex h-13 max-w-full items-center justify-center gap-2 rounded-sm px-7 text-[16px] font-semibold whitespace-nowrap transition-colors'
  const cls = isPrimary
    ? `${base} bg-cta text-on-cta hover:bg-cta-hover`
    : `${base} border border-border-strong text-action hover:bg-surface-sunken`
  return (
    <NextLink href={data.url} className={cls}>
      <span>{data.label}</span>
      {isPrimary ? (
        <ArrowRightIcon
          size={18}
          className="transition-transform duration-[var(--duration-fast)] group-hover:translate-x-[3px]"
        />
      ) : null}
    </NextLink>
  )
}

export function MarketHero({ data }: { data: BlockData }) {
  // `heroImages` is the newer field, but the single `heroImage` is still what
  // most pages carry, so fall back to it. Rows without a usable file are
  // dropped here rather than rendering an empty slide.
  const slides: MediaValue[] = (
    Array.isArray(data.heroImages) && data.heroImages.length > 0
      ? data.heroImages.map((row: { image?: MediaValue }) => row?.image)
      : [data.heroImage]
  ).filter((image: MediaValue) => Boolean(imageSrc(image, '', 'xlarge')))

  const heading = data.headingLineOne ? (
    <>
      <span className="block text-text">{data.headingLineOne}</span>
      {data.headingLineTwo && <span className="block text-text-link">{data.headingLineTwo}</span>}
      {data.headingLineThree && <span className="block text-text-link">{data.headingLineThree}</span>}
    </>
  ) : (
    data.heading
  )

  // One image element, reused in two places: centred inside the right-half
  // lattice panel on desktop, and stacked under the text on small screens.
  const heroMedia =
    slides.length > 1 ? (
      <HeroImageSlider
        images={slides}
        label={data.heading ?? 'Hero images'}
        intervalMs={data.heroImagesIntervalMs}
        // `contain` instead of `cover`: current sources run from 1:1 to nearly
        // 16:9 and `cover` was chopping the edges off every one of them.
        fit="contain"
      />
    ) : (
      <figure className="relative aspect-[4/3] min-h-[16rem] overflow-hidden rounded-sm bg-transparent sm:min-h-[22rem] md:min-h-[28rem] lg:aspect-[5/4] lg:min-h-[34rem]">
        <Image
          src={imageSrc(slides[0] ?? data.heroImage, '/brand/trading-floor.webp', 'xlarge')}
          alt={imageAlt(slides[0] ?? data.heroImage, 'Hero image')}
          fill
          className="object-contain"
          sizes="(min-width: 1024px) 40vw, 100vw"
          priority
          quality={90}
        />
      </figure>
    )

  return (
    <section className="relative overflow-hidden theme-surface">
      {/* Lattice SVG — right half only, desktop only. Matches the reference exactly.
          Uses the midnight token via CSS var so no hex is hardcoded here. */}
      <svg
        className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-1/2 lg:block"
        aria-hidden="true"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="hero-lat" width="34.64" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M0 0L34.64 20M0 20L34.64 0M0 0V20M17.32 0V20"
              stroke="var(--e-midnight-900)"
              strokeOpacity="0.07"
              strokeWidth=".8"
              fill="none"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-lat)" />
      </svg>
      <div className="container-x relative grid min-h-[34rem] grid-cols-[minmax(0,1fr)] items-center gap-12 py-16 md:min-h-[40rem] md:py-24 lg:min-h-[42rem] lg:grid-cols-12 lg:gap-10 lg:py-24">
        <div className="relative z-10 min-w-0 lg:col-span-5">
          {/* Junction mark + eyebrow label, inside one inline-flex row so the
              mark sits on the baseline the way the reference draws it. */}
          {data.eyebrow && (
            <p className="text-overline mb-5 inline-flex items-center gap-2 font-semibold tracking-overline text-text-muted uppercase">
              <JunctionMark size={12} className="text-accent" />
              {data.eyebrow}
            </p>
          )}
          <h1 className="font-display text-h2 max-w-[30ch] font-light tracking-[-0.02em] text-text">
            {heading}
          </h1>
          {data.body && <p className="text-body-lg mt-6 max-w-[60ch] text-text-secondary">{data.body}</p>}
          {data.showButtons !== false && (
            <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {(data.buttons?.length ? data.buttons : [data.primary, data.secondary]).map((button: any, index: number) => (
                <HeroButton key={index} data={button.blockType ? { label: button.label, url: button.url, variant: button.blockType === 'secondaryButton' ? 'secondary' : 'primary' } : button} />
              ))}
            </div>
          )}
          {/* Business verticals — a dot-separated line, not trust badges. */}
          {(data.badges ?? []).length > 0 && (
            <ul className="text-body-sm mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 font-semibold text-text-secondary">
              {(data.badges ?? []).map((badge: any, i: number) => (
                <li key={i} className="inline-flex items-center gap-3">
                  {i > 0 && (
                    <span aria-hidden="true" className="text-text-muted">
                      ·
                    </span>
                  )}
                  {badge?.label}
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* Mobile/tablet: the image stacks under the text. */}
        <div className="min-w-0 lg:hidden">{heroMedia}</div>
      </div>

      {/* Desktop: the image is centred inside the right-half band — the same
          `right-0 w-1/2` region as the lattice SVG — so it sits dead-centre of
          the blue panel with equal space on both sides. */}
      <div className="absolute inset-y-0 right-0 hidden w-1/2 items-center justify-center px-12 lg:flex">
        <div className="w-full max-w-[680px]">{heroMedia}</div>
      </div>
    </section>
  )
}
