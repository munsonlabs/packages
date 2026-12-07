// shipkit: base
import { defineConfig } from 'vite-plus'
import { resolve } from 'node:path'
import { getFormattedVersion } from '../utils/version.js'
import { getPackageBase } from '../utils/package.js'
import { getLibEntries } from '../utils/entries.js'
import { build, fmt, lint, test } from './shared/index.js'

const gitVersion = getFormattedVersion()

/** @type {import('vite-plus').UserConfig} */
const config = /** @type {import('vite-plus').UserConfig} */ (
  defineConfig({
    base: getPackageBase(),
    define: {
      'import.meta.env.VITE_GIT_VERSION': JSON.stringify(gitVersion),
    },
    resolve: {
      alias: {
        '@': resolve(process.cwd(), 'src'),
      },
    },
    pack: {
      dts: true,
      entry: getLibEntries(),
      format: ['es'],
      deps: {
        neverBundle: ['vue'],
      },
    },
    build,
    lint,
    fmt,
    test,
  })
)

export default config
