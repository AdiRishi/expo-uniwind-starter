# Vendored reference repositories

Everything under `.repos/` is read-only reference source. Read it to learn how a library works at the version this repo installs. Import, edit, and format code only outside `.repos/`.

`.repos/effect/` matches the `effect` version in the `pnpm-workspace.yaml` catalog. Start with `.repos/effect/LLMS.md`, then read the examples in `.repos/effect/ai-docs/` and the source in `.repos/effect/packages/`.

After you change the `effect` pin, run `pnpm sync:repos` from a clean working tree.
