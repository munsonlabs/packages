---
'@munsonlabs/shipkit': minor
---

Every config reads a workspace's own packages from their source by the `workspace-source` export condition, so nothing
is built before a test or a dev server runs, and `tsconfig/base` lists it in `customConditions`. A package without it
resolves as before. `vueConfig(url, { source })` and `baseConfig(url, { source })` take another condition or `false`,
and `vite/shared` adds `sourceResolve`, `importFromSource` (a workspace package imported into a `vite.config` from its
TypeScript) and `sourceFileOf`. `fmt` and `lint` are typed as written, so a config can read their `ignorePatterns`.
