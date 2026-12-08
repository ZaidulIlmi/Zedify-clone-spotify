import { useEffect, useRef } from 'react'
import { youtubeHost } from '../lib/youtube'
import { usePlayer } from '../store/player'

/**
 * Tempat video YouTube diputar. Aturan YouTube mewajibkan pemutar tetap terlihat
 * dengan ukuran minimal 200×200 px, jadi pemutar ini tidak disembunyikan selama dipakai,
 * termasuk di HP (tampil di atas mini player).
 *
 * Komponen ini hanya dirender sekali dan tidak dipindah-pindah, karena memindahkan
 * iframe di DOM akan memuat ulang videonya.
 */
export function YouTubeMini({ expanded = false }: { expanded?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const engine = usePlayer((s) => s.engine)

  useEffect(() => {
    ref.current?.append(youtubeHost)
  }, [])

  return (
    <section
      className={engine === 'youtube' ? `order-2 ${expanded ? 'px-5 pb-8' : ''} lg:mt-8 lg:px-7 lg:pb-7` : 'hidden'}
    >
      <p
        className={`mb-2 items-center gap-2 font-mono text-[10px] tracking-[0.25em] text-paper/45 uppercase ${expanded ? 'flex' : 'hidden lg:flex'}`}
      >
        <span className="h-px flex-1 bg-paper/15" />
        Video · YouTube
        <span className="h-px flex-1 bg-paper/15" />
      </p>
      <div ref={ref} className="h-[200px] w-full overflow-hidden bg-black [&_iframe]:size-full" />
    </section>
  )
}
