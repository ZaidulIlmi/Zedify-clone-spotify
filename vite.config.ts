import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Hanya saat development: error dari browser (termasuk HP) dikirim ke /__log
 * lalu ditampilkan di terminal dev server, supaya mudah dilacak.
 */
function clientLog(): Plugin {
  return {
    name: 'zedify-client-log',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__log', (req, res) => {
        let body = ''
        req.on('data', (chunk) => (body += chunk))
        req.on('end', () => {
          const from = req.socket.remoteAddress ?? '?'
          console.log(`[client ${from}] ${body.slice(0, 2000)}`)
          res.statusCode = 204
          res.end()
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), clientLog()],
  server: {
    // Bisa dibuka dari HP di jaringan Wi-Fi yang sama (http://<IP-komputer>:5173).
    host: true,
    port: 5173,
    // iTunes mengalihkan permintaan dari iPhone ke "musics://" (aplikasi Apple Music),
    // sehingga fetch di Safari gagal ("Load failed"). Proxy ini meneruskan permintaan
    // dengan User-Agent netral supaya iTunes selalu menjawab dengan data JSON.
    proxy: {
      '/itunes-api': {
        target: 'https://itunes.apple.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/itunes-api/, ''),
        headers: { 'User-Agent': 'Zedify/1.0' },
      },
    },
  },
})
