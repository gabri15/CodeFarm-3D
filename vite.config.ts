import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Obligatorias para SharedArrayBuffer (pausar y detener Python). El servidor de
// producción tiene que enviar estas mismas cabeceras.
const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  server: { headers },
  preview: { headers },
})
