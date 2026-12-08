import type { ReactNode } from 'react'
import { ChevronDown, MicVocal, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume1, Volume2, VolumeX } from 'lucide-react'
import { formatTime } from '../lib/utils'
import { youtubeQuotaBlocked } from '../lib/youtube'
import { useCurrentTrack, usePlayer } from '../store/player'
import { useUI } from '../store/ui'
import { hideBroken } from './Cover'
import { Slider } from './Slider'
import { Vinyl } from './Vinyl'
import { YouTubeMini } from './YouTubeMini'

interface DeckBtnProps {
  label: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
  children: ReactNode
}

function DeckBtn({ label, onClick, active, disabled, children }: DeckBtnProps) {
  return (
    <button
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`grid size-9 place-items-center transition disabled:pointer-events-none disabled:opacity-30 ${active ? 'text-rust' : 'text-paper/55 hover:text-paper'}`}
    >
      {children}
    </button>
  )
}

/** Lengan jarum turntable: turun ke piringan saat lagu diputar. */
function Tonearm({ down }: { down: boolean }) {
  return (
    <div
      className="absolute -top-3 -right-5 h-[78%] w-6 origin-[50%_12px] transition-transform duration-700 ease-out"
      style={{ transform: `rotate(${down ? 24 : 2}deg)` }}
      aria-hidden
    >
      <div className="absolute top-0 left-1/2 size-6 -translate-x-1/2 rounded-full border-4 border-ink-2 bg-paper/70" />
      <div className="absolute top-5 bottom-5 left-1/2 w-[3px] -translate-x-1/2 bg-gradient-to-b from-paper/80 to-paper/50" />
      <div className="absolute bottom-0 left-1/2 h-6 w-3.5 -translate-x-1/2 rotate-[18deg] bg-rust" />
    </div>
  )
}

const player = () => usePlayer.getState()

/** Buka/tutup lirik. Di HP, pemutar layar penuh ditutup supaya lirik terlihat. */
function toggleLyrics() {
  const ui = useUI.getState()
  ui.setLyricsOpen(!ui.lyricsOpen)
  ui.setDeckExpanded(false)
}

/** Tiga lagu berikutnya di antrean (urutan normal, tanpa mode acak). */
function UpNext() {
  const queue = usePlayer((s) => s.queue)
  const index = usePlayer((s) => s.index)
  const shuffle = usePlayer((s) => s.shuffle)
  const upcoming = queue.slice(index + 1, index + 4)
  if (!upcoming.length) return null

  return (
    <section className="mt-8 px-7 pb-7">
      <p className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.25em] text-paper/45 uppercase">
        {shuffle ? 'Antrean (acak aktif)' : 'Berikutnya'}
        <span className="h-px flex-1 bg-paper/15" />
      </p>
      <ol>
        {upcoming.map((t, i) => (
          <li key={t.id}>
            <button
              onClick={() => player().playQueue(queue, index + 1 + i, player().sourceId)}
              className="group flex w-full items-center gap-3 border-b border-paper/10 py-2.5 text-left"
            >
              <span className="w-4 font-mono text-[10px] text-paper/35">{i + 1}</span>
              <span className="size-9 shrink-0 bg-paper/10">
                {t.cover && (
                  <img src={t.cover} alt="" onError={hideBroken} className="size-full object-cover opacity-80 group-hover:opacity-100" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-paper/80 group-hover:text-paper">{t.title}</span>
                <span className="block truncate text-xs text-paper/40">{t.artist}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Panel pemutar di sisi kanan, bergaya turntable. */
export function Deck() {
  const track = useCurrentTrack()
  const isPlaying = usePlayer((s) => s.isPlaying)
  const currentTime = usePlayer((s) => s.currentTime)
  const duration = usePlayer((s) => s.duration)
  const volume = usePlayer((s) => s.volume)
  const muted = usePlayer((s) => s.muted)
  const shuffle = usePlayer((s) => s.shuffle)
  const repeat = usePlayer((s) => s.repeat)
  const engine = usePlayer((s) => s.engine)
  const resolving = usePlayer((s) => s.resolving)
  const expanded = useUI((s) => s.deckExpanded)
  const setExpanded = useUI((s) => s.setDeckExpanded)
  const lyricsOpen = useUI((s) => s.lyricsOpen)

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2
  const full = Boolean(track) && !resolving && (engine === 'youtube' || Boolean(track?.full))
  const status = !track
    ? 'Siaga'
    : resolving
      ? 'Mencari lagu penuh…'
      : engine === 'youtube'
        ? 'Lagu penuh · YouTube'
        : track.full
          ? 'Lagu penuh · Audius'
          : youtubeQuotaBlocked()
            ? 'Cuplikan · kuota YouTube habis'
            : 'Cuplikan 30 dtk'

  // Di HP: deck tampil sebagai mini player di bawah; `expanded` = layar penuh.
  // Di desktop (lg ke atas): kolom tetap di kanan, `expanded` tidak berpengaruh.
  return (
    <aside
      className={`fixed inset-x-0 bottom-0 z-40 flex-col bg-ink text-paper lg:static lg:flex lg:w-[340px] lg:shrink-0 lg:overflow-y-auto xl:w-[380px] ${expanded ? 'top-0 overflow-y-auto' : ''} ${track ? 'flex' : 'hidden'}`}
    >
      <div className={`order-1 pb-6 lg:pb-0 ${expanded ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'}`}>
      <div className="flex items-center justify-between px-5 pt-4 lg:hidden">
        <button
          onClick={() => setExpanded(false)}
          aria-label="Tutup pemutar"
          className="grid size-10 place-items-center text-paper/70 hover:text-paper"
        >
          <ChevronDown className="size-6" />
        </button>
        <span className="font-mono text-[10px] tracking-[0.25em] text-paper/45 uppercase">Zedify</span>
        <span className="size-10" />
      </div>

      <div className="flex items-center justify-between px-7 pt-4 font-mono text-[10px] tracking-[0.25em] uppercase lg:pt-6">
        <span className="text-paper/45">Sedang diputar</span>
        <span className={full ? 'text-rust' : 'text-paper/45'}>{status}</span>
      </div>

      <div className="relative mx-auto mt-8 w-[62%] max-w-xs lg:w-[68%]">
        <Vinyl cover={track?.cover} spinning={isPlaying} />
        <Tonearm down={isPlaying} />
      </div>

      <div className="mt-8 px-7">
        {track ? (
          <>
            <h2 className="line-clamp-2 font-display text-[1.75rem] leading-[1.05] font-semibold tracking-tight">
              {track.title}
            </h2>
            <p className="mt-2 truncate text-paper/70">{track.artist}</p>
            <p className="truncate font-display text-sm text-paper/40 italic">{track.album}</p>
          </>
        ) : (
          <>
            <h2 className="font-display text-[1.75rem] leading-[1.05] font-light italic">Belum ada piringan.</h2>
            <p className="mt-2 text-sm text-paper/50">Pilih lagu atau playlist untuk mulai memutar.</p>
          </>
        )}
      </div>

      <div className="mt-6 px-7">
        <Slider label="Posisi lagu" value={currentTime} max={duration || 0} onChange={(v) => player().seek(v)} />
        <div className="mt-1 flex justify-between font-mono text-[10px] text-paper/45 tabular-nums">
          <span>{track ? formatTime(currentTime) : '-:--'}</span>
          <span>{track ? formatTime(duration || undefined) : '-:--'}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between px-5">
        <DeckBtn label="Acak" active={shuffle} onClick={() => player().toggleShuffle()}>
          <Shuffle className="size-4" />
        </DeckBtn>
        <DeckBtn label="Sebelumnya" disabled={!track} onClick={() => player().prev()}>
          <SkipBack className="size-5" fill="currentColor" />
        </DeckBtn>
        <button
          aria-label={isPlaying ? 'Jeda' : 'Putar'}
          disabled={!track}
          onClick={() => player().toggle()}
          className="grid size-16 place-items-center rounded-full bg-rust text-paper transition hover:scale-105 hover:bg-paper hover:text-ink disabled:opacity-30"
        >
          {isPlaying ? (
            <Pause className="size-6" fill="currentColor" />
          ) : (
            <Play className="size-6 translate-x-0.5" fill="currentColor" />
          )}
        </button>
        <DeckBtn label="Berikutnya" disabled={!track} onClick={() => player().next()}>
          <SkipForward className="size-5" fill="currentColor" />
        </DeckBtn>
        <DeckBtn
          label={repeat === 'one' ? 'Ulangi satu lagu' : repeat === 'all' ? 'Ulangi semua' : 'Ulangi'}
          active={repeat !== 'off'}
          onClick={() => player().cycleRepeat()}
        >
          {repeat === 'one' ? <Repeat1 className="size-4" /> : <Repeat className="size-4" />}
        </DeckBtn>
      </div>

      {/* Volume di HP diatur dengan tombol fisik, jadi slider hanya di desktop. */}
      <div className="mt-5 hidden items-center gap-3 px-7 lg:flex">
        <button
          aria-label={muted ? 'Bunyikan' : 'Bisukan'}
          onClick={() => player().toggleMute()}
          className="text-paper/55 transition hover:text-paper"
        >
          <VolumeIcon className="size-4" />
        </button>
        <Slider label="Volume" value={muted ? 0 : volume} max={1} live onChange={(v) => player().setVolume(v)} />
      </div>

      <div className="mt-6 px-7">
        <button
          onClick={() => toggleLyrics()}
          aria-pressed={lyricsOpen}
          className={`flex w-full items-center justify-center gap-2.5 rounded-full border py-2.5 font-mono text-[11px] tracking-[0.25em] uppercase transition ${lyricsOpen ? 'border-rust bg-rust text-paper' : 'border-paper/25 text-paper/75 hover:border-paper hover:text-paper'}`}
        >
          <MicVocal className="size-4" />
          {lyricsOpen ? 'Tutup lirik' : 'Lirik'}
        </button>
      </div>

      {engine !== 'youtube' && <UpNext />}
      </div>

      <YouTubeMini expanded={expanded} />
      {!expanded && <MiniBar onOpen={() => setExpanded(true)} />}
    </aside>
  )
}

/** Mini player di bawah layar HP. */
function MiniBar({ onOpen }: { onOpen: () => void }) {
  const track = useCurrentTrack()
  const isPlaying = usePlayer((s) => s.isPlaying)
  const resolving = usePlayer((s) => s.resolving)
  const pct = usePlayer((s) => (s.duration ? Math.min(100, (s.currentTime / s.duration) * 100) : 0))
  const lyricsOpen = useUI((s) => s.lyricsOpen)
  if (!track) return null

  return (
    <div className="relative order-3 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="absolute inset-x-0 top-0 h-0.5 bg-paper/15">
        <div className="h-full bg-rust" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center gap-3 px-4 py-2.5">
        <button onClick={onOpen} aria-label="Buka pemutar" className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Vinyl cover={track.cover} spinning={isPlaying} className="size-11 shrink-0" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{track.title}</span>
            <span className="block truncate text-xs text-paper/55">{resolving ? 'Mencari lagu penuh…' : track.artist}</span>
          </span>
        </button>
        <button
          aria-label="Lirik"
          aria-pressed={lyricsOpen}
          onClick={() => toggleLyrics()}
          className={`grid size-10 shrink-0 place-items-center ${lyricsOpen ? 'text-rust' : 'text-paper/70'}`}
        >
          <MicVocal className="size-5" />
        </button>
        <button
          aria-label={isPlaying ? 'Jeda' : 'Putar'}
          onClick={() => player().toggle()}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-rust text-paper"
        >
          {isPlaying ? <Pause className="size-5" fill="currentColor" /> : <Play className="size-5 translate-x-px" fill="currentColor" />}
        </button>
        <button
          aria-label="Berikutnya"
          onClick={() => player().next()}
          className="grid size-10 shrink-0 place-items-center text-paper/70"
        >
          <SkipForward className="size-5" fill="currentColor" />
        </button>
      </div>
    </div>
  )
}
