import { ArrowLeft, ArrowRight } from 'lucide-react'
import { playlists } from '../data/library'
import { useNav, useView } from '../store/nav'
import { usePlayer } from '../store/player'
import { Logo } from './Logo'

/** Kepala halaman ala koran: logo, navigasi, dan daftar isi playlist. */
export function Masthead() {
  const view = useView()
  const go = useNav((s) => s.go)
  const canBack = useNav((s) => s.idx > 0)
  const canForward = useNav((s) => s.idx < s.maxIdx)
  const sourceId = usePlayer((s) => s.sourceId)

  const link = (active: boolean) =>
    `relative pb-1 transition ${active ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-rust' : 'text-muted hover:text-ink'}`
  const arrow = 'grid size-7 place-items-center border border-ink/30 transition hover:border-ink hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30'

  return (
    <header className="shrink-0 border-b-2 border-ink px-4 pt-4 sm:px-8 sm:pt-5">
      <div className="flex items-end justify-between gap-4 pb-3 sm:gap-6 sm:pb-4">
        <button onClick={() => go({ name: 'home' })} className="text-left">
          <Logo className="text-[2.2rem] sm:text-[2.8rem]" />
        </button>
        <nav className="flex items-center gap-5 font-mono sm:gap-7 text-[11px] tracking-[0.22em] uppercase">
          <button className={link(view.name === 'home')} onClick={() => go({ name: 'home' })}>
            Beranda
          </button>
          <button className={link(view.name === 'search')} onClick={() => go({ name: 'search' })}>
            Cari
          </button>
          <span className="hidden gap-1.5 sm:flex">
            <button aria-label="Kembali" className={arrow} disabled={!canBack} onClick={() => useNav.getState().back()}>
              <ArrowLeft className="size-3.5" />
            </button>
            <button aria-label="Maju" className={arrow} disabled={!canForward} onClick={() => useNav.getState().forward()}>
              <ArrowRight className="size-3.5" />
            </button>
          </span>
        </nav>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-6 overflow-x-auto border-t border-ink/20 px-4 py-2.5 sm:-mx-8 sm:gap-7 sm:px-8 font-mono text-[10.5px] tracking-[0.18em] whitespace-nowrap uppercase">
        {playlists.map((p, i) => {
          const open = view.name === 'playlist' && view.id === p.id
          return (
            <button
              key={p.id}
              onClick={() => go({ name: 'playlist', id: p.id })}
              className={`transition ${open ? 'text-rust' : 'text-muted hover:text-ink'}`}
            >
              <span className="mr-1.5 opacity-60">{String(i + 1).padStart(2, '0')}</span>
              {p.name}
              {sourceId === p.id && <span className="ml-1.5 text-rust">●</span>}
            </button>
          )
        })}
      </div>
    </header>
  )
}
