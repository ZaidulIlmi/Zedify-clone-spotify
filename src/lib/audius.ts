import type { Track } from '../data/library'
import { useLoader } from './useLoader'

// Audius: platform musik independen terbuka. API-nya gratis, tanpa key,
// dan lagunya boleh di-stream penuh. Dokumentasi: https://docs.audius.org
const API = 'https://api.audius.co/v1'
const APP = 'zedify'

interface AudiusTrack {
  id: string
  title: string
  duration: number
  genre?: string
  is_streamable?: boolean
  is_stream_gated?: boolean
  artwork?: Record<string, string> | null
  user: { name: string }
}

/** Lewati mix/podcast yang sangat panjang (lebih dari 15 menit). */
const MAX_SECONDS = 15 * 60

function toTrack(t: AudiusTrack): Track {
  return {
    id: `au${t.id}`,
    title: t.title,
    artist: t.user.name,
    album: t.genre ? `${t.genre} · Audius` : 'Audius',
    // Endpoint ini mengarahkan ke server stream yang sedang aktif, jadi URL-nya selalu valid.
    src: `${API}/tracks/${t.id}/stream?app_name=${APP}`,
    cover: t.artwork?.['480x480'] ?? t.artwork?.['150x150'],
    durationMs: t.duration * 1000,
    hue: [...t.id].reduce((h, c) => h + c.charCodeAt(0) * 7, 0) % 360,
    full: true,
  }
}

const cache = new Map<string, Promise<Track[]>>()

function request(path: string, params: Record<string, string>): Promise<Track[]> {
  const url = `${API}${path}?${new URLSearchParams({ ...params, app_name: APP })}`
  let p = cache.get(url)
  if (!p) {
    p = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Audius API ${res.status}`)
        return res.json() as Promise<{ data: AudiusTrack[] }>
      })
      .then(({ data }) =>
        data
          .filter((t) => t.is_streamable !== false && !t.is_stream_gated && t.duration <= MAX_SECONDS)
          .map(toTrack),
      )
    p.catch(() => cache.delete(url))
    cache.set(url, p)
  }
  return p
}

/** Lagu trending minggu ini. */
export const trendingAudius = (limit = 30) => request('/tracks/trending', { time: 'week', limit: String(limit) })

/** Mencari lagu di Audius. */
export const searchAudius = (query: string, limit = 30) =>
  request('/tracks/search', { query: query.trim(), limit: String(limit) })

/** "trending" = tangga trending; selain itu = pencarian. */
export const loadAudius = (query: string, limit = 30) =>
  query === 'trending' ? trendingAudius(limit) : searchAudius(query, limit)

export function useAudius(query: string, limit = 30) {
  return useLoader(query ? `audius|${query}|${limit}` : '', () => loadAudius(query, limit))
}
