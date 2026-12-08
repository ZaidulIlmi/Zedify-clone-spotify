import type { Playlist } from '../data/library'

/** Pola grafis berbeda untuk tiap sampul, supaya tiap playlist punya "wajah" sendiri. */
// Pola memudar di bagian bawah supaya nama playlist tetap terbaca.
const fade = 'absolute inset-0 size-full [mask-image:linear-gradient(to_bottom,black_45%,transparent_68%)]'

function Pattern({ kind }: { kind: number }) {
  const stroke = 'rgb(27 24 21 / 0.32)'
  switch (kind % 4) {
    case 0: // lingkaran konsentris dari pojok
      return (
        <svg viewBox="0 0 100 100" className={fade} aria-hidden>
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx="100" cy="0" r={12 + i * 11} fill="none" stroke={stroke} strokeWidth="1.2" />
          ))}
        </svg>
      )
    case 1: // garis-garis horizontal
      return (
        <svg viewBox="0 0 100 100" className={fade} aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x="0" y={8 + i * 7} width="100" height={1 + (i % 3)} fill={stroke} />
          ))}
        </svg>
      )
    case 2: // matahari besar
      return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          <circle cx="72" cy="30" r="34" fill="rgb(27 24 21 / 0.82)" />
          <circle cx="72" cy="30" r="9" fill="var(--color-paper)" />
        </svg>
      )
    default: // grid titik
      return (
        <svg viewBox="0 0 100 100" className={fade} aria-hidden>
          {Array.from({ length: 64 }, (_, i) => (
            <circle key={i} cx={8 + (i % 8) * 12} cy={22 + Math.floor(i / 8) * 12} r={(i * 7) % 5 === 0 ? 3 : 1.4} fill={stroke} />
          ))}
        </svg>
      )
  }
}

interface SleeveProps {
  playlist: Playlist
  index: number
  className?: string
}

/** Sampul piringan untuk sebuah playlist. Ukuran teks mengikuti lebar sampul. */
export function Sleeve({ playlist, index, className = '' }: SleeveProps) {
  return (
    <div
      className={`@container relative aspect-square overflow-hidden shadow-[0_10px_30px_-12px_rgb(27_24_21/0.55)] ${className}`}
      style={{ background: `hsl(${playlist.hue} 42% 60%)` }}
    >
      <Pattern kind={index} />
      <span className="absolute top-[6%] left-[7%] font-mono text-[5.5cqw] tracking-widest text-ink/80">
        No.{String(index + 1).padStart(2, '0')}
      </span>
      {playlist.source === 'audius' && (
        <span className="absolute top-[5%] right-[6%] rounded-full bg-ink px-[3cqw] py-[1cqw] font-mono text-[4.5cqw] tracking-widest text-paper uppercase">
          Penuh
        </span>
      )}
      <span className="absolute right-[7%] bottom-[6%] left-[7%] font-display text-[13cqw] leading-[0.92] font-semibold tracking-tight text-ink">
        {playlist.name}
      </span>
    </div>
  )
}
