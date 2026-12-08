import { SpinningDot } from './Vinyl'

/** Tampilan saat lagu sedang dimuat atau gagal dimuat. */
export function Status({ loading, error }: { loading: boolean; error: string | null }) {
  if (loading)
    return (
      <p className="flex items-center gap-3 py-8 font-mono text-xs tracking-widest text-muted uppercase">
        <SpinningDot /> Menyiapkan piringan…
      </p>
    )
  if (error) {
    const [message, detail] = error.split('\n')
    return (
      <div className="py-8">
        <p className="font-display text-lg text-muted italic">{message}</p>
        {detail && <p className="mt-1 font-mono text-[11px] break-all text-muted/70">{detail}</p>}
      </div>
    )
  }
  return null
}
