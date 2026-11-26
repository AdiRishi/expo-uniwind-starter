# Expo Uniwind Starter

A starter for mobile apps: an Expo app styled with Uniwind and HeroUI Native, and a tRPC API that runs on Cloudflare Workers, in one pnpm and Turborepo monorepo. One example feature, Tasks, goes through every layer from a screen to an Effect service on the server.

## What it contains

- `apps/mobile`: Expo SDK 58 with React Native 0.88 and React 19.3. Expo Router with native tabs, native headers, typed routes, and the React Compiler. Uniwind (Tailwind CSS 4) and HeroUI Native for UI. TanStack Query, TanStack Form, and a tRPC client. Development, preview, and production variants that install side by side.
- `apps/server`: a Nitro 3 server that deploys to Cloudflare Workers. It keeps data in memory and uses no Cloudflare resources.
- `packages/api`: the tRPC 11 router, with Effect v4 services behind each procedure.
- `packages/contracts`: Zod schemas shared by the app's forms and the API's inputs.
- Tooling: TypeScript 6, Oxlint (type-aware, including Expo's rules), Oxfmt, Jest with React Native Testing Library for the app, Vitest in workerd for the server, Turborepo with a remote cache, and GitHub Actions CI.

## Prerequisites

- Node.js 26.13.0, the version in `.node-version`.
- pnpm 12. `packageManager` in `package.json` pins the exact version.
- For iOS: macOS with Xcode 26.4 or later. Use Xcode 27.1 to build for iPhone Duo. The app supports iOS 16.4 and later.
- For Android: Android Studio with an emulator or a device on Android 7 or later.
- To deploy: a Cloudflare account for the server and an Expo account for EAS Build.

## Run it for the first time

1. Install dependencies:

   ```sh
   pnpm install
   ```

2. Build the development build, install it, and start Metro:

   ```sh
   pnpm ios       # or: pnpm android
   ```

   The first native build takes several minutes. The Home tab works without the API.

3. In a second terminal, start the API:

   ```sh
   pnpm dev:server
   ```

   The API listens on `http://localhost:3000` and keeps tasks in memory, so you need no Cloudflare account. The Tasks tab now loads.

You rebuild with `pnpm ios` or `pnpm android` only after you add a library with native code or change `apps/mobile/app.config.ts`. Day to day, `pnpm dev` starts Metro and the API together, and you open the installed app.

On an Android emulator, `localhost` is the emulator itself. Run `adb reverse tcp:3000 tcp:3000`, or copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`.

## Everyday commands

Run these from the repo root:

| Command                    | What it does                                                                |
| -------------------------- | --------------------------------------------------------------------------- |
| `pnpm dev`                 | Starts Metro and the API server.                                            |
| `pnpm dev:server`          | Starts the API server alone.                                                |
| `pnpm ios`, `pnpm android` | Builds and launches the development build.                                  |
| `pnpm check`               | Lints, typechecks, and checks formatting.                                   |
| `pnpm test`                | Runs unit and integration tests. The server's tests build the Worker first. |
| `pnpm test:coverage`       | Runs the app's Jest tests with coverage.                                    |
| `pnpm test:e2e`            | Runs deterministic mobile E2E tests against a simulator or emulator.        |
| `pnpm fix`                 | Applies lint fixes and formats every file.                                  |
| `pnpm build`               | Builds the server Worker.                                                   |
| `pnpm typegen`             | Generates the route, theme, and Worker types.                               |
| `pnpm deploy:server`       | Builds and deploys the server.                                              |
| `pnpm bootstrap`           | Prepares a new git worktree. See [Work in parallel](#work-in-parallel).     |

Turbo caches `check`, `test`, and `build`, so a second run redoes only the packages that changed. To run one package, add a Turbo filter, such as `pnpm test --filter=@repo/mobile`. `pnpm lint`, `pnpm typecheck`, and `pnpm build` take the same flag.

## Layout

```text
apps/
  mobile/                 Expo app (@repo/mobile)
    app.config.ts         app identity, variants, and native config
    eas.json              EAS Build profiles
    src/app/              routes: thin files that render screens
    src/screens/<name>/   screens and the components only they use
    src/components/       UI shared by screens
    src/lib/              tRPC client, React Query setup, error helpers
    src/global.css        theme tokens and breakpoints
    test/                 unit, integration, and e2e tests
  server/                 Nitro host for Cloudflare Workers (@repo/server)
    routes/api/trpc/      serves the API at /api/trpc
    test/integration/     built-Worker tests in workerd
    wrangler.jsonc        Worker name and bindings
packages/
  api/                    tRPC router and Effect services (@repo/api)
    src/                  procedures, Effect services, and @repo/api/testing
    test/                 unit and integration tests
  contracts/              Zod schemas shared by the app and the API (@repo/contracts)
  typescript-config/      shared tsconfig base
docs/adr/                 architecture decisions
```

The shared packages have no build step. Each app compiles them from source, so a change in `packages/` shows up in the app and the server without a rebuild.

## How the Tasks example works

1. `packages/contracts/src/task.ts` defines `createTaskSchema`, `taskIdSchema`, and the `Task` type.
2. `packages/api/src/features/tasks/` defines the `TaskRepo` service with an in-memory layer, the `TaskNotFoundError` error, and the `tasks.list`, `tasks.create`, `tasks.toggle`, and `tasks.clearCompleted` procedures. Three files in `packages/api/src/` mount the feature:
   - `router.ts` adds the procedures to `appRouter`.
   - `services.ts` sets `layerMemory`, the in-memory layer for every service, to `TaskRepo.layerMemory`. `ApiServices`, the services a host's layer must provide, is the type of what `layerMemory` provides.
   - `trpc.ts` maps `TaskNotFoundError` to a `NOT_FOUND` response in `errorResponses`.
3. `apps/server/routes/api/trpc/[...path].ts` serves the router with `layerMemory`, so the server stores tasks in memory.
4. `apps/mobile/src/app/(tabs)/tasks/` holds the routes, and `apps/mobile/src/screens/tasks/` holds the list and the new-task form sheet. They call the API through `useTRPC()` from `apps/mobile/src/lib/trpc.ts`.

A procedure that fails with a tagged error that has no entry in `errorResponses` does not compile. A host whose layer lacks a service in `ApiServices` does not compile either.

Tests live in a `test/` directory in each package, split by layer: `test/unit/` mirrors `src/` paths for files that warrant direct unit tests, `test/integration/` covers multi-file flows, and `apps/mobile/test/e2e/` runs deterministic TypeScript device tests with `e2e` and `agent-device`. Both app integration tests (`apps/mobile/test/helpers/render-app.tsx`) and app E2E tests (`apps/mobile/test/e2e/fixtures.ts`) use `createTestApi()` from `@repo/api/testing` to run the real `appRouter` on `layerMemory` with typed per-procedure overrides and no dependency on `@repo/server`. The server's integration tests run the built Worker in workerd. Shared tests use their own fixtures and keep passing without Tasks: `packages/api/test/unit/trpc.test.ts` for error handling, `apps/server/test/integration/trpc.test.ts` for routing and CORS, `apps/mobile/test/unit/lib/trpc-error.test.ts` for client error formatting, `apps/mobile/test/integration/not-found.test.tsx` for unknown routes, and `apps/mobile/test/e2e/home.e2e.ts` for launching the app.

### Remove the example

The repo passes `pnpm check`, `pnpm test`, and `pnpm build` with no feature, so you can remove Tasks before or after you build your own.

1. Delete these folders and files:

   - `packages/contracts/src/task.ts`
   - `packages/api/src/features/tasks/`
   - `packages/api/test/integration/tasks.test.ts`
   - `apps/mobile/src/app/(tabs)/tasks/`
   - `apps/mobile/src/screens/tasks/`
   - `apps/mobile/test/integration/tasks.test.tsx`
   - `apps/mobile/test/e2e/tasks.e2e.ts`

2. Remove the lines that mount Tasks:

   - `packages/contracts/src/index.ts`: replace the export from `./task` with `export {};`. Oxlint rejects an empty file. Delete that line when you add your first schema.
   - `packages/api/src/index.ts`: the `TaskNotFoundError` and `TaskRepo` exports.
   - `packages/api/src/router.ts`: the `tasksRouter` import and the `tasks` entry.
   - `packages/api/src/trpc.ts`: the `TaskNotFoundError` entry in `errorResponses`.
   - `packages/api/src/services.ts`: the `TaskRepo` import. Set `layerMemory` to `Layer.empty`.
   - `apps/mobile/src/app/(tabs)/_layout.tsx`: the `tasks` trigger.

3. Run `pnpm fix` to format the files you edited, then run `pnpm check`, `pnpm test`, and `pnpm build`.

Tasks is the only user of `@tanstack/react-form`, `@expo/ui`, `@expo/material-symbols`, and the `pressHeaderButton` helper in `apps/mobile/test/helpers/render-app.tsx`. Keep them if your app will have forms and header buttons. Otherwise remove the three packages with `pnpm remove <package> --filter @repo/mobile` and delete the helper.

The Home screen in `apps/mobile/src/screens/home/` is a placeholder for your first screen. Its text mentions the Tasks tab, and `layer-stack.tsx` draws the starter's layers. Replace both when you build your own Home.

When you add your first feature to an empty `services.ts`, replace `Layer.empty` with the feature's in-memory layer. Combine several with `Layer.mergeAll`.

## Start a new project

1. Copy the starter without its git history and start a new repository:

   ```sh
   npx degit AdiRishi/expo-uniwind-starter my-app
   cd my-app
   git init
   ```

2. Rename the project. The name must be kebab-case:

   ```sh
   pnpm rename my-app
   ```

   The script replaces the starter's name in every file in the repository. That covers the package name, the app's name, slug, and URL scheme, the bundle identifier and Android package (`com.arishi.myapp`), the Worker's name, the Turbo remote cache `teamId`, and this README's title.

3. To use your own reverse-domain prefix, change `BUNDLE_ID` in `apps/mobile/app.config.ts`. Do it before your first store build, because the stores do not let you change it afterward.
4. Replace the icons and the splash image in `apps/mobile/assets/`.
5. Run `pnpm install`, then `pnpm check` and `pnpm test`.

## Use the remote Turbo cache

The `remoteCache` block in `turbo.json` points Turbo at a self-hosted cache and signs every artifact. The root scripts load the credentials from `.env.turbo.local` with `dotenv-cli`:

```sh
cp .env.turbo.example .env.turbo.local
```

Fill in `TURBO_TOKEN` and `TURBO_REMOTE_CACHE_SIGNATURE_KEY`. The file is gitignored, and `.worktreeinclude` copies it into new worktrees.

Without the file, every command still works with the local cache only, and Turbo prints a remote cache warning such as `WARNING artifact signature error`. To use a different cache server, change `apiUrl`. To turn off remote caching, delete the `remoteCache` block.

## Work in parallel

Several checkouts can work on the repo at once, each in its own git worktree. In a new worktree, run:

```sh
pnpm bootstrap
```

The script copies the gitignored files that `.worktreeinclude` lists from the main checkout, installs dependencies, and generates types. Three tools run it for you when they create a worktree:

- T3 Code runs the Setup script in `t3.json`.
- The Codex app runs the setup script in `.codex/environments/environment.toml`.
- Claude Code has no setup step, so `AGENTS.md` tells the agent to run it.

Lint, typecheck, and tests need nothing else. Turbo shares its local cache between worktrees, so a worktree reuses the results of the main checkout.

`pnpm dev` serves the API on port 3000 and Metro on port 8081. A second checkout must choose free ports, because `nitro dev` does not report that port 3000 is taken:

```sh
PORT=3001 RCT_METRO_PORT=8082 EXPO_PUBLIC_API_URL=http://localhost:3001 pnpm dev
```

## Use coding agents

`AGENTS.md` holds the instructions for coding agents, and `apps/mobile/AGENTS.md` adds the rules for the app. Claude Code and Codex both read them.

Install the Expo plugin once on your machine. It adds the Expo skills and the Expo MCP server:

```sh
claude plugin install expo@claude-plugins-official   # Claude Code
codex plugin add expo@openai-curated                 # Codex
```

The `uniwind` and `heroui-native` skills are vendored in `.agents/skills/`, linked from `.claude/skills/`, and pinned in `skills-lock.json`.

## Store data in a database

The server passes `layerMemory` to `createFetchHandler` in `apps/server/routes/api/trpc/[...path].ts`. Each service in that layer keeps its data in a variable, so the data is gone when the server restarts. A deployed Worker can also run as several instances, and each instance has its own copy.

To keep data, write a layer that provides the same services from your database, and pass it in place of `layerMemory`. The procedures and the app do not change. For `TaskRepo`, that is a `Layer.effect(TaskRepo, ...)` whose methods run queries. On Cloudflare, add the binding, such as a D1 database, to `apps/server/wrangler.jsonc`, and run `pnpm typegen` to type it. The layer's type must provide every service in `ApiServices`, or the server does not compile.

## Deploy the server to Cloudflare

1. Sign in to Cloudflare. Alternatively, set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in your environment.

   ```sh
   pnpm --filter @repo/server exec wrangler login
   ```

2. Build the Worker and deploy it:

   ```sh
   pnpm deploy:server
   ```

Wrangler prints the Worker's URL. The app needs that URL for preview and production builds.

## Build the app with EAS

Run these commands from `apps/mobile`:

```sh
pnpm dlx eas-cli@latest login
pnpm dlx eas-cli@latest init
pnpm dlx eas-cli@latest build --profile development --platform ios
```

`eas init` creates the EAS project. `app.config.ts` is a dynamic config, so EAS CLI cannot write to it. If EAS CLI prints an `extra.eas.projectId` value, add it to the object that `app.config.ts` returns.

`eas.json` defines three profiles. Each sets `APP_VARIANT`, which selects the app name, bundle identifier, and scheme in `app.config.ts`:

- `development` builds the development client for internal distribution.
- `preview` builds an internal release build, an APK on Android.
- `production` builds for the stores and increments the build number.

The app reads `EXPO_PUBLIC_API_URL` at build time, and it calls `http://localhost:3000` without it. Before a preview or production build, store the Worker's URL in the EAS environment that the build uses:

```sh
pnpm dlx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://<worker-url> --environment production --visibility plaintext
```

## Continuous integration

`.github/workflows/ci.yml` runs `pnpm check`, `pnpm test`, and `pnpm build` on every pull request and every push to `main`. To share the remote cache with CI, add `TURBO_TOKEN` and `TURBO_REMOTE_CACHE_SIGNATURE_KEY` as repository secrets.
