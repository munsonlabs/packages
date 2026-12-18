import { resolve } from 'node:path'
import { readdirSync, existsSync } from 'node:fs'

/** @param {string} dir @returns {string[]} */
function findHtmlFiles(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.html'))
    .map((f) => resolve(dir, f))
}

/**
 * `vite build`'s settings for the app in `folder`: its one HTML page as the input, built to its `dist`.
 * @param {string} [folder]
 */
export function buildFor(folder = process.cwd()) {
  const htmlFiles = findHtmlFiles(folder)
  return {
    outDir: resolve(folder, 'dist'),
    rollupOptions: {
      cwd: folder,
      input: htmlFiles.length === 1 ? htmlFiles[0] : undefined,
      output: { chunkFileNames: 'chunks/[name]-[hash].js' },
    },
  }
}

/** @type {ReturnType<typeof buildFor>} */
export const build = buildFor()
