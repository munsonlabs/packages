import { getLibEntries } from '../../utils/entries.js'
import vue from '@vitejs/plugin-vue'
import { inlineCss } from './inline-css.js'

export const pack = {
  minify: true,
  dts: { vue: true, compilerOptions: { removeComments: true } },
  entry: getLibEntries(),
  format: /** @type {['es']} */ (['es']),
  plugins: [vue(), inlineCss()],
  deps: {
    neverBundle: ['vue'],
    alwaysBundle: (/** @type {string} */ id) => id.endsWith('.css'),
  },
  css: {
    minify: true,
  },
  outputOptions: {
    comments: { jsdoc: false },
    chunkFileNames: 'chunks/[name]-[hash].mjs',
  },
}
