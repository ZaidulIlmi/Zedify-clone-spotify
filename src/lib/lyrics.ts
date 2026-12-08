import type { Track } from '../data/library'

// Lirik dari LRCLIB (https://lrclib.net): basis data lirik terbuka, gratis, tanpa API key.
// "syncedLyrics" berformat LRC: setiap baris punya stempel waktu, mis. "[00:13.24] Perjalanan membawamu".

export interface LyricLine {
  /** Waktu mulai baris, dalam detik. */
  t: number
  /** Teks baris; string kosong = jeda instrumental. */
  text: string
}

/** Satu versi lirik tersinkron. Satu lagu bisa punya beberapa versi dengan durasi berbeda. */
export interface LyricsVersion {
  duration: number
  lines: LyricLine[]
}

export interface LyricsResult {
  synced: LyricsVersion[]
  plain: string | null
  instrumental: boolean
}

interface LrcRecord {
  duration: number
  instrumental: boolean
  plainLyrics: string | null
  syncedLyrics: string | null
}

const API = 'https://lrclib.net/api'
const cache = new Map<string, Promise<LyricsResult>>()

/** Mengurai teks LRC menjadi daftar baris berwaktu. */
export function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = []
  for (const raw of lrc.split(/\r?\n/)) {
    const tags = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)]
    if (!tags.length) continue // baris metadata seperti [ar:...] dilewati
    const text = raw.replace(/\[[^\]]*\]/g, '').trim()
    for (const m of tags) lines.push({ t: Number(m[1]) * 60 + Number(m[2].replace(':', '.')), text })
  }
  return lines.sort((a, b) => a.t - b.t)
}

/** Buang tambahan seperti "(feat. X)", "(Remastered)", " - Single" agar pencarian lebih kena. */
const clean = (s: string) =>
  s
    .replace(/\s*[([][^)\]]*(feat|ft\.|with|remaster|live|version|edit|from|prod)[^)\]]*[)\]]/gi, '')
    .replace(/\s+-\s+(single|ep)$/i, '')
    .trim()

const mainArtist = (s: string) => s.split(/,|&| x | feat\.? | ft\.? /i)[0].trim()

const getJson = <T,>(url: string, fallback: T): Promise<T> =>
  fetch(url).then((r) => (r.ok ? (r.json() as Promise<T>) : fallback))

export function fetchLyrics(track: Track): Promise<LyricsResult> {
  let request = cache.get(track.id)
  if (!request) {
    request = (async () => {
      const records: LrcRecord[] = []

      // 1. Cocok persis (judul + artis + durasi ±2 detik).
      const exact = new URLSearchParams({ track_name: track.title, artist_name: track.artist })
      if (track.durationMs) exact.set('duration', String(Math.round(track.durationMs / 1000)))
      const hit = await getJson<LrcRecord | null>(`${API}/get?${exact}`, null)
      if (hit) records.push(hit)

      // 2. Pencarian: memberi beberapa versi dengan durasi berbeda (album, video klip, live...).
      const search = new URLSearchParams({ track_name: clean(track.title), artist_name: mainArtist(track.artist) })
      records.push(...(await getJson<LrcRecord[]>(`${API}/search?${search}`, [])))

      // 3. Pencarian bebas sebagai cadangan terakhir.
      if (!records.length) {
        const q = new URLSearchParams({ q: `${clean(track.title)} ${mainArtist(track.artist)}` })
        records.push(...(await getJson<LrcRecord[]>(`${API}/search?${q}`, [])))
      }

      const synced: LyricsVersion[] = []
      for (const r of records) {
        if (!r.syncedLyrics) continue
        const lines = parseLrc(r.syncedLyrics)
        if (lines.length > 2 && !synced.some((v) => Math.abs(v.duration - r.duration) < 1)) {
          synced.push({ duration: r.duration, lines })
        }
      }
      return {
        synced: synced.slice(0, 10),
        plain: records.find((r) => r.plainLyrics)?.plainLyrics ?? null,
        instrumental: records.length > 0 && records.every((r) => r.instrumental),
      }
    })()
    request.catch(() => cache.delete(track.id))
    cache.set(track.id, request)
  }
  return request
}

/** Pilih versi lirik yang durasinya paling dekat dengan lagu yang sedang diputar. */
export function pickVersion(versions: LyricsVersion[], playingDuration: number): LyricsVersion | null {
  if (!versions.length) return null
  if (!playingDuration) return versions[0]
  return versions.reduce((best, v) =>
    Math.abs(v.duration - playingDuration) < Math.abs(best.duration - playingDuration) ? v : best,
  )
}
