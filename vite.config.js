import { defineConfig } from 'vite'
import { delivery } from './tools/delivery.mjs'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const input = { faxiang: resolve(root, 'src/sandbox/faxiang.html') }
if (existsSync(resolve(root, 'index.html'))) input.main = resolve(root, 'index.html')
export default defineConfig({
  plugins: [delivery()],
  publicDir: false,
  base: './',
  server: {
    host: '127.0.0.1',
    fs: {
      strict: true,
      deny: ['.env', '.env.*', '*.pem', '*.crt', '**/.git/**', '**/*.mp4', '**/*.blend*',
        '**/assets/source/**', '**/analysis/**', '**/.npm/**', '**/tools/**'],
    },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: {
      input,
      output: {
        // Keep the shared Three.js engine cacheable across changes to the
        // project's materials, timing data, terrain and hand animation.
        manualChunks(id) {
          if (id.includes('/node_modules/three/build/')) return 'three'
        },
      },
    },
    chunkSizeWarningLimit: 750,
  },
})
