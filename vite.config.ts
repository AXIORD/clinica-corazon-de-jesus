import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // All modules are bundled together so navigation between them is instant (no lazy loading).
    chunkSizeWarningLimit: 1600,
  },
})
