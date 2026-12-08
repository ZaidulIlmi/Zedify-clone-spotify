import { create } from 'zustand'

export type View = { name: 'home' } | { name: 'search' } | { name: 'playlist'; id: string }

interface NavState {
  view: View
  /** Posisi di riwayat browser (untuk tombol kembali/maju). */
  idx: number
  maxIdx: number
  go: (view: View) => void
  back: () => void
  forward: () => void
}

const same = (a: View, b: View) => JSON.stringify(a) === JSON.stringify(b)

// Halaman aktif disimpan di URL (#/cari, #/playlist/indie) dan riwayat browser,
// jadi refresh, tombol kembali di HP, dan swipe back semuanya berfungsi.
function toHash(v: View) {
  if (v.name === 'search') return '#/cari'
  if (v.name === 'playlist') return `#/playlist/${v.id}`
  return '#/'
}

function fromHash(hash: string): View {
  const [, page, id] = hash.replace(/^#/, '').split('/')
  if (page === 'cari') return { name: 'search' }
  if (page === 'playlist' && id) return { name: 'playlist', id: decodeURIComponent(id) }
  return { name: 'home' }
}

const startView = fromHash(location.hash)
const startIdx = typeof history.state?.idx === 'number' ? (history.state.idx as number) : 0
history.replaceState({ idx: startIdx }, '', toHash(startView))

export const useNav = create<NavState>((set, get) => ({
  view: startView,
  idx: startIdx,
  maxIdx: startIdx,
  go: (view) => {
    if (same(get().view, view)) return
    const idx = get().idx + 1
    history.pushState({ idx }, '', toHash(view))
    set({ view, idx, maxIdx: idx })
  },
  back: () => history.back(),
  forward: () => history.forward(),
}))

const onPop = (e: PopStateEvent) => {
  const idx = typeof e.state?.idx === 'number' ? (e.state.idx as number) : 0
  useNav.setState((s) => ({ view: fromHash(location.hash), idx, maxIdx: Math.max(s.maxIdx, idx) }))
}
window.addEventListener('popstate', onPop)
import.meta.hot?.dispose(() => window.removeEventListener('popstate', onPop))

export const useView = () => useNav((s) => s.view)
