import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { playlists, type Playlist } from '../data/library'
import { useAudius } from '../lib/audius'
import { useTracks } from '../lib/itunes'
import { clickable } from '../lib/utils'
import { useNav } from '../store/nav'
import { SectionHeader } from '../components/SectionHeader'
import { Sleeve } from '../components/Sleeve'
import { Status } from '../components/Status'
import { TrackList } from '../components/TrackList'

/** Baris indeks playlist bergaya daftar isi majalah. */
function IndexRow({ playlist }: { playlist: Playlist }) {
  const go = useNav((s) => s.go)
  const i = playlists.indexOf(playlist)
  return (
    <div
      {...clickable(() => go({ name: 'playlist', id: playlist.id }))}
      className="group flex cursor-pointer items-center gap-4 border-b border-ink/15 py-4 sm:gap-6 transition hover:text-rust"
    >
      <span className="w-6 shrink-0 font-mono text-xs text-muted sm:w-8">{String(i + 1).padStart(2, '0')}</span>
      <Sleeve
        playlist={playlist}
        index={i}
        className="hidden w-0 opacity-0 transition-all duration-300 group-hover:w-14 group-hover:opacity-100 md:block"
      />
      <span className="min-w-0 flex-1 truncate font-display text-3xl font-light tracking-tight transition-transform duration-300 group-hover:translate-x-1 md:flex-none sm:text-4xl xl:text-5xl">
        {playlist.name}
      </span>
      <span className="mx-2 hidden h-px flex-1 border-b border-dotted border-ink/30 md:block" />
      <span className="hidden font-mono text-[11px] tracking-[0.2em] text-muted uppercase md:block">{playlist.query}</span>
      <ArrowRight className="size-5 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
    </div>
  )
}

export function Search() {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')

  // Tunggu pengguna berhenti mengetik (400 ms) sebelum memanggil API.
  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 400)
    return () => clearTimeout(t)
  }, [q])

  const { tracks: songs, loading, error } = useTracks(term, 40)
  const indie = useAudius(term, 20)
  const typing = q.trim() !== term
  const lists = useMemo(() => {
    const query = term.toLowerCase()
    return query ? playlists.filter((p) => p.name.toLowerCase().includes(query)) : []
  }, [term])

  return (
    <div className="px-4 pt-8 pb-20 sm:px-8 sm:pt-10">
      <label className="block">
        <span className="font-mono text-[11px] tracking-[0.25em] text-muted uppercase">Cari di katalog</span>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Judul, artis, album…"
          className="mt-3 w-full border-b-2 border-ink bg-transparent pb-3 font-display text-4xl font-light tracking-tight italic outline-none sm:text-5xl placeholder:text-ink/20 focus-visible:border-rust focus-visible:outline-none xl:text-7xl"
        />
      </label>

      {!q.trim() ? (
        <>
          <SectionHeader no="00" title="Indeks rak" note="Atau jelajahi playlist" />
          <div>
            {playlists.map((p) => (
              <IndexRow key={p.id} playlist={p} />
            ))}
          </div>
        </>
      ) : typing || (loading && indie.loading) ? (
        <div className="mt-6">
          <Status loading error={null} />
        </div>
      ) : !loading && !indie.loading && songs.length === 0 && indie.tracks.length === 0 && lists.length === 0 ? (
        error || indie.error ? (
          <div className="mt-6">
            <Status loading={false} error={error ?? indie.error} />
          </div>
        ) : (
          <p className="mt-16 font-display text-2xl text-muted italic">
            Tidak ada yang cocok dengan “{term}”. Coba kata lain?
          </p>
        )
      ) : (
        <>
          {lists.length > 0 && (
            <>
              <SectionHeader no="A" title="Playlist" note={`${lists.length} cocok`} />
              {lists.map((p) => (
                <IndexRow key={p.id} playlist={p} />
              ))}
            </>
          )}
          {(loading || error || songs.length > 0) && (
            <>
              <SectionHeader no={lists.length ? 'B' : 'A'} title="Lagu" note={songs.length ? `${songs.length} hasil` : undefined} />
              <Status loading={loading} error={error} />
              {songs.length > 0 && <TrackList tracks={songs} sourceId={`search:${term.toLowerCase()}`} />}
            </>
          )}
          {(indie.loading || indie.error || indie.tracks.length > 0) && (
            <>
              <SectionHeader
                no={lists.length ? 'C' : 'B'}
                title="Lagu penuh dari Audius"
                note={indie.tracks.length ? `${indie.tracks.length} hasil · tanpa batas` : undefined}
              />
              <Status loading={indie.loading} error={indie.error} />
              {indie.tracks.length > 0 && <TrackList tracks={indie.tracks} sourceId={`audius:${term.toLowerCase()}`} />}
            </>
          )}
        </>
      )}
    </div>
  )
}
