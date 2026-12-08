import { useEffect, useState } from 'react'
import { usePlayer } from '../store/player'

/**
 * Posisi lagu yang mulus (60 fps). Pemutar hanya melaporkan waktu 2–4 kali per detik,
 * jadi di antara laporan itu waktunya diperkirakan dari jam browser.
 */
export function useSmoothTime(): number {
  const [time, setTime] = useState(() => usePlayer.getState().currentTime)

  useEffect(() => {
    let base = usePlayer.getState().currentTime
    let stamp = performance.now()
    const unsubscribe = usePlayer.subscribe((s, prev) => {
      if (s.currentTime !== prev.currentTime || s.isPlaying !== prev.isPlaying) {
        base = s.currentTime
        stamp = performance.now()
      }
    })

    let frame = 0
    const tick = () => {
      const playing = usePlayer.getState().isPlaying
      // Batasi perkiraan maksimal 1,2 detik, supaya tidak "lari" kalau pemutar macet (buffering).
      const extra = playing ? Math.min(1.2, (performance.now() - stamp) / 1000) : 0
      setTime(base + extra)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      unsubscribe()
    }
  }, [])

  return time
}
