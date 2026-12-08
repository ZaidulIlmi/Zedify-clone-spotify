import type { MouseEvent } from 'react'
import { Pause, Play } from 'lucide-react'
import type { Playlist } from '../data/library'
import { loadPlaylist } from '../lib/catalog'
import { usePlayer } from '../store/player'

interface PlayButtonProps {
  playing: boolean
  onClick: () => void
  /** round = tombol bulat kecil, pill = tombol berlabel "Putar". */
  variant?: 'round' | 'pill'
  className?: string
}

export function PlayButton({ playing, onClick, variant = 'round', className = '' }: PlayButtonProps) {
  const label = playing ? 'Jeda' : 'Putar'
  const Icon = playing ? Pause : Play
  const handle = (e: MouseEvent) => {
    e.stopPropagation()
    onClick()
  }

  if (variant === 'pill') {
    return (
      <button
        onClick={handle}
        className={`inline-flex items-center gap-3 rounded-full bg-rust py-3 pr-7 pl-5 font-mono text-xs tracking-[0.2em] text-paper uppercase transition hover:bg-ink ${className}`}
      >
        <Icon className="size-4" fill="currentColor" />
        {label}
      </button>
    )
  }

  return (
    <button
      aria-label={label}
      onClick={handle}
      className={`grid size-11 place-items-center rounded-full bg-ink text-paper shadow-lg shadow-ink/30 transition hover:bg-rust ${className}`}
    >
      <Icon className={`size-4 ${playing ? '' : 'translate-x-px'}`} fill="currentColor" />
    </button>
  )
}

/** Tombol play untuk playlist: memuat lagunya lalu memutar dari awal, atau jeda/lanjut jika sedang aktif. */
export function PlaylistPlayButton({
  playlist,
  ...rest
}: { playlist: Playlist } & Omit<PlayButtonProps, 'playing' | 'onClick'>) {
  const isSource = usePlayer((s) => s.sourceId === playlist.id)
  const isPlaying = usePlayer((s) => s.isPlaying)
  return (
    <PlayButton
      {...rest}
      playing={isSource && isPlaying}
      onClick={() => {
        if (isSource) {
          usePlayer.getState().toggle()
          return
        }
        loadPlaylist(playlist).then(
          (tracks) => usePlayer.getState().playQueue(tracks, 0, playlist.id),
          () => {},
        )
      }}
    />
  )
}
