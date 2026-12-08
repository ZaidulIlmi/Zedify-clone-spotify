import { useEffect, useRef } from 'react'
import { Deck } from './components/Deck'
import { LyricsOverlay } from './components/Lyrics'
import { Masthead } from './components/Masthead'
import { Home } from './pages/Home'
import { PlaylistView } from './pages/PlaylistView'
import { Search } from './pages/Search'
import { useView } from './store/nav'
import { usePlayer } from './store/player'

export default function App() {
  const view = useView()
  const hasTrack = usePlayer((s) => s.index >= 0)
  const onYouTube = usePlayer((s) => s.engine === 'youtube')
  const mainRef = useRef<HTMLElement>(null)

  // Kembali ke atas setiap pindah halaman.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [view])

  // Spasi = putar/jeda (kecuali saat mengetik atau fokus di tombol).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      const target = e.target as HTMLElement
      if (target.closest('input, textarea, button, [role="button"], [role="slider"]')) return
      e.preventDefault()
      usePlayer.getState().toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="flex h-dvh">
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Masthead />
        <main
          ref={mainRef}
          // Di HP, beri ruang untuk mini player (dan video YouTube) di bawah layar.
          className={`min-h-0 flex-1 overflow-y-auto lg:pb-0 ${hasTrack ? (onYouTube ? 'pb-[18rem]' : 'pb-20') : ''}`}
        >
          {view.name === 'home' && <Home />}
          {view.name === 'search' && <Search />}
          {view.name === 'playlist' && <PlaylistView key={view.id} id={view.id} />}
        </main>
        <LyricsOverlay />
      </div>
      <Deck />
    </div>
  )
}
