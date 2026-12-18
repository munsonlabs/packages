import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The folder a config's paths start from: the folder of the file at `from` when it's a `file:` URL (a config's own
 * `import.meta.url`), the folder `from` names when it's a path, and the shell's folder when it's not given.
 * @param {string | URL} [from]
 * @returns {string}
 */
export function configFolder(from) {
  if (!from) return process.cwd()
  const href = String(from)
  return href.startsWith('file:') ? dirname(fileURLToPath(href)) : resolve(href)
}
