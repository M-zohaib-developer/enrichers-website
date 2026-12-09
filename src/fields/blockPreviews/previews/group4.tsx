/**
 * Group 4: Blocks added after the first three groups were written.
 * glossaryLetterGrid · videoGallery
 *
 * Both of these were rendering as the grey "StructuralPreview" fallback,
 * because a block with no entry in previewMap gets that placeholder — the
 * iframe view still worked since that renders the real component.
 */
import type { BlockPreviewContent } from '@/utilities/getBlockPreviewContent'
import type { PreviewProps } from '../index'

import React from 'react'

import { Bar, C, Eyebrow, Frame, ItemImage, TextLine, skyGradient } from '../primitives'

type Slot = { imageUrl?: string; subtitle?: string; title?: string } | null

const slots = (content: BlockPreviewContent | undefined, drawn: number, cap: number): Slot[] => {
  const items = content?.items ?? []
  return items.length ? items.slice(0, cap) : Array.from({ length: drawn }, () => null)
}

/* ── 45. glossaryLetterGrid ──────────────────────────────────────────────── */

/**
 * One letter column: the big letter heading, a rule, then term rows.
 * The frontend lays two letters side by side on desktop and stacks them on
 * mobile, so the preview shows the two-column desktop shape.
 */
const LetterColumn: React.FC<{ letter: string; terms: number }> = ({ letter, terms }) => (
  <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 3, minWidth: 0 }}>
    <div style={{ alignItems: 'baseline', display: 'flex', gap: 3 }}>
      <div style={{ color: C.blue, fontSize: 13, fontWeight: 700, lineHeight: 1 }}>{letter}</div>
      <div style={{ background: C.border, flex: 1, height: 1 }} />
    </div>
    {Array.from({ length: terms }, (_, i) => (
      <div
        key={i}
        style={{
          background: C.white,
          border: `1px solid ${C.borderSubtle}`,
          borderRadius: 2,
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          gap: 2,
          justifyContent: 'center',
          minHeight: 0,
          padding: 3,
        }}
      >
        <Bar color={C.navy} height={2} width={i % 2 ? 54 : 70} />
        <Bar color={C.muted} height={1.5} width={i % 2 ? 84 : 92} />
      </div>
    ))}
  </div>
)

export const GlossaryLetterGridPreview: React.FC<PreviewProps> = ({ content }) => (
  <Frame background={skyGradient}>
    <Eyebrow color={C.blue} />
    <TextLine color={C.navy} size={9} text={content?.heading} weight={700} width={58} />
    <div style={{ display: 'flex', flex: 1, gap: 6, minHeight: 0, marginTop: 1 }}>
      <LetterColumn letter="A" terms={3} />
      <LetterColumn letter="B" terms={3} />
    </div>
  </Frame>
)

/* ── 46. videoGallery ────────────────────────────────────────────────────── */

/** Thumbnail with the play badge — the one glyph that reads as "video". */
const VideoCard: React.FC<{ slot: Slot }> = ({ slot }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
    {/* 16:9 keeps the thumbnails the shape a real YouTube still is */}
    <div style={{ aspectRatio: '16 / 9', position: 'relative' }}>
      <ItemImage height="100%" radius={2} src={slot?.imageUrl} />
      <div
        style={{
          alignItems: 'center',
          background: 'rgba(10,31,61,0.55)',
          borderRadius: '50%',
          display: 'flex',
          height: 10,
          insetInlineStart: '50%',
          justifyContent: 'center',
          position: 'absolute',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: 10,
        }}
      >
        <svg aria-hidden="true" style={{ display: 'block' }} viewBox="0 0 10 10" width="6">
          <path d="M3.5 2.2 7.6 5 3.5 7.8z" fill="#ffffff" />
        </svg>
      </div>
    </div>
    <Bar color={C.navy} height={2} width={slot?.title ? 88 : 76} />
  </div>
)

export const VideoGalleryPreview: React.FC<PreviewProps> = ({ content }) => {
  // Always six tiles. A page that only has three real videos would otherwise
  // leave the second row blank and the card would look broken rather than full.
  const videos = [...slots(content, 6, 6), ...Array.from({ length: 6 }, () => null)].slice(0, 6)
  return (
    <Frame background={C.white}>
      {/* channel header strip — logo, name, stats */}
      <div style={{ alignItems: 'center', display: 'flex', gap: 3 }}>
        <div style={{ background: C.navy, borderRadius: '50%', flexShrink: 0, height: 9, width: 9 }} />
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
          <Bar color={C.navy} height={2.5} width={46} />
          <Bar color={C.muted} height={1.5} width={30} />
        </div>
      </div>
      <TextLine color={C.navy} size={8} text={content?.heading} weight={700} width={60} />
      {/* category tabs — All Videos is the active one on load */}
      <div style={{ display: 'flex', gap: 2, flexWrap: 'nowrap', overflow: 'hidden' }}>
        {[34, 24, 18, 20].map((w, i) => (
          <div
            key={i}
            style={{
              background: i === 0 ? C.navy : C.surface,
              border: `1px solid ${i === 0 ? C.navy : C.border}`,
              borderRadius: 6,
              flexShrink: 0,
              height: 7,
              width: w,
            }}
          />
        ))}
      </div>
      {/* two rows of three — the gallery grid, not a single strip */}
      <div
        style={{
          display: 'grid',
          flex: 1,
          gap: 4,
          gridTemplateColumns: 'repeat(3, 1fr)',
          minHeight: 0,
        }}
      >
        {videos.map((slot, i) => (
          <VideoCard key={i} slot={slot} />
        ))}
      </div>
    </Frame>
  )
}
