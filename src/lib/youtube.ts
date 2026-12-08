import type { Track } from '../data/library'
import savedIds from '../data/video-ids.json'

// Pemutaran lagu penuh lewat YouTube IFrame Player API (gratis, tanpa batas, tanpa key).
// Yang dibatasi hanya PENCARIAN video lewat YouTube Data API v3 (butuh API key di .env.local):
// kuota 10.000 unit/hari, satu pencarian = 100 unit, jadi ±100 lagu baru per hari.
//
// Urutan mencari ID video, dari yang gratis dulu:
// 1. src/data/video-ids.json — diisi oleh `npm run videos` (lagu-lagu playlist)
// 2. localStorage — lagu yang pernah dicari di browser ini
// 3. YouTube Data API — hanya jika key ada dan kuota belum habis

const API_KEY = (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim()
let blocked = false
const bundled = savedIds as Record<string, string>

/** true jika YouTube API sudah menolak (biasanya kuota hari ini habis). */
export function youtubeQuotaBlocked() {
  return blocked
}

/** true jika pencarian lewat API masih bisa dipakai (key ada dan kuota belum habis). */
export function youtubeSearchAvailable() {
  return Boolean(API_KEY) && !blocked
}

const storageKey = (t: Track) => `yt:${t.id}`
const pending = new Map<string, Promise<string | null>>()

/** Mencari ID video YouTube untuk sebuah lagu. null = tidak ditemukan / tidak bisa dicari. */
export function findVideoId(track: Track): Promise<string | null> {
  if (track.id in bundled) return Promise.resolve(bundled[track.id] || null)
  const stored = localStorage.getItem(storageKey(track))
  if (stored !== null) return Promise.resolve(stored || null)
  if (!youtubeSearchAvailable()) return Promise.resolve(null)

  let request = pending.get(track.id)
  if (!request) {
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      videoEmbeddable: 'true',
      videoCategoryId: '10', // kategori Musik
      maxResults: '1',
      q: `${track.artist} ${track.title}`,
      key: API_KEY ?? '',
    })
    request = fetch(`https://www.googleapis.com/youtube/v3/search?${params}`).then(async (res) => {
      if (!res.ok) {
        // 403/429 biasanya berarti kuota harian habis; 400/403 juga bisa berarti key salah/dibatasi.
        if (res.status === 403 || res.status === 400 || res.status === 429) {
          blocked = true
          console.warn('YouTube API menolak permintaan; kembali ke cuplikan iTunes.', await res.text())
        }
        throw new Error(`YouTube API ${res.status}`)
      }
      const data = (await res.json()) as { items?: { id: { videoId?: string } }[] }
      const id = data.items?.[0]?.id.videoId ?? null
      localStorage.setItem(storageKey(track), id ?? '')
      return id
    })
    request.catch(() => {}).finally(() => pending.delete(track.id))
    pending.set(track.id, request)
  }
  return request
}

/** Tandai video sebuah lagu tidak bisa diputar, supaya lain kali langsung pakai cuplikan. */
export function forgetVideo(track: Track) {
  localStorage.setItem(storageKey(track), '')
}

// Elemen tempat iframe YouTube dipasang. Dibuat di luar React lalu ditempel oleh komponen YouTubeMini.
export const youtubeHost = document.createElement('div')
youtubeHost.className = 'size-full'
const target = document.createElement('div')
youtubeHost.append(target)

let apiReady: Promise<void> | null = null
function loadApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve()
  if (!apiReady) {
    apiReady = new Promise((resolve) => {
      const w = window as unknown as { onYouTubeIframeAPIReady?: () => void }
      const previous = w.onYouTubeIframeAPIReady
      w.onYouTubeIframeAPIReady = () => {
        previous?.()
        resolve()
      }
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      document.head.append(script)
    })
  }
  return apiReady
}

interface Handlers {
  onState: (state: number) => void
  onError: (code: number) => void
}

let player: Promise<YT.Player> | null = null

/** Membuat (sekali saja) pemutar YouTube. */
export function getYouTubePlayer(handlers: Handlers): Promise<YT.Player> {
  if (!player) {
    player = loadApi().then(
      () =>
        new Promise<YT.Player>((resolve) => {
          const p = new YT.Player(target, {
            width: '100%',
            height: '100%',
            playerVars: { playsinline: 1, rel: 0 },
            events: {
              onReady: () => resolve(p),
              onStateChange: (e) => handlers.onState(e.data),
              onError: (e) => handlers.onError(e.data),
            },
          })
        }),
    )
    player.catch(() => (player = null))
  }
  return player
}
