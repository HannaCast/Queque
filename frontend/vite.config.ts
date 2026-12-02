import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = env.VITE_BASE || '/'
  const apiProxyTarget = env.VITE_DEV_API || 'http://localhost:8000'

  return {
    base,
    plugins: [react()],
    server: {
      proxy: {
        // En local la API sigue en /api → backend:8000
        '/api': apiProxyTarget,
        // Por si pruebas el path de producción en el mismo Vite
        '/queque-api': {
          target: apiProxyTarget,
          rewrite: (path) => path.replace(/^\/queque-api/, '/api'),
        },
      },
    },
  }
})
