import { ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PLAYLIST_SIZE, playlists } from '../data/library'
import { useAudius } from '../lib/audius'
import { useTracks } from '../lib/itunes'
import { clickable, formatTime } from '../lib/utils'
import { useNav } from '../store/nav'
import { useQueuePlayback } from '../store/player'
import { Cover } from '../components/Cover'
import { PlaylistPlayButton } from '../components/PlayButton'
import { SectionHeader } from '../components/SectionHeader'
import { Sleeve } from '../components/Sleeve'
import { SleeveCard } from '../components/SleeveCard'
import { Status } from '../components/Status'
import { SpinningDot, Vinyl } from '../components/Vinyl'

type Couplet = [string, string]

interface Edition {
  /** Kata setelah "Selamat". */
  time: 'pagi' | 'siang' | 'sore' | 'malam'
  /** Nama edisi di baris tanggal. */
  name: string
  /** Mulai berlaku dari jam ini (0–23). */
  from: number
  verses: Couplet[]
}

/** Hari dibagi enam suasana; tiap suasana punya beberapa bait yang bergantian setiap hari. */
const EDITIONS: Edition[] = [
  {
    time: 'malam', name: 'Larut', from: 0,
    verses: [
      ['Dunia sudah terlelap,', 'tinggal kau dan desis jarum di atas piringan.'],
      ['Di jam begini, lagu sedih terdengar lebih jujur.', 'Tak apa, putar saja.'],
      ['Bintang tak pernah minta ditemani,', 'tapi malam ini biar lagu yang menemanimu.'],
      ['Sunyi terlalu nyaring selarut ini;', 'redam dengan suara yang kau sayangi.'],
    ],
  },
  {
    time: 'pagi', name: 'Fajar', from: 4,
    verses: [
      ['Langit belum sepenuhnya bangun.', 'Biar nada pertama yang membukakan tirainya.'],
      ['Embun masih betah di kaca jendela;', 'putar pelan saja, dunia belum siap bersuara.'],
      ['Jalanan masih lengang, lampu kota mulai padam.', 'Waktu yang pas untuk lagu yang tak tergesa.'],
    ],
  },
  {
    time: 'pagi', name: 'Pagi', from: 6,
    verses: [
      ['Kopi mengepul, cahaya menyelinap di sela tirai;', 'biar lagu pertama yang menyapamu lebih dulu.'],
      ['Hari masih selembar kertas kosong.', 'Tulis halaman pertamanya dengan sebuah lagu.'],
      ['Matahari jatuh miring di lantai kamar;', 'ikuti iramanya, pelan-pelan saja.'],
    ],
  },
  {
    time: 'siang', name: 'Siang', from: 11,
    verses: [
      ['Matahari tepat di atas kepala,', 'sejenak berteduhlah di dalam lagu.'],
      ['Di tengah riuh jam kerja,', 'ada tiga menit yang hanya milikmu.'],
      ['Siang yang terik butuh jeda;', 'biar reff yang jadi angin sepoi-sepoi.'],
    ],
  },
  {
    time: 'sore', name: 'Senja', from: 15,
    verses: [
      ['Langit mulai jingga, bayangan memanjang di aspal;', 'putar sesuatu yang hangat.'],
      ['Matahari pamit perlahan,', 'dan setiap lagu terdengar seperti jalan pulang.'],
      ['Teh sore, angin dari jendela,', 'dan satu piringan yang berputar tanpa terburu-buru.'],
    ],
  },
  {
    time: 'malam', name: 'Malam', from: 18,
    verses: [
      ['Lampu diredupkan, jarum diturunkan;', 'biar malam yang memilih lagu berikutnya.'],
      ['Kota menyalakan lampunya satu per satu.', 'Nyalakan juga satu lagu untukmu.'],
      ['Hari sudah tuntas dikerjakan;', 'kini giliran telinga yang beristirahat.'],
    ],
  },
]

function edition(now: Date) {
  const h = now.getHours()
  const e = [...EDITIONS].reverse().find((x) => h >= x.from) ?? EDITIONS[0]
  // Bait berganti setiap hari, tapi tetap sama selama satu hari (tidak berubah saat halaman dibuka ulang).
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000)
  return { ...e, verse: e.verses[day % e.verses.length] }
}

/** Jam sekarang, diperbarui setiap menit supaya sapaan ikut berganti tanpa perlu refresh. */
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

/** Playlist pilihan hari ini, berganti setiap hari. */
function Featured() {
  const go = useNav((s) => s.go)
  const day = Math.floor(Date.now() / 86_400_000)
  const index = day % playlists.length
  const p = playlists[index]
  return (
    <section className="grid items-center gap-8 border-b border-ink/20 py-8 sm:gap-10 sm:py-10 md:grid-cols-[minmax(0,17rem)_1fr]">
      <div className="relative mr-[18%] max-w-[13rem] md:max-w-none">
        <Vinyl className="absolute inset-[3%] translate-x-[28%]" />
        <Sleeve playlist={p} index={index} className="relative" />
      </div>
      <div>
        <p className="font-mono text-[11px] tracking-[0.25em] text-rust uppercase">Pilihan redaksi hari ini</p>
        <h2 className="mt-3 font-display text-4xl leading-[0.95] sm:text-5xl font-semibold tracking-tight">{p.name}</h2>
        <p className="mt-3 max-w-md font-display text-lg text-muted italic">{p.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <PlaylistPlayButton playlist={p} variant="pill" />
          <button
            onClick={() => go({ name: 'playlist', id: p.id })}
            className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.2em] uppercase underline decoration-ink/30 underline-offset-4 hover:decoration-rust"
          >
            Lihat isi <ArrowUpRight className="size-3.5" />
          </button>
        </div>
      </div>
    </section>
  )
}

type Loaded = ReturnType<typeof useTracks>

/** Tangga lagu bernomor, dua kolom. */
function Chart({ result, sourceId }: { result: Loaded; sourceId: string }) {
  const { tracks, loading, error } = result
  const shown = tracks.slice(0, 10)
  const { currentId, isPlaying, isCurrent, play } = useQueuePlayback(shown, sourceId)
  if (loading || error) return <Status loading={loading} error={error} />

  return (
    <ol className="grid gap-x-12 md:grid-flow-col md:grid-cols-2 md:grid-rows-5">
      {shown.map((t, i) => {
        const active = t.id === currentId
        return (
          <li
            key={t.id}
            {...clickable(() => play(i))}
            className="group flex cursor-pointer items-center gap-3 border-b border-ink/15 py-3 sm:gap-5 transition hover:bg-paper-2"
          >
            <span
              className={`w-9 text-right font-display text-3xl sm:w-12 sm:text-4xl leading-none font-light tabular-nums ${active ? 'text-rust' : 'text-ink/35 group-hover:text-ink'}`}
            >
              {i + 1}
            </span>
            <Cover src={t.cover} className="size-12 shadow-sm" />
            <div className="min-w-0 flex-1">
              <p className={`truncate font-medium ${active ? 'text-rust' : ''}`}>{t.title}</p>
              <p className="truncate text-sm text-muted">{t.artist}</p>
            </div>
            {active ? (
              <SpinningDot spinning={isCurrent(t.id) && isPlaying} />
            ) : (
              <span className="font-mono text-xs text-muted tabular-nums">
                {formatTime(t.durationMs ? t.durationMs / 1000 : undefined)}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Deretan sampul album yang bisa digeser; piringan mengintip ke atas saat disorot. */
function CoverStrip({ result, sourceId }: { result: Loaded; sourceId: string }) {
  const { tracks, loading, error } = result
  const shown = tracks.slice(0, 14)
  const { currentId, isPlaying, isCurrent, play } = useQueuePlayback(shown, sourceId)
  if (loading || error) return <Status loading={loading} error={error} />

  return (
    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pt-10 pb-4 sm:-mx-8 sm:gap-6 sm:px-8">
      {shown.map((t, i) => {
        const active = t.id === currentId
        return (
          <div key={t.id} {...clickable(() => play(i))} className="group w-36 shrink-0 cursor-pointer sm:w-44">
            <div className="relative">
              <Vinyl
                cover={t.cover}
                spinning={isCurrent(t.id) && isPlaying}
                className={`absolute inset-[4%] transition-transform duration-500 ease-out ${active ? '-translate-y-[22%]' : 'group-hover:-translate-y-[22%]'}`}
              />
              <Cover src={t.cover} className="relative aspect-square w-full shadow-[0_10px_24px_-10px_rgb(27_24_21/0.6)]" />
            </div>
            <p className={`mt-3 truncate text-sm font-medium ${active ? 'text-rust' : ''}`}>{t.title}</p>
            <p className="truncate text-xs text-muted">{t.artist}</p>
          </div>
        )
      })}
    </div>
  )
}

export function Home() {
  const indonesia = useTracks('pop indonesia', PLAYLIST_SIZE)
  const world = useTracks('top hits', PLAYLIST_SIZE)
  const audius = useAudius('trending', PLAYLIST_SIZE)
  const now = useNow()
  const { time, name, verse } = edition(now)
  const date = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now)

  return (
    <div className="px-4 pb-20 sm:px-8">
      <section className="border-b border-ink/20 pt-8 pb-8 sm:pt-10 sm:pb-10">
        <p className="font-mono text-[11px] tracking-[0.25em] text-muted uppercase">
          {date} — Edisi {name}
        </p>
        <h1 className="mt-4 font-display text-[3.4rem] leading-[0.88] font-light tracking-tight sm:text-7xl xl:text-[7.5rem]">
          Selamat <em className="font-normal text-rust">{time}</em>.
        </h1>
        <p className="mt-6 flex max-w-xl gap-3 font-display text-[1.05rem] leading-snug text-muted italic sm:gap-4 sm:text-xl">
          <span aria-hidden className="mt-[0.6em] h-px w-5 shrink-0 bg-rust sm:w-8" />
          <span className="text-pretty">
            <span className="block">{verse[0]}</span>
            <span className="block text-ink/80">{verse[1]}</span>
          </span>
        </p>
      </section>

      <Featured />

      <SectionHeader no="01" title="Rak piringan" note={`${playlists.length} playlist`} />
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 sm:gap-y-12 md:grid-cols-3 2xl:grid-cols-4">
        {playlists.map((p, i) => (
          <SleeveCard key={p.id} playlist={p} index={i} />
        ))}
      </div>

      <SectionHeader no="02" title="Lagi ramai di Indonesia" note="10 teratas" />
      <Chart result={indonesia} sourceId="home:chart" />

      <SectionHeader no="03" title="Dari seluruh dunia" note="Geser →" />
      <CoverStrip result={world} sourceId="home:global" />

      <SectionHeader no="04" title="Selalu penuh, tanpa batas" note="Independen · via Audius" />
      <p className="-mt-3 mb-2 max-w-xl font-display text-base sm:text-lg text-muted italic">
        Musisi independen yang membagikan karyanya secara bebas. Diputar utuh, tanpa kuota.
      </p>
      <CoverStrip result={audius} sourceId="home:audius" />
    </div>
  )
}
