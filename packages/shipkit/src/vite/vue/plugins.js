import vue from '@vitejs/plugin-vue'
import { getFormattedVersion } from '../../utils/version.js'

const gitVersion = getFormattedVersion()

/** @type {import('vite').PluginOption[]} */
export const plugins = [
  vue(),
  {
    name: 'shipkit-version-html',
    /** @param {string} html */
    transformIndexHtml(html) {
      return html.replaceAll('VITE_GIT_VERSION', gitVersion)
    },
  },
]
