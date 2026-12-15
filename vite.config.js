import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { apiServer } from './server/api.js'

function connectApi(server) {
  const api = apiServer()
  server.middlewares.use((req, res, next) => {
    if (req.url.startsWith('/api/')) return api(req, res)
    if (req.url === '/dashboard/') return res.writeHead(302, { Location: '/dashboard' }).end()
    next()
  })
}

export default defineConfig({
  plugins: [
    react(), tailwindcss(),
    { name: 'portfolio-api', configureServer: connectApi, configurePreviewServer: connectApi },
  ],
  base: './',
})
