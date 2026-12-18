---
'@munsonlabs/shipkit': minor
---

`vueConfig(import.meta.url)` and `baseConfig(import.meta.url)` find a config's paths in its own folder, not the
shell's: `root`, `base`, the `@` and `@test` aliases, `build.outDir` and its HTML input, the test setup files and the
auto-entries, so a package builds and tests the same from a monorepo's root as from its own folder. The default
exports are unchanged.
