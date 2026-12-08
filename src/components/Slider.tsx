import { useRef, useState } from 'react'

interface SliderProps {
  value: number
  max: number
  onChange: (value: number) => void
  /** true: onChange dipanggil terus saat digeser (volume). false: hanya saat dilepas (posisi lagu). */
  live?: boolean
  label: string
}

/** Slider untuk deck gelap: garis tipis krem, berubah oranye saat disentuh. */
export function Slider({ value, max, onChange, live = false, label }: SliderProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const shown = drag ?? value
  const pct = max > 0 ? Math.min(100, (shown / max) * 100) : 0

  const valueAt = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect()
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * max
  }

  return (
    <div
      ref={ref}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(shown * 100) / 100}
      tabIndex={0}
      className="group relative flex h-5 w-full flex-1 cursor-pointer touch-none items-center"
      onPointerDown={(e) => {
        if (max <= 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        const v = valueAt(e.clientX)
        setDrag(v)
        if (live) onChange(v)
      }}
      onPointerMove={(e) => {
        if (drag === null) return
        const v = valueAt(e.clientX)
        setDrag(v)
        if (live) onChange(v)
      }}
      onPointerUp={(e) => {
        if (drag === null) return
        setDrag(null)
        onChange(valueAt(e.clientX))
      }}
      onKeyDown={(e) => {
        const step = max / 20
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(max, value + step))
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(0, value - step))
        else return
        e.preventDefault()
      }}
    >
      <div className="h-[3px] w-full bg-paper/15">
        <div
          className={`h-full ${drag !== null ? 'bg-rust' : 'bg-paper group-hover:bg-rust'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div
        className={`absolute h-3 w-[3px] -translate-x-1/2 bg-rust ${drag !== null ? 'block' : 'hidden group-hover:block group-focus-visible:block'}`}
        style={{ left: `${pct}%` }}
      />
    </div>
  )
}
