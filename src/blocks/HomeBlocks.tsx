import { VideoGallery } from './VideoGallery'
import { clientBlockComponents, MissingBlockPreview } from './clientBlocks'
import type { BlockData } from './shared'

const components = {
  ...clientBlockComponents,
  // Async server component (fetches YouTube data via Payload) — server-only;
  // the client live preview substitutes a placeholder for it.
  videoGallery: VideoGallery,
} as const



export function RenderHomeBlocks({ blocks, preview = false }: { blocks: BlockData[]; preview?: boolean }) {
  return (
    <>
      {blocks.map((block, index) => {
        const Component = components[block.blockType as keyof typeof components]
        return Component
          ? <Component key={`${block.blockType}-${index}`} data={block} />
          : preview
            ? <MissingBlockPreview key={`${block.blockType || 'unknown'}-${index}`} blockType={block.blockType} />
            : null
      })}
    </>
  )
}
