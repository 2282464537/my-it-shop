import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5273, strictPort: true, watch: { usePolling: true, interval: 400 } },
  preview: { host: '127.0.0.1', port: 5273, strictPort: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 1600 },
})
