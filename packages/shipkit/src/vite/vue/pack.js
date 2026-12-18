import { getLibEntries } from '../../utils/entries.js'
import vue from '@vitejs/plugin-vue'
import { inlineCss } from './inline-css.js'

/**
 * `vp pack`'s settings for the Vue package in `folder`.
 * @param {string} [folder]
 */
export function packFor(folder = process.cwd()) {
  return {
    minify: true,
    dts: { vue: true, compilerOptions: { removeComments: true } },
    entry: getLibEntries(folder),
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
}

export const pack = packFor()
