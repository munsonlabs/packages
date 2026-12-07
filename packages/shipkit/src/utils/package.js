import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

/** The package.json of the package being built (the current folder), or `{}` when there's none. @returns {Record<string, any>} */
export function readPackageJson() {
  const pkgPath = resolve(process.cwd(), 'package.json')
  if (!existsSync(pkgPath)) return {}
  return JSON.parse(readFileSync(pkgPath, 'utf-8'))
}

/** @returns {string} */
export function getPackageBase() {
  /** @type {string} */
  const name = readPackageJson().name ?? ''
  const key = name
    .replace(/^@/, '')
    .replace(/[/\-.]/g, '_')
    .toUpperCase()
  return process.env[`VITE_BASE_${key}`] ?? '/'
}
