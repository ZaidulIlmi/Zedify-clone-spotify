import type { Playlist } from '../data/library'
import { clickable } from '../lib/utils'
import { useNav } from '../store/nav'
import { usePlayer } from '../store/player'
import { PlaylistPlayButton } from './PlayButton'
import { Sleeve } from './Sleeve'
import { Vinyl } from './Vinyl'

/** Sampul playlist; piringannya mengintip keluar saat disorot atau sedang diputar. */
export function SleeveCard({ playlist, index }: { playlist: Playlist; index: number }) {
  const go = useNav((s) => s.go)
  const isSource = usePlayer((s) => s.sourceId === playlist.id)
  const isPlaying = usePlayer((s) => s.isPlaying)
  const out = isSource ? 'translate-x-[22%]' : 'group-hover:translate-x-[22%] group-focus-visible:translate-x-[22%]'

  return (
    <div {...clickable(() => go({ name: 'playlist', id: playlist.id }))} className="group cursor-pointer">
      <div className="relative mr-[14%]">
        <Vinyl
          spinning={isSource && isPlaying}
          className={`absolute inset-[3%] transition-transform duration-500 ease-out ${out}`}
        />
        <Sleeve playlist={playlist} index={index} className="relative transition-transform duration-300 group-hover:-rotate-1" />
        <PlaylistPlayButton
          playlist={playlist}
          className="absolute bottom-3 left-3 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100"
        />
      </div>
      <p className="mt-4 line-clamp-2 font-display text-[0.95rem] leading-snug text-muted italic">{playlist.description}</p>
    </div>
  )
}
