// Katalog lagu berasal dari dua sumber:
// - iTunes Search API (lagu mainstream; diputar penuh lewat YouTube, atau cuplikan 30 detik)
// - Audius API (musik independen; selalu diputar penuh, gratis tanpa batas)
// Setiap playlist di sini adalah kata kunci pencarian; lagunya dimuat saat dibutuhkan.

export interface Track {
  id: string
  title: string
  artist: string
  album: string
  /** URL audio. iTunes: cuplikan ±30 detik. Audius: lagu penuh. */
  src: string
  cover?: string
  /** Durasi lagu penuh dalam milidetik. */
  durationMs?: number
  hue: number
  /** true jika src sudah berisi lagu penuh (Audius), jadi tidak perlu mencari di YouTube. */
  full?: boolean
}

export type Source = 'itunes' | 'audius'

export interface Playlist {
  id: string
  name: string
  description: string
  hue: number
  /** Kata kunci pencarian. Untuk Audius, "trending" berarti tangga lagu trending. */
  query: string
  source?: Source
}

export const playlists: Playlist[] = [
  { id: 'hits-id', name: 'Hits Indonesia', description: 'Lagu pop Indonesia yang sering diputar.', hue: 350, query: 'pop indonesia' },
  { id: 'galau', name: 'Galau Malam', description: 'Lagu sendu untuk menemani malam.', hue: 260, query: 'lagu galau' },
  { id: 'indie', name: 'Indie Lokal', description: 'Band dan musisi indie tanah air.', hue: 150, query: 'indie indonesia' },
  { id: 'dangdut', name: 'Dangdut Asik', description: 'Goyang dulu biar semangat.', hue: 30, query: 'dangdut' },
  { id: 'kpop', name: 'K-Pop Hits', description: 'Lagu K-Pop yang paling ramai.', hue: 320, query: 'k-pop' },
  { id: 'akustik', name: 'Akustik Santai', description: 'Gitar akustik dan vokal hangat.', hue: 45, query: 'acoustic' },
  { id: 'rock', name: 'Rock Klasik', description: 'Riff gitar legendaris.', hue: 0, query: 'classic rock' },
  { id: 'lofi', name: 'Lo-fi Fokus', description: 'Beat santai untuk belajar dan kerja.', hue: 200, query: 'lofi' },
  {
    id: 'audius-trending',
    name: 'Trending Audius',
    description: 'Lagu independen paling ramai minggu ini. Selalu diputar penuh.',
    hue: 170,
    query: 'trending',
    source: 'audius',
  },
  {
    id: 'indie-dunia',
    name: 'Indie Dunia',
    description: 'Musisi independen dari seluruh dunia, diputar penuh.',
    hue: 95,
    query: 'indie',
    source: 'audius',
  },
  {
    id: 'elektronik',
    name: 'Elektronik Malam',
    description: 'Beat elektronik penuh, tanpa batas.',
    hue: 230,
    query: 'electronic',
    source: 'audius',
  },
]

/** Jumlah lagu per playlist. Dipakai bersama agar hasil pencarian ter-cache. */
export const PLAYLIST_SIZE = 30

/** Kata kunci iTunes tambahan yang dipakai di Beranda (selain playlist). */
export const HOME_QUERIES = ['pop indonesia', 'top hits']
