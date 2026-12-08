interface VinylProps {
  /** Gambar untuk label tengah. Jika kosong, label oranye bertuliskan Zedify. */
  cover?: string
  spinning?: boolean
  className?: string
}

export function Vinyl({ cover, spinning = false, className = '' }: VinylProps) {
  return (
    <div className={`@container aspect-square ${className.includes('absolute') ? '' : 'relative'} ${className}`}>
      <div
        className="vinyl-disc absolute inset-0 rounded-full shadow-[0_18px_40px_-14px_rgb(0_0_0/0.7)]"
        style={{ animationPlayState: spinning ? 'running' : 'paused' }}
      >
        <div className="absolute inset-[33%] overflow-hidden rounded-full">
          {cover ? (
            <img src={cover} alt="" className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center bg-rust">
              <span className="-translate-y-[70%] font-display text-[5.5cqw] font-semibold text-paper italic">Zedify</span>
            </div>
          )}
        </div>
        <div className="absolute top-1/2 left-1/2 size-[3%] min-h-1 min-w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-paper" />
      </div>
      <div className="vinyl-sheen pointer-events-none absolute inset-0 rounded-full" />
    </div>
  )
}

/** Piringan kecil berputar, penanda lagu yang sedang diputar. */
export function SpinningDot({ spinning = true }: { spinning?: boolean }) {
  return (
    <span
      className="vinyl-disc relative inline-block size-4 rounded-full"
      style={{ animationPlayState: spinning ? 'running' : 'paused' }}
      aria-hidden
    >
      <span className="absolute inset-[30%] rounded-full bg-rust" />
    </span>
  )
}
