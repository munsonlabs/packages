import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { readPackageJson } from './package.js'

/**
 * Derive library entry points from package.json exports.
 * Falls back to src/index.ts if no exports field is present.
 * @param {string} [folder] The package's folder.
 * @returns {Record<string, string>}
 */
export function getLibEntries(folder = process.cwd()) {
  if (!process.env.AUTO_ENTRIES) return {}
  const pkg = readPackageJson(folder)
  const src = resolve(folder, 'src')

  if (!pkg.exports) {
    return { index: resolve(src, 'index.ts') }
  }

  /** @type {Record<string, string>} */
  const entries = {}
  for (const [key, value] of Object.entries(pkg.exports)) {
    const importPath = typeof value === 'string' ? value : /** @type {Record<string, string>} */ (value).import
    if (!importPath?.match(/\.[cm]?js$/)) continue
    const name = key === '.' ? 'index' : key.replace(/^\.\//, '')
    const srcPath = name === 'index' ? resolve(src, 'index.ts') : resolve(src, name, 'index.ts')

    if (!existsSync(srcPath)) {
      console.warn(`Entry not found: ${srcPath}, skipping`)
      continue
    }

    entries[name] = srcPath
  }

  return entries
}
