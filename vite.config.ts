import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Single-file build: dist/index.html contains all JS and CSS inline,
// so it opens by double-clicking (file://), fully offline.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile()],
  // `npm run dev` forwards Live AI calls to the optional proxy (npm run live)
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
})
