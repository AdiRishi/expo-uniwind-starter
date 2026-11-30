# Keep the API in a host-free package with tRPC and Effect

## Context

Putting API logic inside a Cloudflare Workers app couples procedures to Nitro, Worker bindings, and deployment config. Testing that setup requires booting a Worker or mocking the client boundary.

## Decision

`@repo/api` holds the tRPC router and Effect services with no host or platform dependencies. `@repo/server` is a thin Nitro host that provides the service layer and mounts the fetch handler.

- tRPC shares types with the mobile app through `import type { AppRouter }` and reuses Zod schemas from `@repo/contracts` with no code generation.
- Effect provides typed errors, tracing spans, and swappable service layers, so tests and local development run in memory while production passes a database layer.
- Oxlint rejects platform and host imports inside `@repo/api`.

## Trade-offs

A small API pays for a second package and an Effect learning curve. In return, procedures stay testable in memory and independent of the server host or database.
