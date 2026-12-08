import { Shuffle } from 'lucide-react'
import { playlists } from '../data/library'
import { usePlaylistTracks } from '../lib/catalog'
import { usePlayer } from '../store/player'
import { PlaylistPlayButton } from '../components/PlayButton'
import { Sleeve } from '../components/Sleeve'
import { Status } from '../components/Status'
import { TrackList } from '../components/TrackList'
import { Vinyl } from '../components/Vinyl'

function totalLength(ms: number) {
  const min = Math.round(ms / 60000)
  const h = Math.floor(min / 60)
  if (!h) return `${min} mnt`
  return min % 60 ? `${h} jam ${min % 60} mnt` : `${h} jam`
}

export function PlaylistView({ id }: { id: string }) {
  const index = playlists.findIndex((x) => x.id === id)
  const p = playlists[index]
  const { tracks, loading, error } = usePlaylistTracks(p)
  const isSource = usePlayer((s) => s.sourceId === id)
  const isPlaying = usePlayer((s) => s.isPlaying)
  if (!p) return <p className="p-8 font-display text-xl italic">Playlist tidak ditemukan.</p>

  const shufflePlay = () => {
    if (!tracks.length) return
    const player = usePlayer.getState()
    if (!player.shuffle) player.toggleShuffle()
    player.playQueue(tracks, Math.floor(Math.random() * tracks.length), p.id)
  }

  return (
    <div className="px-4 pb-20 sm:px-8">
      <header className="grid items-end gap-8 border-b-2 border-ink py-8 sm:gap-12 sm:py-10 md:grid-cols-[minmax(0,16rem)_1fr] xl:grid-cols-[minmax(0,20rem)_1fr]">
        <div className="relative mr-[22%] max-w-[12rem] md:max-w-none">
          <Vinyl spinning={isSource && isPlaying} className="absolute inset-[3%] translate-x-[30%]" />
          <Sleeve playlist={p} index={index} className="relative" />
        </div>
        <div className="min-w-0">
          <p className="font-mono text-[11px] tracking-[0.25em] text-rust uppercase">
            Playlist No.{String(index + 1).padStart(2, '0')}
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[0.9] font-semibold tracking-tight break-words sm:text-6xl xl:text-8xl">{p.name}</h1>
          <p className="mt-4 max-w-lg font-display text-lg text-muted italic sm:text-xl">{p.description}</p>
          <p className="mt-5 font-mono text-[11px] tracking-[0.2em] text-muted uppercase">
            {p.source === 'audius' ? 'Dari Audius · selalu lagu penuh' : 'Kurasi Zedify'}
            {!loading && !error && (
              <>
                {' · '}
                {tracks.length} lagu · {totalLength(tracks.reduce((sum, t) => sum + (t.durationMs ?? 0), 0))}
              </>
            )}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <PlaylistPlayButton playlist={p} variant="pill" />
            <button
              onClick={shufflePlay}
              disabled={!tracks.length}
              className="inline-flex items-center gap-2.5 rounded-full border border-ink/40 py-3 pr-6 pl-5 font-mono text-xs tracking-[0.2em] uppercase transition hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-40"
            >
              <Shuffle className="size-4" /> Acak
            </button>
          </div>
        </div>
      </header>

      <div className="mt-8">
        <Status loading={loading} error={error} />
        {tracks.length > 0 && <TrackList tracks={tracks} sourceId={p.id} />}
      </div>
    </div>
  )
}
