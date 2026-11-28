# AGENTS.md

Starter monorepo with an Expo app (`apps/mobile`), a host-free tRPC and Effect API (`packages/api`), and a Cloudflare Workers host (`apps/server`), managed with pnpm and Turborepo.

- Tasks is a deletable example feature. Shared code and shared tests must pass without Tasks, so define local fixtures in shared tests instead of importing a feature.
- Run `pnpm check` and `pnpm test` from the root before finishing a task, and fix every failure. Run server tests through `pnpm test` because Turbo must rebuild the Worker first.
- In a new git worktree, run `pnpm bootstrap` before any other command.
- In a second checkout, pass free ports via `PORT`, `RCT_METRO_PORT`, and `EXPO_PUBLIC_API_URL` to `pnpm dev`, because `nitro dev` does not report when port 3000 is taken.

## Read before changing

- `apps/mobile`: read `apps/mobile/AGENTS.md`.
- Effect code in `packages/api` or `apps/server`: read `.repos/effect/LLMS.md`, then check chosen APIs in `.repos/effect/packages/`. This repo uses Effect v4, which differs from v3 and training data. `.repos/` is read-only.
- API or test architecture: read `docs/adr/`.
- `turbo.json` or Turbo commands: read `node_modules/turbo/docs/README.md`.
