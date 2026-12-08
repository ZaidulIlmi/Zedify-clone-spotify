import type { SyntheticEvent } from 'react'

interface CoverProps {
  src?: string
  className?: string
}

/** Sembunyikan gambar yang gagal dimuat, supaya tidak muncul ikon gambar rusak. */
export const hideBroken = (e: SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.visibility = 'hidden'
}

/** Sampul album. Jika tidak ada atau gagal dimuat, tampil kotak polos. */
export function Cover({ src, className = '' }: CoverProps) {
  if (!src) return <div className={`shrink-0 bg-paper-3 ${className}`} />
  return (
    <span className={`block shrink-0 bg-paper-3 ${className}`}>
      <img src={src} alt="" loading="lazy" onError={hideBroken} className="size-full object-cover" />
    </span>
  )
}
