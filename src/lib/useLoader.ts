import { useEffect, useState } from 'react'
import { devLog } from './devlog'

interface LoadState<T> {
  key: string
  items: T[]
  error: string | null
}

const ERROR = 'Gagal memuat lagu. Periksa koneksi internet, atau tunggu sebentar lalu coba lagi.'

/** Ringkasan teknis error, ditampilkan kecil di bawah pesan supaya mudah dilacak. */
function describe(err: unknown) {
  if (err instanceof Error) return `${err.name}: ${err.message}`
  return String(err)
}

/**
 * Memuat daftar data secara async. `key` kosong = tidak memuat apa-apa.
 * Fungsi `load` harus sudah memakai cache sendiri; hook ini hanya mengurus status.
 */
export function useLoader<T>(key: string, load: () => Promise<T[]>) {
  const [state, setState] = useState<LoadState<T> | null>(null)

  useEffect(() => {
    if (!key) return
    let alive = true
    load().then(
      (items) => alive && setState({ key, items, error: null }),
      (err: unknown) => {
        devLog(`load failed (${key})`, err)
        if (alive) setState({ key, items: [], error: `${ERROR}\n(${describe(err)})` })
      },
    )
    return () => {
      alive = false
    }
    // `load` sengaja tidak masuk dependency: `key` sudah mewakili isinya.
  }, [key])

  const current = state?.key === key ? state : null
  return {
    tracks: current?.items ?? [],
    loading: Boolean(key) && !current,
    error: current?.error ?? null,
  }
}
