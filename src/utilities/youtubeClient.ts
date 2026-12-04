/**
 * Client-safe YouTube utilities — no server-only imports.
 * Can be used in both server components and client components.
 */

import { imageSrc, imageAlt, type MediaValue } from '@/blocks/shared'
import type { GalleryVideo, GalleryPlaylist } from '@/blocks/VideoGalleryClient'

/** Extract a video ID from any common YouTube URL shape. */
export function extractVideoId(url?: string | null): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed
  try {
    const u = new URL(trimmed)
    if (u.hostname.includes('youtu.be')) return u.pathname.slice(1).split('/')[0] || null
    if (u.hostname.includes('youtube')) {
      if (u.pathname.startsWith('/embed/')) return u.pathname.split('/')[2] || null
      if (u.pathname.startsWith('/shorts/')) return u.pathname.split('/')[2] || null
      if (u.pathname.startsWith('/watch')) return u.searchParams.get('v')
      if (u.pathname.startsWith('/v/')) return u.pathname.split('/')[2] || null
    }
  } catch {
    /* not a URL */
  }
  return null
}

/** Extract a playlist ID from any playlist URL shape. */
export function extractPlaylistId(url?: string | null): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (/^[A-Za-z0-9_-]{13,}$/.test(trimmed)) return trimmed
  try {
    const u = new URL(trimmed)
    return u.searchParams.get('list')
  } catch {
    return null
  }
}

type ManualVideoInput = {
  youtubeUrl?: string
  customTitle?: string
  categories?: string[]
  customThumbnail?: MediaValue
}

type ManualPlaylistInput = {
  title?: string
  playlistUrl?: string
  thumbnail?: MediaValue
}

export function buildManualVideos(items: ManualVideoInput[]): GalleryVideo[] {
  const out: GalleryVideo[] = []
  const seen = new Set<string>()
  for (const v of items) {
    const id = extractVideoId(v.youtubeUrl)
    if (!id || seen.has(id)) continue
    seen.add(id)
    const uploaded = imageSrc(v.customThumbnail as MediaValue)
    out.push({
      id,
      title: v.customTitle || `Video ${id}`,
      url: `https://www.youtube.com/watch?v=${id}`,
      thumbnail: uploaded || `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      thumbnailAlt: imageAlt(v.customThumbnail as MediaValue, v.customTitle || 'Video'),
      duration: undefined,
      categories: (v.categories || []).filter(Boolean),
      publishedAt: '',
    })
  }
  return out
}

export function buildManualPlaylists(items: ManualPlaylistInput[]): GalleryPlaylist[] {
  const out: GalleryPlaylist[] = []
  const seen = new Set<string>()
  for (const p of items) {
    const id = extractPlaylistId(p.playlistUrl)
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push({
      id,
      title: p.title || 'Playlist',
      itemCount: 0,
      thumbnail: imageSrc(p.thumbnail as MediaValue) || '',
      videoIds: [],
    })
  }
  return out
}

/**
 * Derives one playlist per populated category from the already-built video list.
 * Avoids any server-side API call — the data is already in memory.
 */
export function buildCategoryPlaylists(
  videos: GalleryVideo[],
  categoryOrder: string[],
): GalleryPlaylist[] {
  const categoryMap = new Map<string, string[]>()
  for (const v of videos) {
    for (const cat of v.categories) {
      if (!categoryMap.has(cat)) categoryMap.set(cat, [])
      categoryMap.get(cat)!.push(v.id)
    }
  }
  const out: GalleryPlaylist[] = []
  for (const cat of categoryOrder) {
    const ids = categoryMap.get(cat)
    if (!ids || ids.length === 0) continue
    const firstVideo = videos.find((v) => ids.includes(v.id))
    out.push({
      id: `category:${cat}`,
      title: cat,
      itemCount: ids.length,
      thumbnail: firstVideo?.thumbnail || '',
      videoIds: ids,
    })
  }
  return out
}
