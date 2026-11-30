# Organize tests in separate layered directories

## Context

Colocating tests beside source files breaks Expo Router (`src/app/`) and Nitro (`routes/`) routing, muddies coverage and Turbo build inputs, and forces multi-file feature tests to pretend they belong to one source file. Coding agents also default to colocated tests unless the layout is explicit.

End-to-end tests carry two separate risks. Frameworks that run LLMs in CI are expensive and slow, and coupling mobile E2E tests to a live backend or `@repo/server` makes failures noisy.

## Decision

Every package keeps its tests in a top-level `test/` directory outside `src/` and `routes/`, split into three layers:

- `test/unit/`: mirrors `src/` paths for files that warrant direct unit tests, such as pure utilities, helpers, hooks, and isolated stateful components. Do not create a unit test file for every source file.
- `test/integration/`: organized by feature or entry point to verify multi-file flows with real collaborators (mobile screens via `renderApp`, API procedures via a tRPC client, built Worker via `workerd`).
- `apps/mobile/test/e2e/`: deterministic TypeScript device tests using `e2e` and `@e2e-dev/mobile`, run locally or on demand via `pnpm test:e2e:ios` or `pnpm test:e2e:android`.

Three rules apply across layers:

- Keep mobile integration and E2E tests decoupled from `@repo/server` and live backends by running against the in-memory router from `@repo/api/testing` with per-procedure overrides.
- Explore flows locally with `agent-device`, then commit deterministic `.e2e.ts` tests using `screen.getBy*` locators with no live LLM calls in CI.
- Keep shared tests independent of the Tasks example so deleting Tasks leaves every layer passing.

## Trade-offs

Removing a feature deletes files in both `src/` and `test/`, and `@repo/mobile` carries dev dependencies on `@repo/api`, `e2e`, and `@e2e-dev/mobile`. In return, route directories stay clean, Turbo skips rebuilding the server when only tests change, and every layer stays in TypeScript under the same linter and typechecker.
