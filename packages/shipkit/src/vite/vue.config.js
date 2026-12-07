// shipkit: vue
import { defineConfig } from 'vite-plus'
import { resolve } from 'node:path'
import { getFormattedVersion } from '../utils/version.js'
import { getPackageBase } from '../utils/package.js'
import * as base from './vue/index.js'

const gitVersion = getFormattedVersion()

/** @type {import('vite-plus').UserConfig} */
const config = /** @type {import('vite-plus').UserConfig} */ (
  defineConfig({
    ...base,
    base: getPackageBase(),
    define: {
      'import.meta.env.VITE_GIT_VERSION': JSON.stringify(gitVersion),
    },
    resolve: {
      alias: {
        '@': resolve(process.cwd(), 'src'),
        '@test': resolve(process.cwd(), 'test'),
      },
    },
  })
)

export default config
