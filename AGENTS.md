# AGENTS.md

This repo is a starter for mobile projects: an Expo app and a tRPC API that runs on Cloudflare Workers, in a pnpm and Turborepo monorepo. A new project clones it, runs `pnpm rename`, and deletes the Tasks example, as `README.md` describes.

## Request path

1. A screen in `apps/mobile/src/screens/` calls a procedure through `useTRPC()` from `apps/mobile/src/lib/trpc.ts`.
2. The tRPC client sends the request to `/api/trpc`. In `apps/server`, `routes/api/trpc/[...path].ts` serves it with `createFetchHandler` from `@repo/api`.
3. The procedure in `packages/api/src/features/<feature>/procedures.ts` runs an Effect with `ctx.run`. The Effect reads services such as `TaskRepo` and fails only with tagged errors that `errorResponses` in `packages/api/src/trpc.ts` maps to tRPC codes.
4. The host supplies those services as a layer: `apps/server/src/layers/cloudflare.ts` with D1 in the Worker, and `layerMemory` from `packages/api/src/services.ts` in tests.

A feature lives in one folder per package, plus the lines in `router.ts`, `services.ts`, `trpc.ts`, and `index.ts` that mount it. The README's Tasks section lists every file. Tests of shared code use their own fixtures, never a feature, so deleting a feature leaves them passing.

## Packages

- `@repo/contracts` (`packages/contracts`) holds the Zod schemas and types that the app and the API share. It depends on Zod only.
- `@repo/api` (`packages/api`) holds the tRPC router and the Effect services behind it. It runs on any host, so platform code such as `cloudflare:*`, Nitro, Node built-ins, `process`, and Worker `Env` types stays out of it.
- `@repo/server` (`apps/server`) is the Nitro host. It mounts the router and provides the Cloudflare layers.
- `@repo/mobile` (`apps/mobile`) is the Expo app. It imports `@repo/contracts` at runtime, imports only types from `@repo/api`, and reaches the server over HTTP. Its tests may run the real router in-process.

The package overrides in `.oxlintrc.json` enforce these directions. Shared packages are source packages: `exports` point at `src/`, and each consumer compiles them with its own toolchain, so they have no build step or `dist`. Shared UI lives in `apps/mobile/src/components/`.

`docs/adr/` records the decisions behind this layout, the test setup, and the lint setup. Read the matching ADR before you change one of them.

## Commands

The root `package.json` scripts run Turbo across every package. These are the ones that are easy to get wrong:

```bash
pnpm exec turbo run lint typecheck test --filter=@repo/server   # one package, with typegen and builds it needs
pnpm run deploy                                                   # `pnpm deploy` is a pnpm built-in, not this script
pnpm --filter @repo/server exec wrangler d1 migrations create DB <message>
```

- Server tests run the Worker that `nitro build` writes to `apps/server/.output/`. Turbo builds it first. A bare `vitest` in `apps/server` tests the previous build.
- Migrations in `apps/server/migrations/` are forward-only. Add the next numbered file. D1 records applied migrations by name, so an edited migration never runs again on a database that applied it.
- Add a dependency with `pnpm add <package> --filter <workspace>`. With `catalogMode: strict`, pnpm records its version in the `pnpm-workspace.yaml` catalog. In `apps/mobile`, use `pnpm expo install` so the version matches the Expo SDK. pnpm refuses versions published less than a day ago.
- Without `.env.turbo.local`, Turbo prints `WARNING artifact signature error` and uses only the local cache. The warning is expected.

## Definition of done

Run `pnpm check` (lint, typecheck, and format check) and `pnpm test` from the root, and fix every failure. `pnpm fix` applies lint fixes and Oxfmt formatting.

## Expo

Expo ships breaking changes every SDK release, so your training data is likely out of date. Before you change anything in `apps/mobile`, read `apps/mobile/AGENTS.md`. It covers how to check the installed SDK's docs, where app code goes, styling, native navigation, and native projects.

Skills for this stack come from two places:

- Expo Skills and the Expo MCP server come from the `expo` plugin, which `.claude/settings.json` enables for Claude Code. Other agents install them with `npx skills add expo/skills`.
- The `uniwind` and `heroui-native` skills are vendored in `.agents/skills/`, linked from `.claude/skills/`, and pinned in `skills-lock.json`.

## Effect

`@repo/api` and `@repo/server` use Effect v4, which differs from v3 and from your training data. Before you write or change Effect code, read `.repos/effect/LLMS.md`, then check the API you choose in the source under `.repos/effect/packages/`, which matches the installed version. `.repos/` is read-only reference.

## Turborepo

Turbo's configuration and CLI change between versions. Before you change a `turbo.json` or a Turbo command, read `node_modules/turbo/docs/README.md`, then the pages it points to. These docs match the installed version. Put a package's own task settings in that package's `turbo.json`, which starts with `"extends": ["//"]`, and keep `@repo/<name>#<task>` entries out of the root `turbo.json`.
