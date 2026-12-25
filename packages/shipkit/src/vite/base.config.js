// shipkit: base
import { defineConfig } from 'vite-plus'
import { resolve } from 'node:path'
import { getFormattedVersion } from '../utils/version.js'
import { getPackageBase } from '../utils/package.js'
import { getLibEntries } from '../utils/entries.js'
import { configFolder } from '../utils/folder.js'
import { buildFor, fmt, lint, sourceResolve, testFor } from './shared/index.js'

const gitVersion = getFormattedVersion()

/**
 * The config for the TypeScript library whose `vite.config` is at `configUrl` (its `import.meta.url`), every path
 * from that folder, so it builds and tests the same from any folder. Without it, from the shell's folder. The
 * workspace's own packages are read from their source (`sourceResolve`): `source` names another condition, or `false`.
 * @param {string | URL} [configUrl]
 * @param {{ source?: string | false }} [options]
 * @returns {import('vite-plus').UserConfig}
 */
export function baseConfig(configUrl, { source } = {}) {
  const folder = configFolder(configUrl)
  const fromSource = sourceResolve(source)
  return /** @type {import('vite-plus').UserConfig} */ (
    defineConfig({
      // Vite's own default otherwise, which a Vitest project sets to its config's folder.
      root: configUrl ? folder : undefined,
      base: getPackageBase(folder),
      define: {
        'import.meta.env.VITE_GIT_VERSION': JSON.stringify(gitVersion),
      },
      ...fromSource,
      resolve: {
        ...fromSource.resolve,
        alias: {
          '@': resolve(folder, 'src'),
        },
      },
      pack: {
        dts: true,
        entry: getLibEntries(folder),
        format: ['es'],
        deps: {
          neverBundle: ['vue'],
        },
      },
      build: buildFor(folder),
      lint,
      fmt,
      test: testFor(folder),
    })
  )
}

/** @type {import('vite-plus').UserConfig} */
const config = baseConfig()

export default config
