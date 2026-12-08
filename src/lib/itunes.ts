import type { Track } from '../data/library'
import { useLoader } from './useLoader'

// Dokumentasi: https://performance-partners.apple.com/search-api
// Gratis tanpa API key, tapi dibatasi sekitar 20 permintaan per menit.

interface ITunesSong {
  kind?: string
  trackId: number
  trackName: string
  artistName: string
  collectionName?: string
  previewUrl?: string
  artworkUrl100?: string
  trackTimeMillis?: number
}

// Saat development, lewat proxy dev server (lihat vite.config.ts): iTunes mengalihkan
// permintaan dari iPhone ke "musics://", jadi fetch langsung dari Safari selalu gagal.
// Untuk versi online nanti, alamat ini perlu diarahkan ke proxy serupa di server hosting.
const ITUNES = import.meta.env.DEV ? '/itunes-api' : 'https://itunes.apple.com'

const cache = new Map<string, Promise<Track[]>>()

function toTrack(s: ITunesSong): Track {
  return {
    id: `it${s.trackId}`,
    title: s.trackName,
    artist: s.artistName,
    album: s.collectionName ?? '',
    src: s.previewUrl!,
    cover: s.artworkUrl100?.replace('100x100bb', '300x300bb'),
    durationMs: s.trackTimeMillis,
    hue: s.trackId % 360,
  }
}

export function searchTracks(term: string, limit = 30): Promise<Track[]> {
  const key = `${term.trim().toLowerCase()}|${limit}`
  let request = cache.get(key)
  if (!request) {
    const params = new URLSearchParams({
      term: term.trim(),
      media: 'music',
      entity: 'song',
      country: 'ID',
      limit: String(limit),
    })
    request = fetch(`${ITUNES}/search?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(`iTunes API ${res.status}`)
        return res.json() as Promise<{ results: ITunesSong[] }>
      })
      .then((data) => {
        const seen = new Set<string>()
        return data.results
          .filter((s) => s.kind === 'song' && s.previewUrl)
          .map(toTrack)
          .filter((t) => !seen.has(t.id) && seen.add(t.id))
      })
    // Jangan simpan kegagalan di cache, supaya bisa dicoba lagi.
    request.catch(() => cache.delete(key))
    cache.set(key, request)
  }
  return request
}

/** Memuat lagu dari iTunes untuk sebuah kata kunci. Kata kunci kosong = tidak memuat apa-apa. */
export function useTracks(term: string, limit = 30) {
  return useLoader(term ? `itunes|${term}|${limit}` : '', () => searchTracks(term, limit))
}
