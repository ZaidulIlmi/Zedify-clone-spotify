/** Kirim catatan error ke terminal dev server (hanya saat development). */
export function devLog(event: string, detail: unknown) {
  if (!import.meta.env.DEV) return
  const payload = JSON.stringify({
    event,
    detail: detail instanceof Error ? `${detail.name}: ${detail.message}` : detail,
    page: location.href,
    ua: navigator.userAgent,
  })
  try {
    if (!navigator.sendBeacon?.('/__log', payload)) {
      void fetch('/__log', { method: 'POST', body: payload, keepalive: true }).catch(() => {})
    }
  } catch {
    // abaikan: log hanya alat bantu
  }
}

if (import.meta.env.DEV) {
  window.addEventListener('error', (e) => devLog('window.error', e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => devLog('unhandledrejection', e.reason))
}
