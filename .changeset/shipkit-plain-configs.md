---
'@munsonlabs/shipkit': minor
---

The Vite configs (`./vite/*`, `./vite/shared`) are plain JavaScript with JSDoc types, with their declarations built
beside them (`dist/types/`), so they load from an app's `node_modules`: Node won't strip TypeScript's types there, so
the `.ts` configs only loaded from this repo's own workspace.
