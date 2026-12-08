import { create } from 'zustand'
import type { Track } from '../data/library'
import { findVideoId, forgetVideo, getYouTubePlayer } from '../lib/youtube'

export type RepeatMode = 'off' | 'all' | 'one'
/** youtube = lagu penuh via YouTube, audio = cuplikan 30 detik dari iTunes. */
export type Engine = 'audio' | 'youtube'

interface PlayerState {
  queue: Track[]
  index: number
  /** Asal antrean (id playlist, "search:..." dll.) untuk menandai tombol play yang aktif. */
  sourceId: string | null
  engine: Engine
  /** true saat sedang mencari video YouTube untuk lagu ini. */
  resolving: boolean
  isPlaying: boolean
  currentTime: number
  duration: number
  volume: number
  muted: boolean
  shuffle: boolean
  repeat: RepeatMode
  playQueue: (tracks: Track[], startIndex?: number, sourceId?: string | null) => void
  toggle: () => void
  next: (auto?: boolean) => void
  prev: () => void
  seek: (time: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  toggleShuffle: () => void
  cycleRepeat: () => void
}

// Status YouTube Player (YT.PlayerState)
const YT_ENDED = 0
const YT_PLAYING = 1
const YT_PAUSED = 2

const audio = new Audio()
audio.preload = 'auto'
audio.volume = 0.7

let active: Engine = 'audio'
let yt: YT.Player | null = null
/** Naik setiap kali lagu baru dimulai; dipakai untuk membatalkan pemuatan lama. */
let token = 0
/** false jika lagu di posisi sekarang belum dimuat (mis. setelah antrean selesai). */
let loaded = false
let poll: number | undefined

const state = () => usePlayer.getState()
const currentTrack = () => state().queue[state().index]

function applyVolume() {
  const { volume, muted } = state()
  audio.volume = volume
  audio.muted = muted
  if (yt) {
    yt.setVolume(Math.round(volume * 100))
    if (muted) yt.mute()
    else yt.unMute()
  }
}

function stopPoll() {
  window.clearInterval(poll)
  poll = undefined
}

function startPoll() {
  stopPoll()
  poll = window.setInterval(() => {
    if (yt && active === 'youtube') {
      usePlayer.setState({ currentTime: yt.getCurrentTime(), duration: yt.getDuration() })
    }
  }, 500)
}

function handleEnded() {
  if (state().repeat === 'one') {
    if (active === 'youtube' && yt) {
      yt.seekTo(0, true)
      yt.playVideo()
    } else {
      audio.currentTime = 0
      void audio.play()
    }
  } else {
    state().next(true)
  }
}

function onYouTubeState(s: number) {
  if (active !== 'youtube' || !yt) return
  if (s === YT_PLAYING) {
    usePlayer.setState({ isPlaying: true, duration: yt.getDuration() })
    startPoll()
  } else if (s === YT_PAUSED) {
    usePlayer.setState({ isPlaying: false })
    stopPoll()
  } else if (s === YT_ENDED) {
    usePlayer.setState({ isPlaying: false })
    stopPoll()
    handleEnded()
  }
}

function onYouTubeError() {
  // Video dihapus / tidak boleh di-embed: putar cuplikan iTunes sebagai gantinya.
  const track = currentTrack()
  if (active !== 'youtube' || !track) return
  forgetVideo(track)
  playDirect(track)
}

const ytPlayer = () =>
  getYouTubePlayer({ onState: onYouTubeState, onError: onYouTubeError }).then((p) => {
    yt = p
    applyVolume()
    return p
  })

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([promise, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))])
}

function playDirect(track: Track) {
  yt?.stopVideo()
  stopPoll()
  active = 'audio'
  usePlayer.setState({ engine: 'audio', resolving: false, currentTime: 0, duration: 0 })
  audio.src = track.src
  void audio.play().catch(() => usePlayer.setState({ isPlaying: false }))
}

async function start(track: Track) {
  const my = ++token
  loaded = true
  audio.pause()
  yt?.stopVideo()
  stopPoll()
  setMediaMetadata(track)

  // Lagu Audius sudah penuh: putar langsung, tanpa mencari di YouTube.
  if (!track.full) {
    usePlayer.setState({ resolving: true, isPlaying: false })
    try {
      const videoId = await findVideoId(track)
      if (my !== token) return
      if (videoId) {
        active = 'youtube'
        usePlayer.setState({ engine: 'youtube' })
        const p = await withTimeout(ytPlayer(), 15000)
        if (my !== token) return
        usePlayer.setState({ resolving: false })
        p.loadVideoById(videoId)
        return
      }
    } catch {
      // Gagal mencari / memuat YouTube: lanjut ke cuplikan.
    }
    if (my !== token) return
  }
  playDirect(track)
}

function setMediaMetadata(track: Track) {
  if (!('mediaSession' in navigator)) return
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artist,
    album: track.album,
    artwork: track.cover ? [{ src: track.cover, sizes: '300x300', type: 'image/jpeg' }] : [],
  })
}

export const usePlayer = create<PlayerState>((set, get) => ({
  queue: [],
  index: -1,
  sourceId: null,
  engine: 'audio',
  resolving: false,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.7,
  muted: false,
  shuffle: false,
  repeat: 'off',

  playQueue: (tracks, startIndex = 0, sourceId = null) => {
    if (!tracks.length) return
    set({ queue: tracks, index: startIndex, sourceId, currentTime: 0, duration: 0 })
    void start(tracks[startIndex])
  },

  toggle: () => {
    const { queue, index, resolving } = get()
    const track = queue[index]
    if (!track || resolving) return
    if (!loaded) {
      void start(track)
    } else if (active === 'youtube' && yt) {
      if (yt.getPlayerState() === YT_PLAYING) yt.pauseVideo()
      else yt.playVideo()
    } else if (audio.paused) {
      void audio.play().catch(() => {})
    } else {
      audio.pause()
    }
  },

  next: (auto = false) => {
    const { queue, index, shuffle, repeat } = get()
    if (!queue.length) return
    let n: number
    if (shuffle && queue.length > 1) {
      do n = Math.floor(Math.random() * queue.length)
      while (n === index)
    } else {
      n = index + 1
    }
    if (n >= queue.length) {
      n = 0
      // Antrean habis dan repeat mati: kembali ke lagu pertama tanpa memutar.
      if (auto && repeat === 'off') {
        token++
        loaded = false
        audio.pause()
        yt?.stopVideo()
        stopPoll()
        set({ index: 0, currentTime: 0, duration: 0, isPlaying: false, resolving: false })
        return
      }
    }
    set({ index: n, currentTime: 0, duration: 0 })
    void start(queue[n])
  },

  prev: () => {
    const { queue, index, repeat, currentTime } = get()
    if (!queue.length) return
    if (currentTime > 3 || (index === 0 && repeat !== 'all')) {
      get().seek(0)
      return
    }
    const p = index === 0 ? queue.length - 1 : index - 1
    set({ index: p, currentTime: 0, duration: 0 })
    void start(queue[p])
  },

  seek: (time) => {
    if (active === 'youtube' && yt) yt.seekTo(time, true)
    else audio.currentTime = time
    set({ currentTime: time })
  },

  setVolume: (volume) => {
    set({ volume, muted: false })
    applyVolume()
  },

  toggleMute: () => {
    set((s) => ({ muted: !s.muted }))
    applyVolume()
  },

  toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),

  cycleRepeat: () =>
    set((s) => ({ repeat: s.repeat === 'off' ? 'all' : s.repeat === 'all' ? 'one' : 'off' })),
}))

// Event audio hanya berlaku saat mesin aktif adalah cuplikan (audio).
audio.addEventListener('play', () => active === 'audio' && usePlayer.setState({ isPlaying: true }))
audio.addEventListener('pause', () => active === 'audio' && usePlayer.setState({ isPlaying: false }))
audio.addEventListener('timeupdate', () => active === 'audio' && usePlayer.setState({ currentTime: audio.currentTime }))
audio.addEventListener('loadedmetadata', () => active === 'audio' && usePlayer.setState({ duration: audio.duration }))
audio.addEventListener('ended', () => active === 'audio' && handleEnded())

// Tombol media di keyboard / notifikasi sistem.
if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', () => state().toggle())
  navigator.mediaSession.setActionHandler('pause', () => state().toggle())
  navigator.mediaSession.setActionHandler('nexttrack', () => state().next())
  navigator.mediaSession.setActionHandler('previoustrack', () => state().prev())
}

// Hentikan pemutaran lama saat file ini di-reload oleh Vite (hot reload).
import.meta.hot?.dispose(() => {
  audio.pause()
  yt?.stopVideo()
  stopPoll()
})

export const useCurrentTrack = () => usePlayer((s) => s.queue[s.index] ?? null)

/** Kontrol putar untuk sebuah daftar lagu: klik lagu = putar dari situ, klik lagu yang aktif = jeda/lanjut. */
export function useQueuePlayback(tracks: Track[], sourceId: string) {
  const currentId = usePlayer((s) => s.queue[s.index]?.id)
  const activeSource = usePlayer((s) => s.sourceId)
  const isPlaying = usePlayer((s) => s.isPlaying)
  const isCurrent = (id: string) => activeSource === sourceId && currentId === id
  return {
    currentId,
    isPlaying,
    isCurrent,
    play: (i: number) => {
      const player = usePlayer.getState()
      if (isCurrent(tracks[i].id)) player.toggle()
      else player.playQueue(tracks, i, sourceId)
    },
  }
}
