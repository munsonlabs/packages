import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vite-plus/test'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { UserConfig } from 'vite-plus'

let repo: string
let app: string
let configUrl: string

beforeAll(() => {
  repo = realpathSync(mkdtempSync(join(tmpdir(), 'shipkit-folder-')))
  app = join(repo, 'apps', 'example')
  for (const dir of ['src', 'test/browser']) mkdirSync(join(app, dir), { recursive: true })
  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: '@example/app', exports: { '.': { import: './dist/index.mjs' } } }))
  for (const file of ['index.html', 'src/index.ts', 'test/setup.ts', 'test/browser/setup.ts', 'vite.config.ts']) writeFileSync(join(app, file), '')
  configUrl = pathToFileURL(join(app, 'vite.config.ts')).href
  process.env.AUTO_ENTRIES = '1'
})

afterAll(() => {
  rmSync(repo, { recursive: true, force: true })
  delete process.env.AUTO_ENTRIES
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.resetModules()
})

/** The config's default export and its factory, loaded as if the shell were in `cwd`. */
async function loadFrom(cwd: string, path: '@/vite/vue.config.js' | '@/vite/base.config.js') {
  vi.spyOn(process, 'cwd').mockReturnValue(cwd)
  vi.resetModules()
  return (await import(path)) as { default: UserConfig; vueConfig?: (url?: string) => UserConfig; baseConfig?: (url?: string) => UserConfig }
}

function pathsOf(config: UserConfig) {
  const test = config.test as { projects: { test: { setupFiles: string[] } }[] }
  return {
    base: config.base,
    alias: config.resolve?.alias,
    outDir: config.build?.outDir,
    input: config.build?.rollupOptions?.input,
    setupFiles: test.projects.map((project) => project.test.setupFiles),
    entries: (config as { pack?: { entry?: unknown } }).pack?.entry,
  }
}

describe.each([
  ['vueConfig', '@/vite/vue.config.js'],
  ['baseConfig', '@/vite/base.config.js'],
] as const)('%s', (name, path) => {
  it("gives the same paths from the repo's root as from the app's folder", async () => {
    const fromRoot = (await loadFrom(repo, path))[name]!(configUrl)
    const fromApp = (await loadFrom(app, path))[name]!(configUrl)
    expect(pathsOf(fromRoot)).toEqual(pathsOf(fromApp))
    expect(fromRoot.root).toBe(app)
  })

  it("finds every path in the config's folder", async () => {
    const config = (await loadFrom(repo, path))[name]!(configUrl)
    expect(config.build?.outDir).toBe(join(app, 'dist'))
    expect(config.build?.rollupOptions?.input).toBe(join(app, 'index.html'))
    expect(pathsOf(config).setupFiles).toEqual([[join(app, 'test/setup.ts')], ['vitest-browser-vue', join(app, 'test/browser/setup.ts')]])
    expect(pathsOf(config).entries).toEqual({ index: join(app, 'src/index.ts') })
    expect((pathsOf(config).alias as Record<string, string>)['@']).toBe(join(app, 'src'))
  })

  it("gives the same paths as its default export run from the app's folder", async () => {
    const loaded = await loadFrom(app, path)
    expect(pathsOf(loaded[name]!(configUrl))).toEqual(pathsOf(loaded.default))
    expect(loaded.default.root).toBeUndefined()
  })

  it('takes a folder path as well as a file URL', async () => {
    const loaded = await loadFrom(repo, path)
    expect(pathsOf(loaded[name]!(app))).toEqual(pathsOf(loaded[name]!(configUrl)))
  })
})
