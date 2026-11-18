# AGENTS.md

This repo is a starter for mobile projects. It holds an Expo app in `apps/mobile` and a tRPC API for Cloudflare Workers in `packages/api`, which `apps/server` hosts. It is a pnpm and Turborepo monorepo.

Tasks is an example feature that a new project deletes. Shared code and its tests must pass without Tasks, so they define their own fixtures and never import a feature.

## Commands

Before you call a task done, run `pnpm check` and `pnpm test` from the root and fix every failure. Turbo caches both, so they rerun only what your change affects. `pnpm fix` applies lint fixes and formatting.

Run the server's tests through `pnpm test`. They run the built Worker, and only Turbo rebuilds it first.

## Worktrees

In a new worktree, run `pnpm bootstrap` before any other command. It copies the local env files from the main checkout, installs dependencies, and generates types.

`pnpm dev` serves the API on port 3000 and Metro on port 8081. The API does not report a taken port, so a second checkout must choose free ports:

```bash
PORT=3001 RCT_METRO_PORT=8082 EXPO_PUBLIC_API_URL=http://localhost:3001 pnpm dev
```

## Read before you change

- Before you change anything in `apps/mobile`, read `apps/mobile/AGENTS.md`.
- Before you write Effect code in `packages/api` or `apps/server`, read `.repos/effect/LLMS.md`, then check the API you choose in the source under `.repos/effect/packages/`. The repo uses Effect v4, which differs from v3 and from your training data. `.repos/` is read-only.
- Before you change the package layout, the test setup, or the lint setup, read the matching ADR in `docs/adr/`.
- Before you change a `turbo.json` or a Turbo command, read `node_modules/turbo/docs/README.md`. A package's own task settings go in that package's `turbo.json`.
