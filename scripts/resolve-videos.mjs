// Mencari ID video YouTube untuk semua lagu playlist iTunes, lalu menyimpannya ke
// src/data/video-ids.json. Lagu yang sudah ada di file itu bisa diputar penuh
// tanpa memakai kuota YouTube API sama sekali.
//
// Pakai:  npm run videos            (maksimal 95 lagu per jalan)
//         npm run videos -- --max=50
//
// Kuota gratis ±100 pencarian per hari, jadi jalankan sekali sehari sampai
// skrip melaporkan semua lagu sudah punya ID. Kuota direset tengah malam waktu Pasifik
// (sekitar pukul 14.00–15.00 WIB).

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { HOME_QUERIES, PLAYLIST_SIZE, playlists } from '../src/data/library.ts'

const root = new URL('../', import.meta.url)
const outFile = new URL('src/data/video-ids.json', root)
const envFile = new URL('.env.local', root)

const maxArg = process.argv.find((a) => a.startsWith('--max='))
const MAX = maxArg ? Number(maxArg.split('=')[1]) : 95
// Key yang dibatasi per situs hanya menerima permintaan dari alamat aplikasi.
const REFERER = process.env.YT_REFERER ?? 'http://localhost:5173/'

const env = existsSync(envFile) ? readFileSync(envFile, 'utf8') : ''
const KEY = env.match(/^\s*VITE_YOUTUBE_API_KEY\s*=\s*(.*)$/m)?.[1]?.trim()
if (!KEY) {
  console.error('VITE_YOUTUBE_API_KEY belum diisi di .env.local')
  process.exit(1)
}

const ids = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : {}
const save = () => {
  const sorted = Object.fromEntries(Object.entries(ids).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(outFile, JSON.stringify(sorted, null, 2) + '\n')
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// 1. Kumpulkan semua lagu dari kata kunci iTunes (sama persis dengan yang dipakai aplikasi).
const queries = [
  ...new Set([...playlists.filter((p) => (p.source ?? 'itunes') === 'itunes').map((p) => p.query), ...HOME_QUERIES]),
]
const tracks = new Map()
for (const term of queries) {
  const params = new URLSearchParams({ term, media: 'music', entity: 'song', country: 'ID', limit: String(PLAYLIST_SIZE) })
  const res = await fetch(`https://itunes.apple.com/search?${params}`)
  if (!res.ok) {
    console.warn(`  iTunes gagal untuk "${term}" (${res.status}), dilewati`)
    continue
  }
  const { results } = await res.json()
  for (const s of results) {
    if (s.kind === 'song' && s.previewUrl) tracks.set(`it${s.trackId}`, { artist: s.artistName, title: s.trackName })
  }
  await sleep(400) // jangan membanjiri iTunes
}

const todo = [...tracks].filter(([id]) => !(id in ids))
console.log(`${tracks.size} lagu di ${queries.length} kata kunci · ${tracks.size - todo.length} sudah punya ID · ${todo.length} belum`)

// 2. Cari ID video untuk lagu yang belum punya.
let done = 0
let found = 0
let stoppedBy = null
for (const [id, t] of todo.slice(0, MAX)) {
  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    videoEmbeddable: 'true',
    videoCategoryId: '10',
    maxResults: '1',
    q: `${t.artist} ${t.title}`,
    key: KEY,
  })
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { headers: { Referer: REFERER } })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    stoppedBy = `${res.status} ${body?.error?.errors?.[0]?.reason ?? ''} ${body?.error?.message ?? ''}`.trim()
    break
  }
  const data = await res.json()
  const videoId = data.items?.[0]?.id?.videoId ?? ''
  ids[id] = videoId
  done++
  if (videoId) found++
  process.stdout.write(`\r  ${done}/${Math.min(MAX, todo.length)} dicari · ${found} ketemu`)
  if (done % 10 === 0) save()
}
save()
if (done) process.stdout.write('\n')

const left = todo.length - done
if (stoppedBy) console.log(`Berhenti: YouTube API menolak (${stoppedBy}). Kemungkinan kuota hari ini habis.`)
console.log(`Tersimpan ${Object.keys(ids).length} ID di src/data/video-ids.json.`)
console.log(left ? `Sisa ${left} lagu. Jalankan lagi besok (±${Math.ceil(left / MAX)} hari lagi).` : 'Semua lagu playlist sudah punya ID video.')
