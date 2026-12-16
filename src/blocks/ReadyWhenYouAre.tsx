import { Buttons, type BlockData } from './shared'

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}

function Offices({ offices, inverse = false }: { offices: any[]; inverse?: boolean }) {
  const valid = (offices ?? []).filter((o) => o?.label && o?.mapUrl)
  if (valid.length === 0) return null
  const tone = inverse ? 'text-chrome-strong hover:text-chrome-cta' : 'text-action hover:text-action-hover'
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
      {valid.map((o: any, i: number) => (
        <a
          key={i}
          href={o.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 text-button font-semibold underline-offset-4 hover:underline ${tone}`}
        >
          <PinIcon />
          {o.label}
        </a>
      ))}
    </div>
  )
}

export function ReadyWhenYouAre({ data }: { data: BlockData }) {
  if (data.variant === 'compact') return (
    <section className="relative theme-sunken py-[calc(var(--section-y)*0.5)]">
      <div className="container-x flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-display text-h3 font-semibold text-text">{data.heading}</h2>
          <p className="text-body-lg mt-2 text-text-secondary">{data.body}</p>
          <Offices offices={data.offices} />
        </div>
        <Buttons buttons={data.buttons} fallback={[]} />
      </div>
    </section>
  )
  return (
    /* The dark treatment is a rounded card inside a normal light section, not
       a full-bleed band — that is how the reference closes the page. */
    <section className="py-(--section-y)">
      <div className="container-x">
        <div className="theme-inverse relative overflow-hidden rounded-sm p-8 md:p-14">
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="none">
            <defs>
              <pattern id="ready-cta-lattice" width="34.64" height="20" patternUnits="userSpaceOnUse">
                <path d="M0 0L34.64 20M0 20L34.64 0M0 0V20M17.32 0V20" stroke="var(--e-neutral-0)" strokeOpacity="0.07" strokeWidth=".8" fill="none" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#ready-cta-lattice)" />
          </svg>
          <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              {/* text-h1, not text-h2 — the reference sizes this closing CTA
                  one step larger than a normal section heading (48px / 36px). */}
              {/* font-normal overrides the 300 baked into the text-h1 scale —
                  the reference renders this one at 400. */}
              <h2 className="font-display text-h1 font-normal text-chrome-strong">
                {data.heading}
              </h2>
              <p className="text-body-lg mt-5 text-chrome-soft">{data.body}</p>
              <Offices offices={data.offices} inverse />
            </div>
            <div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                <Buttons buttons={data.buttons} fallback={[{ ...data.openAccount, secondary: false }, { ...data.contact, secondary: true }]} inverse />
              </div>
              <p className="text-caption mt-8 text-chrome-legal">{data.riskNotice}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
