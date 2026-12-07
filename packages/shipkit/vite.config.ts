import { defineConfig } from 'vite-plus'
import { resolve } from 'node:path'
import { lint, fmt, test } from './src/vite/shared/index.js'

export default defineConfig({
  resolve: {
    alias: { '@': resolve(import.meta.dirname, 'src') },
  },
  run: {
    tasks: {
      // The CLI built, then the configs' declarations, written from their JSDoc.
      build: { command: ['vp pack', 'tsc -p tsconfig.types.json'] },
    },
  },
  pack: {
    deps: { resolveDepSubpath: true },
    dts: true,
    format: ['esm'],
    entry: ['src/bin/index.ts'],
  },
  lint,
  fmt,
  test,
})
