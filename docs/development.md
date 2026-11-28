# Development setup

## Parallel worktrees

In a new git worktree, run:

```sh
pnpm bootstrap
```

This copies the gitignored env files listed in `.worktreeinclude` from the main checkout, installs dependencies, and generates types. T3 Code (`t3.json`) and Codex (`.codex/environments/environment.toml`) run it automatically when creating a worktree.

Turbo shares its local cache across worktrees, so checks and tests reuse results from the main checkout.

`pnpm dev` listens on port 3000 for the API and port 8081 for Metro. Because `nitro dev` does not report when port 3000 is already taken, pass free ports in a second checkout:

```sh
PORT=3001 RCT_METRO_PORT=8082 EXPO_PUBLIC_API_URL=http://localhost:3001 pnpm dev
```

## Remote Turbo cache

The `remoteCache` block in `turbo.json` points Turbo at a self-hosted cache with artifact signing. To enable it locally:

```sh
cp .env.turbo.example .env.turbo.local
```

Fill in `TURBO_TOKEN` and `TURBO_REMOTE_CACHE_SIGNATURE_KEY`. The file is gitignored and copied into new worktrees by `.worktreeinclude`.

Without `.env.turbo.local`, every command still runs with the local cache only, and Turbo prints a remote cache warning. To point at another server, change `apiUrl`. To turn remote caching off, remove the `remoteCache` block in `turbo.json`.

## Coding agents

`AGENTS.md` and `apps/mobile/AGENTS.md` hold agent instructions. `CLAUDE.md` symlinks to `AGENTS.md` at the root and in `apps/mobile` so both Claude Code and Codex read the same files.

Install the Expo plugin once on your machine to add the Expo skills and MCP server:

```sh
claude plugin install expo@claude-plugins-official   # Claude Code
codex plugin add expo@openai-curated                 # Codex
```

The `uniwind` and `heroui-native` skills are vendored in `.agents/skills/`, linked from `.claude/skills/`, and pinned in `skills-lock.json`.
