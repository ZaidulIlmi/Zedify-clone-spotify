import type { KeyboardEvent } from 'react'

export function formatTime(seconds?: number): string {
  if (seconds == null || !Number.isFinite(seconds)) return '-:--'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

/** Props agar sebuah div bisa diklik dan dipakai dengan keyboard (Enter/Spasi). */
export function clickable(fn: () => void) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    onClick: fn,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.target !== e.currentTarget) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        fn()
      }
    },
  }
}
