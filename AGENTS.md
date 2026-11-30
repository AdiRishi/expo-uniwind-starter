# AGENTS.md

Starter monorepo with an Expo app (`apps/mobile`), a host-free tRPC and Effect API (`packages/api`), and a Cloudflare Workers host (`apps/server`), managed with pnpm and Turborepo.

- Tasks is a deletable example feature. Shared code and shared tests must pass without Tasks, so define local fixtures in shared tests instead of importing a feature.

## Commands and verification

- Run `pnpm dev:server` for the API server and `pnpm ios` / `pnpm android` (CNG `expo run:*`) or `pnpm dev` (`expo start`) for Expo separately. Run `pnpm prebuild` for `expo prebuild --clean`. In a new git worktree, run `pnpm bootstrap` first. In a second checkout, pass free ports via `PORT`, `RCT_METRO_PORT`, and `EXPO_PUBLIC_API_URL` because `nitro dev` does not report when port 3000 is taken.
- Put tests in each package's `test/unit/`, `test/integration/`, or `test/e2e/` directory, never colocated in `src/` or `routes/`. Read `docs/adr/0002-layered-test-organization.md` before adding or changing tests.
- Run `pnpm check` and `pnpm test` from the root before finishing a task, and fix every failure. Run server tests through `pnpm test` because Turbo must rebuild the Worker first. Use `pnpm test:e2e:ios` or `pnpm test:e2e:android` for mobile device E2E tests.

## Read before changing

- `apps/mobile`: read `apps/mobile/AGENTS.md`.
- `tooling/oxlint/anti-slop`: read `tooling/oxlint/anti-slop/AGENTS.md`.
- Effect code in `packages/api` or `apps/server`: read `.repos/effect/LLMS.md`, then check chosen APIs in `.repos/effect/packages/`. This repo uses Effect v4, which differs from v3 and training data. `.repos/` is read-only.
- API or test architecture: read `docs/adr/`.
- `turbo.json` or Turbo commands: read `node_modules/turbo/docs/README.md`.
