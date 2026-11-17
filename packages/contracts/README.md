# @repo/contracts

Zod schemas and payload types for data that crosses between the app and the server. The server validates procedure input with these schemas, and the app builds its forms from the same ones, so the two cannot drift apart.

Put a schema or type here only when both sides must agree on it. A business rule that would still exist without an API belongs in its own package.

The package depends on Zod only. Lint rejects imports from other workspace packages, tRPC, Effect, and platform modules.

It is a source package. `exports` points at `src/index.ts`, and each consumer compiles it with its own toolchain, so it has no build step.
