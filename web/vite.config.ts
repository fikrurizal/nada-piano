import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'

// Relative base so the same build works on GitHub Pages (/nada-piano/) and inside the Android app.
export default defineConfig({
  base: './',
  plugins: [preact()],
  build: { target: 'es2020', assetsInlineLimit: 0 },
  test: { environment: 'node' },
})
