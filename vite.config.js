import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://127.0.0.1:4000' }, // the UIMS server, used by "npm run dev:server"
  },
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
    testTimeout: 20000, // whole-page tests are slow on older computers
  },
})
