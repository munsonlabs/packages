import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vite-plus/test'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { defaultClientConditions, defaultServerConditions } from 'vite-plus'
import type { UserConfig } from 'vite-plus'
import { importFromSource, sourceFileOf, sourceResolve, WORKSPACE_SOURCE } from '@/vite/shared/index.js'
import { vueConfig } from '@/vite/vue.config.js'
import { baseConfig } from '@/vite/base.config.js'

let repo: string

function write(path: string, content: string) {
  mkdirSync(dirname(join(repo, path)), { recursive: true })
  writeFileSync(join(repo, path), content)
}

// A workspace of two packages, each naming its TypeScript source under the condition and a build that isn't there.
function workspacePackage(name: string, folder: string, source: string, exports: Record<string, unknown>) {
  write(`${folder}/package.json`, JSON.stringify({ name, type: 'module', exports }))
  write(`${folder}/src/index.ts`, source)
  mkdirSync(join(repo, 'node_modules', dirname(name)), { recursive: true })
  symlinkSync(join(repo, folder), join(repo, 'node_modules', name))
}

beforeAll(() => {
  repo = realpathSync(mkdtempSync(join(tmpdir(), 'shipkit-source-')))
  write('package.json', JSON.stringify({ name: 'example-repo', private: true, workspaces: ['packages/*'] }))
  workspacePackage('@example/words', 'packages/words', "export const greeting: string = 'hello'\n", {
    '.': { 'workspace-source': './src/index.ts', default: './dist/index.js' },
  })
  workspacePackage('@example/app', 'packages/app', "import { greeting } from '@example/words'\nexport const said: string = `${greeting} there`\n", {
    '.': { 'workspace-source': './src/index.ts', default: './dist/index.js' },
    './server': { node: { 'workspace-source': './src/index.ts', default: './dist/server.js' }, default: './dist/browser.js' },
  })
  workspacePackage('@example/built', 'packages/built', '', { '.': { default: './dist/index.js' } })
})

afterAll(() => rmSync(repo, { recursive: true, force: true }))

afterEach(() => vi.restoreAllMocks())

describe('sourceResolve', () => {
  it("puts the workspace's condition before Vite's own, on both sides and in Vitest's global setup", () => {
    const resolved = sourceResolve()
    expect(resolved.resolve?.conditions).toEqual([WORKSPACE_SOURCE, ...defaultClientConditions])
    expect(resolved.ssr?.resolve?.conditions).toEqual([WORKSPACE_SOURCE, ...defaultServerConditions])
    expect(resolved.environments?.__vitest__?.resolve?.conditions).toEqual([WORKSPACE_SOURCE])
  })

  it('takes another condition, or none', () => {
    expect(sourceResolve('my-source').resolve?.conditions?.[0]).toBe('my-source')
    expect(sourceResolve(false)).toEqual({})
  })
})

describe.each([
  ['vueConfig', vueConfig],
  ['baseConfig', baseConfig],
] as const)('%s', (_name, makeConfig) => {
  it("reads the workspace's packages from source, its aliases kept", () => {
    const config: UserConfig = makeConfig(repo)
    expect(config.resolve?.conditions?.[0]).toBe(WORKSPACE_SOURCE)
    expect(config.ssr?.resolve?.conditions?.[0]).toBe(WORKSPACE_SOURCE)
    expect((config.resolve?.alias as Record<string, string> | undefined)?.['@']).toBe(join(repo, 'src'))
  })

  it('resolves as Vite would with `source: false`', () => {
    const config: UserConfig = makeConfig(repo, { source: false })
    expect(config.resolve?.conditions).toBeUndefined()
    expect(config.ssr).toBeUndefined()
    expect((config.resolve?.alias as Record<string, string> | undefined)?.['@']).toBe(join(repo, 'src'))
  })
})

describe('sourceFileOf', () => {
  it("finds the source file a package's entry names, its server half where it has one", () => {
    expect(sourceFileOf('@example/words', WORKSPACE_SOURCE, repo)).toBe(join(repo, 'packages/words/src/index.ts'))
    expect(sourceFileOf('@example/app/server', WORKSPACE_SOURCE, repo)).toBe(join(repo, 'packages/app/src/index.ts'))
  })

  it('finds none for a package without the condition, a path or a package not installed', () => {
    expect(sourceFileOf('@example/built', WORKSPACE_SOURCE, repo)).toBeUndefined()
    expect(sourceFileOf('./words', WORKSPACE_SOURCE, repo)).toBeUndefined()
    expect(sourceFileOf('@example/missing', WORKSPACE_SOURCE, repo)).toBeUndefined()
  })
})

describe('importFromSource', () => {
  it('reads a package and the workspace packages it imports from their TypeScript, none of them built', async () => {
    vi.spyOn(process, 'cwd').mockReturnValue(repo)
    const { said } = await importFromSource<{ said: string }>('@example/app')
    expect(said).toBe('hello there')
  })
})
