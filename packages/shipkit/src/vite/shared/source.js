import { existsSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { defaultClientConditions, defaultServerConditions, runnerImport } from 'vite-plus'
import { readPackageJson } from '../../utils/package.js'

/**
 * The export condition a workspace's packages name their source file under. Never `source`: packages on npm publish
 * one of their own, some pointing at files they don't ship.
 */
export const WORKSPACE_SOURCE = 'workspace-source'

/**
 * A workspace's own packages read from their source by that condition, so nothing is built before a test or a dev
 * server runs. A package without it resolves as it always would; `false` turns it off.
 * @param {string | false} [condition]
 * @returns {Pick<import('vite-plus').UserConfig, 'resolve' | 'ssr' | 'environments'>}
 */
export function sourceResolve(condition = WORKSPACE_SOURCE) {
  if (!condition) return {}
  return {
    resolve: { conditions: [condition, ...defaultClientConditions] },
    ssr: { resolve: { conditions: [condition, ...defaultServerConditions] } },
    // Where Vitest runs a project's global setup, with conditions of its own.
    environments: { __vitest__: { resolve: { conditions: [condition] } } },
  }
}

/**
 * Looking up from `from` as Node does, its links followed.
 * @param {string} name
 * @param {string} from
 * @returns {string | undefined}
 */
function packageFolder(name, from) {
  for (let folder = from; ; folder = dirname(folder)) {
    const found = join(folder, 'node_modules', name)
    if (existsSync(join(found, 'package.json'))) return realpathSync(found)
    if (dirname(folder) === folder) return undefined
  }
}

/**
 * @param {unknown} entry
 * @param {string} condition
 * @returns {string | undefined}
 */
function fileUnder(entry, condition) {
  if (!entry || typeof entry !== 'object') return undefined
  const conditions = /** @type {Record<string, unknown>} */ (entry)
  if (typeof conditions[condition] === 'string') return conditions[condition]
  return fileUnder(conditions.node, condition) ?? fileUnder(conditions.default, condition)
}

/**
 * The source file a bare import's entry names under `condition`, its server half where it has one; none for a package
 * without it, which then resolves as it always would.
 * @param {string} specifier
 * @param {string} [condition]
 * @param {string} [from]
 * @returns {string | undefined}
 */
export function sourceFileOf(specifier, condition = WORKSPACE_SOURCE, from = process.cwd()) {
  if (/^[./\0]/.test(specifier)) return undefined
  const name = specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/')
  const folder = packageFolder(name, from)
  const file = folder && fileUnder(readPackageJson(folder).exports?.[`.${specifier.slice(name.length)}`], condition)
  return folder && file ? join(folder, file) : undefined
}

/**
 * The name of each package in the folders the root's `workspaces` lists, a `*` its folders.
 * @param {string} [from]
 * @returns {string[]}
 */
function workspacePackages(from = process.cwd()) {
  for (let folder = from; ; folder = dirname(folder)) {
    const { workspaces } = readPackageJson(folder)
    if (Array.isArray(workspaces)) {
      /** @param {string} pattern @returns {string[]} */
      const folders = (pattern) => {
        if (!pattern.endsWith('/*')) return [join(folder, pattern)]
        const parent = join(folder, pattern.slice(0, -2))
        if (!existsSync(parent)) return []
        return readdirSync(parent, { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) => join(parent, entry.name))
      }
      return workspaces.flatMap(folders).flatMap((each) => readPackageJson(each).name ?? [])
    }
    if (dirname(folder) === folder) return []
  }
}

/**
 * A module read from the workspace's source, for a config: Node reads a config's own imports from each package's
 * build. Vite's runner takes its first module by its path, then resolves the rest by `condition`.
 * @template Module
 * @param {string} specifier
 * @param {string} [condition]
 * @returns {Promise<Module>}
 */
export async function importFromSource(specifier, condition = WORKSPACE_SOURCE) {
  // The workspace's own packages are its source, never handed to Node, which reads none of it.
  const inline = { resolve: { conditions: [condition], noExternal: workspacePackages() } }
  const entry = sourceFileOf(specifier, condition) ?? specifier
  /** @type {{ module: Module }} */
  const { module } = await runnerImport(entry, { configFile: false, logLevel: 'silent', environments: { inline } })
  return module
}
