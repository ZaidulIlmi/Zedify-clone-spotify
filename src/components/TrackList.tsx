import { Fragment } from 'react'
import { Play } from 'lucide-react'
import type { Track } from '../data/library'
import { clickable, formatTime } from '../lib/utils'
import { useQueuePlayback } from '../store/player'
import { Cover } from './Cover'
import { SpinningDot } from './Vinyl'

const cols =
  'grid grid-cols-[2rem_minmax(0,1fr)_3rem] sm:grid-cols-[2.75rem_minmax(0,1fr)_3.5rem] md:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,16rem)_3.5rem] items-center gap-3 sm:gap-5'

/** Daftar lagu bergaya tracklist piringan: Sisi A dan Sisi B. */
export function TrackList({ tracks, sourceId }: { tracks: Track[]; sourceId: string }) {
  const { currentId, isPlaying, isCurrent, play } = useQueuePlayback(tracks, sourceId)
  const half = tracks.length > 8 ? Math.ceil(tracks.length / 2) : tracks.length

  return (
    <div>
      <div className={`${cols} border-b border-ink pb-2 font-mono text-[10px] tracking-[0.2em] text-muted uppercase`}>
        <span>No.</span>
        <span>Judul</span>
        <span className="hidden md:block">Album</span>
        <span className="text-right">Durasi</span>
      </div>
      {tracks.map((t, i) => (
        <Fragment key={t.id}>
          {i === half && <SideLabel side="B" />}
          {i === 0 && half < tracks.length && <SideLabel side="A" />}
          <TrackRow
            track={t}
            label={`${i < half ? 'A' : 'B'}${(i < half ? i : i - half) + 1}`}
            active={t.id === currentId}
            playing={isCurrent(t.id) && isPlaying}
            onPlay={() => play(i)}
          />
        </Fragment>
      ))}
    </div>
  )
}

function SideLabel({ side }: { side: 'A' | 'B' }) {
  return (
    <div className="flex items-center gap-3 pt-6 pb-2 font-mono text-[10px] tracking-[0.3em] text-rust uppercase">
      Sisi {side}
      <span className="h-px flex-1 bg-rust/40" />
    </div>
  )
}

interface RowProps {
  track: Track
  label: string
  active: boolean
  playing: boolean
  onPlay: () => void
}

function TrackRow({ track, label, active, playing, onPlay }: RowProps) {
  const duration = track.durationMs != null ? track.durationMs / 1000 : undefined
  return (
    <div
      {...clickable(onPlay)}
      className={`${cols} group cursor-pointer border-b border-dashed border-ink/15 py-2.5 transition hover:bg-paper-2`}
    >
      <span className="pl-1 font-mono text-xs text-muted">
        {active ? (
          <SpinningDot spinning={playing} />
        ) : (
          <>
            <span className="group-hover:hidden">{label}</span>
            <Play className="hidden size-3.5 text-ink group-hover:block" fill="currentColor" />
          </>
        )}
      </span>
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <Cover src={track.cover} className="size-11 shadow-sm" />
        <div className="min-w-0">
          <p className={`truncate font-medium ${active ? 'text-rust' : ''}`}>{track.title}</p>
          <p className="truncate text-sm text-muted">{track.artist}</p>
        </div>
      </div>
      <span className="hidden truncate font-display text-sm text-muted italic md:block">{track.album}</span>
      <span className="text-right font-mono text-xs text-muted tabular-nums">{formatTime(duration)}</span>
    </div>
  )
}
