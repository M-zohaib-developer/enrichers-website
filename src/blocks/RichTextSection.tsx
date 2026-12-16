import { RichText } from '@/components/RichText'
import { Button, Eyebrow, type BlockData } from './shared'

export function RichTextSection({ data }: { data: BlockData }) {
  const sectionId = data.sectionId || 'guide'
  const headingId = `${sectionId}-h`
  const button = data.button && (data.button.label || data.button.url) ? data.button : null
  const accentBar = data.showAccentBar ? ' border-l-4 border-accent' : ''

  return (
    <section
      id={sectionId}
      aria-labelledby={data.heading ? headingId : undefined}
      className={
        data.background === 'notice'
          ? 'theme-light py-4 sm:py-5'
          : `py-8 lg:py-10 ${data.background === 'gradient' ? 'rich-text-gradient' : 'theme-light'}`
      }
    >
      <div className="mx-auto w-full max-w-[1280px] px-3 sm:px-5 lg:px-8">
        <div
          className={
            data.background === 'notice'
              ? `rounded-sm bg-surface-sunken px-4 py-4 sm:px-6 sm:py-5${accentBar}`
              : data.showAccentBar
                ? 'border-l-4 border-accent pl-3 sm:pl-4 lg:pl-5'
                : ''
          }
        >
          {data.eyebrow && <div className={data.background === 'notice' ? 'mb-1' : 'mb-3'}><Eyebrow>{data.eyebrow}</Eyebrow></div>}
          {data.heading && <h2 id={headingId} className="rich-text-block-heading mb-5">{data.heading}</h2>}
          <RichText data={data.body} className={data.background === 'notice' ? 'max-w-none text-body-sm text-text-secondary' : 'max-w-none'} />
          {button && (
            <div className="mt-6">
              <Button link={{ label: button.label, url: button.url }} secondary={button.variant === 'secondary'} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
