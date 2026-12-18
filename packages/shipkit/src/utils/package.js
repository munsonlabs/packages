import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * The package.json in `folder`, the package being built, or `{}` when there's none.
 * @param {string} [folder]
 * @returns {Record<string, any>}
 */
export function readPackageJson(folder = process.cwd()) {
  const pkgPath = resolve(folder, 'package.json')
  if (!existsSync(pkgPath)) return {}
  return JSON.parse(readFileSync(pkgPath, 'utf-8'))
}

/**
 * @param {string} [folder]
 * @returns {string}
 */
export function getPackageBase(folder = process.cwd()) {
  /** @type {string} */
  const name = readPackageJson(folder).name ?? ''
  const key = name
    .replace(/^@/, '')
    .replace(/[/\-.]/g, '_')
    .toUpperCase()
  return process.env[`VITE_BASE_${key}`] ?? '/'
}
