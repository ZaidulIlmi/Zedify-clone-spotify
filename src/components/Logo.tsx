import { usePlayer } from '../store/player'

/**
 * Logo Zedify: "ZED" tegak dan tebal, "ify" miring berwarna oranye.
 * Titik huruf "i" diganti piringan hitam kecil yang berputar selama lagu diputar.
 */
export function Logo({ className = '' }: { className?: string }) {
  const playing = usePlayer((s) => s.isPlaying)
  return (
    <span className={`inline-flex items-baseline font-display leading-none ${className}`} aria-label="Zedify">
      <span aria-hidden className="font-black tracking-[-0.04em]">ZED</span>
      <span aria-hidden className="ml-[0.05em] font-semibold tracking-[-0.02em] text-rust italic">
        <span className="relative inline-block">
          {/* "ı" = huruf i tanpa titik; titiknya diganti piringan */}
          ı
          <span className="logo-dot absolute top-[0.08em] left-[0.06em] size-[0.27em]" data-playing={playing || undefined} />
        </span>
        fy
      </span>
    </span>
  )
}
