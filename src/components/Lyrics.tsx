import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import type { Track } from '../data/library'
import { fetchLyrics, pickVersion, type LyricLine, type LyricsResult } from '../lib/lyrics'
import { useSmoothTime } from '../lib/useSmoothTime'
import { formatTime } from '../lib/utils'
import { useCurrentTrack, usePlayer } from '../store/player'
import { useUI } from '../store/ui'
import { Cover } from './Cover'
import { SpinningDot } from './Vinyl'

/** Geseran waktu lirik per lagu (detik), diingat selama halaman terbuka. */
const offsets = new Map<string, number>()
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Panel lirik. Desktop: menutupi kolom kiri. HP: layar penuh di atas mini player. */
export function LyricsOverlay() {
  const open = useUI((s) => s.lyricsOpen)
  const close = () => useUI.getState().setLyricsOpen(false)
  const track = useCurrentTrack()
  const onYouTube = usePlayer((s) => s.engine === 'youtube')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open || !track) return null
  return (
    <section
      aria-label="Lirik"
      className={`fixed inset-0 z-30 flex flex-col overflow-hidden bg-paper lg:absolute lg:z-20 lg:pb-0 ${onYouTube ? 'pb-[17rem]' : 'pb-[4.5rem]'}`}
    >
      <LyricsPanel key={track.id} track={track} onClose={close} />
    </section>
  )
}

function LyricsPanel({ track, onClose }: { track: Track; onClose: () => void }) {
  const [result, setResult] = useState<LyricsResult | null>(null)
  const [failed, setFailed] = useState(false)
  const [offset, setOffsetState] = useState(() => offsets.get(track.id) ?? 0)
  const engine = usePlayer((s) => s.engine)
  const resolving = usePlayer((s) => s.resolving)
  const duration = usePlayer((s) => Math.round(s.duration))

  useEffect(() => {
    let alive = true
    fetchLyrics(track).then(
      (r) => alive && setResult(r),
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [track])

  const setOffset = (v: number) => {
    const rounded = Math.round(v * 10) / 10
    offsets.set(track.id, rounded)
    setOffsetState(rounded)
  }

  // Lirik tersinkron hanya cocok untuk lagu penuh; cuplikan 30 detik diambil dari tengah lagu.
  const full = !resolving && (engine === 'youtube' || Boolean(track.full))
  const version = useMemo(() => (result ? pickVersion(result.synced, duration) : null), [result, duration])
  const synced = full && version
  const mismatch = synced && duration > 0 && Math.abs(version.duration - duration) > 8

  const status = !result ? 'memuat' : synced ? 'tersinkron' : result.plain ? 'tanpa sinkron' : 'tidak tersedia'

  return (
    <>
      {track.cover && (
        <img
          src={track.cover}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-25 blur-3xl saturate-150"
        />
      )}

      <header className="relative z-10 flex items-center gap-3 border-b border-ink/15 px-4 py-3 sm:gap-4 sm:px-8">
        <Cover src={track.cover} className="size-10" />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] tracking-[0.25em] text-rust uppercase">Lirik · {status}</p>
          <p className="truncate font-display font-semibold">
            {track.title} <span className="font-normal text-muted italic">— {track.artist}</span>
          </p>
        </div>
        {synced && (
          <div className="flex items-center font-mono text-[11px]" title="Geser waktu lirik jika terlalu cepat/lambat">
            <button
              aria-label="Lirik lebih awal"
              onClick={() => setOffset(offset - 0.5)}
              className="grid size-8 place-items-center border border-ink/25 hover:border-ink"
            >
              <Minus className="size-3.5" />
            </button>
            <button onClick={() => setOffset(0)} className="w-14 text-center tabular-nums" title="Atur ulang">
              {offset > 0 ? '+' : ''}
              {offset.toFixed(1)}s
            </button>
            <button
              aria-label="Lirik lebih lambat"
              onClick={() => setOffset(offset + 0.5)}
              className="grid size-8 place-items-center border border-ink/25 hover:border-ink"
            >
              <Plus className="size-3.5" />
            </button>
          </div>
        )}
        <button aria-label="Tutup lirik" onClick={onClose} className="grid size-10 place-items-center hover:text-rust">
          <X className="size-5" />
        </button>
      </header>

      <div className="relative z-10 min-h-0 flex-1">
        {failed ? (
          <Message title="Lirik gagal dimuat." note="Periksa koneksi internet, lalu buka lagi panel ini." />
        ) : !result ? (
          <p className="flex items-center gap-3 p-8 font-mono text-xs tracking-widest text-muted uppercase">
            <SpinningDot /> Mencari lirik…
          </p>
        ) : synced ? (
          <SyncedLyrics lines={version.lines} offset={offset} />
        ) : result.plain ? (
          <PlainLyrics
            text={result.plain}
            note={
              full
                ? 'Lirik untuk lagu ini belum tersinkron dengan waktu.'
                : 'Ini cuplikan 30 detik, jadi lirik tidak bisa mengikuti lagu. Lirik bergerak otomatis saat lagu diputar penuh.'
            }
          />
        ) : result.instrumental ? (
          <Message title="Lagu instrumental." note="Tidak ada lirik. Nikmati saja musiknya." />
        ) : (
          <Message title="Lirik tidak ditemukan." note="Belum ada yang menuliskan lirik lagu ini di LRCLIB." />
        )}
      </div>

      <footer className="relative z-10 flex flex-wrap justify-between gap-x-4 border-t border-ink/15 px-4 py-2 font-mono text-[10px] tracking-[0.15em] text-muted uppercase sm:px-8">
        <span>Lirik dari LRCLIB{synced ? ' · ketuk baris untuk melompat' : ''}</span>
        {mismatch && <span className="text-rust">Versi video berbeda — setel dengan − / +</span>}
      </footer>
    </>
  )
}

function Message({ title, note }: { title: string; note: string }) {
  return (
    <div className="grid h-full place-content-center p-8 text-center">
      <p className="font-display text-4xl font-light italic sm:text-5xl">{title}</p>
      <p className="mt-3 text-muted">{note}</p>
    </div>
  )
}

function PlainLyrics({ text, note }: { text: string; note: string }) {
  return (
    <div className="h-full overflow-y-auto px-6 py-8 sm:px-12 lg:px-16">
      <p className="mb-8 max-w-xl font-mono text-[11px] tracking-[0.15em] text-rust uppercase">{note}</p>
      {text.split(/\r?\n/).map((line, i) => (
        <p key={i} className={`font-display text-2xl leading-snug sm:text-3xl ${line.trim() ? '' : 'h-6'}`}>
          {line}
        </p>
      ))}
    </div>
  )
}

/* ---------- Lirik tersinkron ---------- */

/** Ukuran & kejelasan baris berdasarkan jaraknya dari baris yang sedang dinyanyikan. */
const NEAR_SIZE = ['', 'clamp(1.15rem, 2.3vw, 1.9rem)', 'clamp(1rem, 1.7vw, 1.4rem)', '1rem', '0.95rem']
const NEAR_OPACITY = [1, 0.6, 0.38, 0.22, 0.14]

function SyncedLyrics({ lines, offset }: { lines: LyricLine[]; offset: number }) {
  const time = useSmoothTime() + offset
  let idx = -1
  for (let i = 0; i < lines.length && lines[i].t <= time; i++) idx = i

  const stageRef = useRef<HTMLDivElement>(null)
  const colRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef<(HTMLElement | null)[]>([])
  const idxRef = useRef(idx)
  idxRef.current = idx
  const [shift, setShift] = useState(0)

  // Geser kolom supaya baris aktif berada sedikit di atas tengah layar.
  const recenter = useCallback(() => {
    const stage = stageRef.current
    const i = idxRef.current
    const el = i >= 0 ? lineRefs.current[i] : introRef.current
    if (!stage || !el) return
    setShift(stage.clientHeight * 0.4 - (el.offsetTop + el.offsetHeight / 2))
  }, [])

  useLayoutEffect(recenter, [idx, recenter])
  useEffect(() => {
    // Ukuran baris beranimasi, jadi posisi dihitung ulang setiap tinggi kolom berubah.
    const ro = new ResizeObserver(recenter)
    if (colRef.current) ro.observe(colRef.current)
    if (stageRef.current) ro.observe(stageRef.current)
    return () => ro.disconnect()
  }, [recenter])

  const seek = (t: number) => usePlayer.getState().seek(Math.max(0, t - offset + 0.05))
  const first = lines[0]

  return (
    <div
      ref={stageRef}
      className="relative h-full overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_80%,transparent)]"
    >
      <div
        ref={colRef}
        className="absolute inset-x-0 top-0 flex flex-col gap-5 px-6 transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] sm:px-12 lg:px-16"
        style={{ transform: `translateY(${shift}px)` }}
      >
        <div ref={introRef} className={`transition-opacity duration-500 ${idx < 0 ? 'opacity-100' : 'opacity-0'}`}>
          {first.t > 1 && <Intro start={first.t} time={time} />}
        </div>

        {lines.map((line, i) => {
          const d = i - idx
          const setRef = (el: HTMLElement | null) => {
            lineRefs.current[i] = el
          }
          if (d === 0) {
            return <ActiveLine key={i} ref={setRef} line={line} next={lines[i + 1]} time={time} />
          }
          const far = Math.min(Math.abs(d), 4)
          return (
            <p
              key={i}
              ref={setRef}
              onClick={() => seek(line.t)}
              className="cursor-pointer font-display leading-tight tracking-tight transition-all duration-500 ease-out hover:!opacity-100 hover:text-rust"
              style={{
                fontSize: NEAR_SIZE[far],
                opacity: NEAR_OPACITY[far],
                fontWeight: d < 0 ? 500 : 350,
                filter: far >= 3 ? 'blur(0.6px)' : 'none',
              }}
            >
              {line.text || '♪'}
            </p>
          )
        })}
        <div className="h-[60vh]" />
      </div>
    </div>
  )
}

/** Hitung mundur sebelum lirik pertama. */
function Intro({ start, time }: { start: number; time: number }) {
  const left = Math.max(0, start - time)
  return (
    <div>
      <p className="font-mono text-[11px] tracking-[0.25em] text-rust uppercase">Lirik dimulai dalam</p>
      <p className="font-display text-[clamp(4rem,12vw,9rem)] leading-none font-light italic tabular-nums">
        {formatTime(left)}
      </p>
      <Breath progress={clamp(time / start, 0, 1)} />
    </div>
  )
}

/** Tiga titik yang terisi pelan-pelan selama jeda instrumental. */
function Breath({ progress, label }: { progress: number; label?: string }) {
  return (
    <div className="mt-3 flex items-center gap-3">
      {[0, 1, 2].map((i) => {
        const fill = clamp(progress * 3 - i, 0, 1)
        return (
          <span
            key={i}
            className="size-4 rounded-full bg-ink transition-transform duration-300"
            style={{ transform: `scale(${0.35 + 0.65 * fill})`, opacity: 0.25 + 0.75 * fill }}
          />
        )
      })}
      {label && <span className="ml-2 font-mono text-xs text-muted tabular-nums">{label}</span>}
    </div>
  )
}

interface ActiveLineProps {
  line: LyricLine
  next?: LyricLine
  time: number
  ref: Ref<HTMLElement>
}

/** Baris yang sedang dinyanyikan: besar, kata demi kata menyala mengikuti waktu. */
function ActiveLine({ line, next, time, ref }: ActiveLineProps) {
  const end = next ? next.t : line.t + 6
  const gap = Math.max(0.5, end - line.t)
  const elapsed = time - line.t

  // Jeda instrumental (baris kosong di LRC).
  if (!line.text) {
    return (
      <div ref={ref as Ref<HTMLDivElement>} className="py-4">
        <p className="font-display text-[clamp(2.5rem,6vw,5rem)] leading-none font-light italic text-ink/40">♪</p>
        <Breath progress={elapsed / gap} label={`${Math.ceil(Math.max(0, end - time))} dtk`} />
      </div>
    )
  }

  const words = line.text.split(/\s+/)
  // Perkiraan lama baris dinyanyikan: tidak melebihi jarak ke baris berikutnya.
  const singing = Math.min(gap - 0.15, Math.max(1.2, line.text.length * 0.085 + 0.6))
  const weights = words.map((w) => w.length + 1)
  const total = weights.reduce((a, b) => a + b, 0)

  // Ukuran mengikuti irama: baris pendek / nada panjang lebih besar, baris panjang & cepat lebih kecil.
  const lengthFactor = line.text.length < 16 ? 1.25 : line.text.length < 30 ? 1 : line.text.length < 46 ? 0.84 : 0.72
  const holdFactor = clamp(0.92 + (gap - 2.5) / 12, 0.92, 1.18)
  const waiting = elapsed > singing + 1.5 && end - time > 2.5

  let acc = 0
  return (
    <div ref={ref as Ref<HTMLDivElement>}>
      <p className="mb-2 font-mono text-[10px] tracking-[0.3em] text-rust tabular-nums">● {formatTime(line.t)}</p>
      <p
        className="font-display leading-[1.02] tracking-tight transition-[font-size] duration-500"
        style={{ fontSize: `calc(clamp(2.1rem, 4.8vw, 5rem) * ${lengthFactor * holdFactor})` }}
      >
        {words.map((word, i) => {
          const startAt = (acc / total) * singing
          acc += weights[i]
          const length = (weights[i] / total) * singing
          const p = clamp((elapsed - startAt) / length, 0, 1)
          return (
            <span key={i}>
              {i > 0 && ' '}
              <span className="inline-block transition-[font-weight] duration-150" style={wordStyle(p)}>
                {word}
              </span>
            </span>
          )
        })}
      </p>
      {waiting && <Breath progress={(elapsed - singing) / (gap - singing)} label={`${Math.ceil(end - time)} dtk`} />}
    </div>
  )
}

/** Gaya tiap kata: belum (pudar & tipis) → sedang (miring, oranye, melompat) → sudah (tebal). */
function wordStyle(p: number): CSSProperties {
  if (p <= 0) return { color: 'rgb(27 24 21 / 0.22)', fontWeight: 350 }
  if (p >= 1) return { color: 'var(--color-ink)', fontWeight: 620 }
  const bump = Math.sin(Math.PI * p)
  return {
    color: 'var(--color-rust)',
    fontWeight: 350 + 270 * p,
    fontStyle: 'italic',
    transform: `translateY(${-0.07 * bump}em) scale(${1 + 0.1 * bump})`,
  }
}
