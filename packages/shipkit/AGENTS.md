# @munsonlabs/shipkit — Agent Guide

## Package purpose

`@munsonlabs/shipkit` is the shared build tooling for all `@munsonlabs/*` packages. It provides:

- The `shipkit` CLI binary (`shipkit init`, `shipkit deploy`)
- Shared `vite-plus` configs for Vue packages and plain TS libraries
- Shared tsconfigs
- Build utilities (`getLibEntries`, `getFormattedVersion`)

## CLI commands

### `shipkit init <target>`

Scaffolds a `vite.config.ts` in the current directory. Both targets produce identical output — they both import from `@munsonlabs/shipkit/vite/vue.config`.

```bash
shipkit init library   # for @munsonlabs/* library packages
shipkit init app       # for apps
```

Generated file:

```ts
import { mergeConfig } from 'vite'
import base from '@munsonlabs/shipkit/vite/vue.config'

export default mergeConfig(base, {
  // local overrides
})
```

### `shipkit deploy`

The developer side of a Changesets release. Versioning and publishing to npm are done in CI by `changesets/action` (Version Packages PR → merge → publish), not by shipkit.

| Flag               | What it does                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| `--commit`         | Opens Changesets CLI to create a changeset, then offers to commit it                           |
| `--local`          | Publishes non-private workspace packages to local Verdaccio registry with a timestamp version. |
| `--package <name>` | Target a specific package (use with `--local`).                                                |
| `--scope <scope>`  | Filter packages by name prefix, e.g. `@munsonlabs/` (use with `--local` and `--snapshot`).     |
| `--snapshot <tag>` | Publishes snapshot release to npm with the given tag. No changeset consumed, no git changes.   |

`VERDACCIO_URL` must be set for `--local` — there is no default. In Docker it is injected automatically via `docker-compose.yml`. Outside Docker, export it in your shell before running `shipkit deploy --local`.

Version formats:

- `--local`: `1.2.0-local.<unix-timestamp>`
- `--snapshot`: `0.0.0-<tag>-<unix-timestamp>`

## Shared vite configs

### `@munsonlabs/shipkit/vite/vue.config`

For all Vue packages — covers both `vp pack` (rolldown/library) and `vp build` (Vite/app) pipelines. These two pipelines coexist in a single config without interfering.

Configures:

- `@vitejs/plugin-vue` (for `vp build`) + `unplugin-vue/rolldown` in `pack.plugins` (for `vp pack`)
- `pack.entry` defaults to `{}` — set `AUTO_ENTRIES=1` to auto-detect entries from `package.json` exports, or override `pack.entry` explicitly
- `dts: { vue: true }` — DTS generation including Vue SFC types
- `vue` is always external
- `VITE_GIT_VERSION` injected via `define`
- `@` alias pointing to `src/`
- oxlint with type-aware rules, oxfmt, vitest with `happy-dom`

The default export reads its paths (`base`, the `@`/`@test` aliases, `build.outDir`, the HTML input, the test setup
files, auto-entries) from `process.cwd()`. The named `vueConfig(import.meta.url)` reads them from the config's own
folder and sets `root` to it, so a package builds and tests the same from a monorepo's root as from its own folder.
`base.config` has the same as `baseConfig`; `shared/` and `vue/` have `buildFor`, `testFor` and `packFor(folder)`
beside the cwd constants. The folder comes from the config, not Vite's resolved `root`: the test setup files and pack
entries are settled before Vite resolves anything, and `root` itself defaults to the shell's folder.

Consumer usage:

```ts
import { mergeConfig } from 'vite-plus'
import type { UserConfig } from 'vite-plus'
import base from '@munsonlabs/shipkit/vite/vue.config'

export default mergeConfig(base, {
  pack: {
    entry: { index: resolve(import.meta.dirname, 'src/index.ts') },
  },
}) as UserConfig
```

### `@munsonlabs/shipkit/vite/base.config`

For plain TypeScript libraries (no Vue). Configures:

- `vp pack` with DTS generation and ESM output
- Same `AUTO_ENTRIES=1` / explicit `pack.entry` pattern as `vue.config`
- `vue` is always external
- Same oxlint, oxfmt, vitest settings as `vue.config`

### Reading a workspace from source

`vueConfig` and `baseConfig` (and their default exports) spread `sourceResolve()`: the `workspace-source` export
condition goes before Vite's own on the client and SSR sides, and on Vitest's `__vitest__` environment, where a
project's global setup runs with conditions of its own. `{ source: 'name' }` changes the condition and
`{ source: false }` leaves resolving as Vite has it. `tsconfig/base.json` lists the condition in `customConditions`.
A package without the condition resolves as before, so the change is invisible until a package opts in.

- Never plain `source`: packages on npm publish one of their own, some pointing at files they don't ship.
- `importFromSource` runs a module through Vite's `runnerImport`, which forces its `inline` environment to externalize
  dependencies. It gives that environment the condition and `noExternal` set to the workspace's package names, and
  resolves the entry to its source file first, as the runner takes its first module by path.
- `__vitest__` is Vitest's own name for that environment. A Vitest upgrade that renames it breaks global setups that
  import workspace packages, and `test/vite/source.test.ts` is where to look.

## Internal structure

```
src/
  bin/index.ts              — CLI entry point (cac), registers init / deploy commands
  commands/
    init.ts                 — runInit(target) — writes vite.config.ts from template
    deploy.ts               — runDeploy(options) — commit / local / snapshot flows
  vite/
    vue.config.js           — main Vue config (pack + build pipelines)
    base.config.js          — plain TS library config (pack only)
    ce.config.js            — defineCustomElementConfig(), a standalone custom element bundle
    vue/
      index.js              — barrel: re-exports pack, plugins + shared fragments
      pack.js               — pack section (unplugin-vue/rolldown, dts, entry, format, deps)
      plugins.js            — plugins section (@vitejs/plugin-vue + shipkit-version-html transform)
      inline-css.js         — inlineCss(), a built chunk’s __INLINE_CSS(path)__ markers replaced by the CSS
    shared/
      index.js              — barrel: lint, fmt, test, build, and the source helpers
      source.js             — sourceResolve, sourceFileOf, importFromSource, WORKSPACE_SOURCE
      lint.js               — oxlint config
      fmt.js                — oxfmt config
      test.js                — vitest config (happy-dom, globals)
      build.js               — vite build config (outDir, chunkFileNames)
  utils/
    entries.js              — getLibEntries(folder) — reads package.json exports when AUTO_ENTRIES=1
    folder.js               — configFolder(from) — a config's folder from its import.meta.url, a path, or the cwd
    version.js              — getFormattedVersion() — git describe → version string
    package.js              — workspace package helpers
  tsconfig/
    base.json               — strict ESM base (nodenext, noEmit)
    lib.json                — library packages (bundler resolution, DOM types, JSX)
    app.json                — apps (same as lib + isolatedModules)
```

## Exports

| Export                                 | Description                                     |
| -------------------------------------- | ----------------------------------------------- |
| `@munsonlabs/shipkit`                  | `shipkit` CLI binary                            |
| `@munsonlabs/shipkit/vite/vue.config`  | Vue config for `vp pack` + `vp build`           |
| `@munsonlabs/shipkit/vite/base.config` | Plain TS config for `vp pack` only              |
| `@munsonlabs/shipkit/tsconfig/base`    | Strict ESM base tsconfig                        |
| `@munsonlabs/shipkit/tsconfig/lib`     | Library tsconfig (bundler resolution, DOM, JSX) |
| `@munsonlabs/shipkit/tsconfig/app`     | App tsconfig (same as lib + isolatedModules)    |

The `./vite/*` export pattern covers only top-level files (`vue.config.js`, `base.config.js`, `ce.config.js`). The `vue/` and `shared/` subdirectories are internal implementation — not exported directly.

## `AUTO_ENTRIES`

`getLibEntries()` in `entries.js` returns `{}` unless `AUTO_ENTRIES=1` is set in the environment. This guard prevents the function from running at config-load time during tests or when `vite.config.ts` is imported as a module.

Packages that use auto-detection set it in their build scripts:

```json
"build": "AUTO_ENTRIES=1 vp pack"
```

Packages that specify entries explicitly in `vite.config.ts` do not need it.

## Plain JavaScript where it's loaded unbuilt

What an app's `vite.config.ts` imports (`src/vite/`, and the `src/utils/` it uses) is plain JavaScript with JSDoc
types, exported as it is written. Node won't strip TypeScript's types from a file inside `node_modules`, so a config
in `.ts` would load from this repo's workspace but not once shipkit is installed from npm. `tsc` still checks them
(`allowJs`, `checkJs`). The CLI (`bin/`, `commands/`) is built to `dist/`, so it stays TypeScript.

## TypeScript notes

- Use `as UserConfig` (not `satisfies UserConfig`) when passing the result of `defineConfig` or `mergeConfig` to avoid "excessive stack depth" TypeScript errors.
- Literal string values in config objects need `as const` to satisfy strict union types: `'es' as const`, `'all' as const`, `'off' as const` (in the JavaScript here, `/** @type {const} */ ('es')`, or the object typed whole with `@type`).

## Build

```bash
npm run build      # vp pack
npm run dev        # vp pack --watch
npm run test       # vitest
npm run check
```

The package is built by its `build` vp task (`vp pack`), run by `vp run -r build` in CI and by `shipkit deploy --local` / `--snapshot` before they publish. There is no publish lifecycle hook: `.npmrc` sets `ignore-scripts`, so none would run.
