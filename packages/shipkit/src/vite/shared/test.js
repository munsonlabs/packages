import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { playwright } from 'vite-plus/test/browser-playwright'

/**
 * Vitest's settings for the package in `folder`. A `test/browser` directory adds a second project that runs its specs
 * in real Chromium and WebKit.
 * @param {string} [folder]
 * @returns {import('vite-plus').UserConfig['test']}
 */
export function testFor(folder = process.cwd()) {
  /** @param {string} path */
  const has = (path) => existsSync(resolve(folder, path))
  /** @param {string} path */
  const setup = (path) => (has(path) ? [resolve(folder, path)] : [])

  const unit = {
    environment: 'happy-dom',
    globals: true,
    execArgv: ['--no-experimental-webstorage'],
    setupFiles: setup('test/setup.ts'),
  }

  const browser = {
    include: ['test/browser/**/*.spec.ts'],
    /** Real browsers loading real media on a shared CI runner are slower than any local run; none of these specs assert speed. */
    testTimeout: 30_000,
    setupFiles: ['vitest-browser-vue', ...setup('test/browser/setup.ts')],
    browser: {
      enabled: true,
      viewport: { width: 1280, height: 900 },
      instances: [
        { browser: /** @type {const} */ ('chromium'), provider: playwright() },
        { browser: /** @type {const} */ ('webkit'), provider: playwright() },
      ],
    },
  }

  return has('test/browser')
    ? {
        passWithNoTests: true,
        projects: [
          { extends: true, test: { ...unit, name: 'unit', include: ['test/**/*.spec.ts'], exclude: ['test/browser/**'] } },
          { extends: true, test: { ...browser, name: 'browser' } },
        ],
      }
    : unit
}

export const test = testFor()
