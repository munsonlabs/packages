// shipkit: vue
import { defineConfig } from 'vite-plus'
import { resolve } from 'node:path'
import { getFormattedVersion } from '../utils/version.js'
import { getPackageBase } from '../utils/package.js'
import { configFolder } from '../utils/folder.js'
import { buildFor, fmt, lint, packFor, plugins, sourceResolve, testFor } from './vue/index.js'

const gitVersion = getFormattedVersion()

/**
 * The config for the Vue package or app whose `vite.config` is at `configUrl` (its `import.meta.url`), every path
 * from that folder, so it builds and tests the same from any folder. Without it, from the shell's folder. The
 * workspace's own packages are read from their source (`sourceResolve`): `source` names another condition, or `false`.
 * @param {string | URL} [configUrl]
 * @param {{ source?: string | false }} [options]
 * @returns {import('vite-plus').UserConfig}
 */
export function vueConfig(configUrl, { source } = {}) {
  const folder = configFolder(configUrl)
  const fromSource = sourceResolve(source)
  return /** @type {import('vite-plus').UserConfig} */ (
    defineConfig({
      // Vite's own default otherwise, which a Vitest project sets to its config's folder.
      root: configUrl ? folder : undefined,
      base: getPackageBase(folder),
      plugins,
      pack: packFor(folder),
      build: buildFor(folder),
      lint,
      fmt,
      test: testFor(folder),
      define: {
        'import.meta.env.VITE_GIT_VERSION': JSON.stringify(gitVersion),
      },
      ...fromSource,
      resolve: {
        ...fromSource.resolve,
        alias: {
          '@': resolve(folder, 'src'),
          '@test': resolve(folder, 'test'),
        },
      },
    })
  )
}

/** @type {import('vite-plus').UserConfig} */
const config = vueConfig()

export default config
