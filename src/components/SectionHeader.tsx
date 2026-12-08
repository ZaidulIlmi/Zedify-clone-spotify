export function SectionHeader({ no, title, note }: { no: string; title: string; note?: string }) {
  return (
    <div className="mt-12 mb-6 flex items-baseline gap-3 sm:mt-16 sm:mb-7 sm:gap-4 border-t-2 border-ink pt-3">
      <span className="font-mono text-xs text-rust">§{no}</span>
      <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      {note && <span className="ml-auto hidden font-mono text-[11px] sm:inline tracking-widest text-muted uppercase">{note}</span>}
    </div>
  )
}
