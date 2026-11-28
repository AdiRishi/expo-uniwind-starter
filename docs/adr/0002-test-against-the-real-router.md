# Test the mobile app against the real in-memory router

## Context

Mocking tRPC hooks in mobile tests lets client and server contracts drift. Running mobile tests against the built Cloudflare Worker and a database makes suites slow and brittle.

## Decision

Mobile integration and E2E tests run the real `appRouter` on `layerMemory` through `@repo/api/testing`, with typed per-procedure overrides and transport fault controls.

- Integration tests call the router in process through `createTestApi()`.
- E2E tests wrap `createTestApi()` in a local HTTP server that resets state before each test, keeping device tests decoupled from `@repo/server` and Nitro.
- E2E tests use deterministic locators instead of live LLM calls or replay caches, so CI needs no model keys.

## Trade-offs

`@repo/mobile` carries a dev dependency on `@repo/api`, and Oxlint restricts runtime imports of `@repo/api/testing` to test files. Full Worker routing and CORS are covered separately in `@repo/server` integration tests.
