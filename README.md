# Expo Uniwind Starter

A starter for mobile apps: an Expo app styled with Uniwind and HeroUI Native, and a tRPC API that runs on Cloudflare Workers, in one pnpm and Turborepo monorepo. One example feature, Tasks, goes through every layer from a screen to a D1 database.

## What it contains

- `apps/mobile`: Expo SDK 58 with React Native 0.88 and React 19.3. Expo Router with native tabs, native headers, typed routes, and the React Compiler. Uniwind (Tailwind CSS 4) and HeroUI Native for UI. TanStack Query, TanStack Form, and a tRPC client. Development, preview, and production variants that install side by side.
- `apps/server`: a Nitro 3 server that deploys to Cloudflare Workers and stores data in D1.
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

3. Stop that command, then start Metro and the API together:

   ```sh
   pnpm dev
   ```

   The API listens on `http://localhost:3000` with a local D1 database, so you need no Cloudflare account. Open the installed app in the simulator. The Tasks tab now loads.

You rebuild with `pnpm ios` or `pnpm android` only after you add a library with native code or change `apps/mobile/app.config.ts`. Day to day, `pnpm dev` is enough.

On an Android emulator, `localhost` is the emulator itself. Run `adb reverse tcp:3000 tcp:3000`, or copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`.

## Everyday commands

Run these from the repo root:

| Command                             | What it does                                                                  |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`                          | Starts Metro and the API server.                                              |
| `pnpm ios`, `pnpm android`          | Builds and launches the development build.                                    |
| `pnpm check`                        | Lints, typechecks, and checks formatting.                                     |
| `pnpm test`                         | Runs every test. The server's tests build the Worker first.                   |
| `pnpm fix`                          | Applies lint fixes and formats every file.                                    |
| `pnpm build`                        | Builds the server Worker.                                                     |
| `pnpm dev:setup`                    | Installs dependencies and generates types. Run it once in a new git worktree. |
| `pnpm run deploy`                   | Deploys the server. `pnpm deploy` is a different, built-in pnpm command.      |
| `pnpm exec turbo run test:coverage` | Runs the app's tests with coverage.                                           |

To run tasks for one package, filter Turbo: `pnpm exec turbo run lint typecheck test --filter=@repo/mobile`.

## Layout

```text
apps/
  mobile/                 Expo app (@repo/mobile)
    app.config.ts         app identity, variants, and native config
    eas.json              EAS Build profiles
    src/app/              routes: thin files that render screens
    src/screens/<name>/   screens, the components only they use, and their tests
    src/components/       UI shared by screens
    src/lib/              tRPC client, React Query setup, error helpers
    src/global.css        theme tokens and breakpoints
  server/                 Nitro host for Cloudflare Workers (@repo/server)
    routes/api/trpc/      serves the API at /api/trpc
    src/layers/           Cloudflare implementations of the API's services
    migrations/           D1 migrations
    wrangler.jsonc        Worker name and bindings
packages/
  api/                    tRPC router and Effect services (@repo/api)
  contracts/              Zod schemas shared by the app and the API (@repo/contracts)
  typescript-config/      shared tsconfig base
docs/adr/                 architecture decisions
```

The shared packages have no build step. Each app compiles them from source, so a change in `packages/` shows up in the app and the server without a rebuild.

## How the Tasks example works

1. `packages/contracts/src/task.ts` defines `createTaskSchema`, `taskIdSchema`, and the `Task` type.
2. `packages/api/src/features/tasks/` defines the `TaskRepo` service with an in-memory layer, the `TaskNotFoundError` error, and the `tasks.list`, `tasks.create`, `tasks.toggle`, and `tasks.delete` procedures. `packages/api/src/router.ts` mounts them, and `packages/api/src/trpc.ts` maps `TaskNotFoundError` to a `NOT_FOUND` response.
3. `apps/server/src/layers/task-repo-sql.ts` implements `TaskRepo` on the D1 table from `apps/server/migrations/0001_create_tasks.sql`. `apps/server/src/layers/cloudflare.ts` provides it to the router.
4. `apps/mobile/src/app/(tabs)/tasks/` holds the routes, and `apps/mobile/src/screens/tasks/` holds the list and the new-task form sheet. They call the API through `useTRPC()` from `apps/mobile/src/lib/trpc.ts`.

Tests sit next to each file. The app's tests run the real router in-process through `apps/mobile/src/test/render-app.tsx`, and the server's tests run the built Worker against a local D1 database.

### Replace the example

Build your first feature beside Tasks with the same files, then delete Tasks. Do it in that order. With no feature at all, `packages/api/src/trpc.ts` does not compile, because `ApiError` has no tagged error, and Vitest fails `packages/api` and `apps/server` because they have no test files.

Once your feature works, remove Tasks from each package:

- `packages/contracts`: delete `src/task.ts` and its export from `src/index.ts`.
- `packages/api`: delete `src/features/tasks/` and the `tasks` entry in `src/router.ts`. Remove the `TaskRepo` and `TaskNotFoundError` exports from `src/index.ts`. In `src/trpc.ts`, remove `TaskRepo` from `ApiServices`, `TaskNotFoundError` from `ApiError`, and its entry in `errorResponses`.
- `apps/server`: delete `src/layers/task-repo-sql.ts` and its test. In `src/layers/cloudflare.ts`, provide your feature's layers instead of `TaskRepoSql`. Before your first deploy, delete `migrations/0001_create_tasks.sql`. After it, add a migration that drops the table instead. Point `routes/api/trpc/[...path].test.ts` at your procedures.
- `apps/mobile`: delete `src/app/(tabs)/tasks/` and `src/screens/tasks/`, and remove the Tasks trigger from `src/app/(tabs)/_layout.tsx`. In `src/test/render-app.tsx`, pass your feature's in-memory layer instead of `TaskRepo.layerMemory`. Point `src/lib/trpc-error.test.ts` at your procedures, and update the tRPC card in `src/screens/home/home-screen.tsx`.

Then run `pnpm check` and `pnpm test`.

## Start a new project

1. Copy the starter without its git history and start a new repository:

   ```sh
   npx degit AdiRishi/expo-uniwind-starter my-app
   cd my-app
   git init
   ```

2. Rename the project. The name must be kebab-case:

   ```sh
   node scripts/rename-project.ts my-app
   ```

   The script replaces the starter's name in every file in the repository. That covers the package name, the app's name, slug, and URL scheme, the bundle identifier and Android package (`com.arishi.myapp`), the Worker and D1 database names, the Turbo remote cache `teamId`, and this README's title.

3. To use your own reverse-domain prefix, change `BUNDLE_ID` in `apps/mobile/app.config.ts`. Do it before your first store build, because the stores do not let you change it afterward.
4. Replace the icons and the splash image in `apps/mobile/assets/`.
5. Run `pnpm install`, then `pnpm check` and `pnpm test`.

## Use the remote Turbo cache

The `remoteCache` block in `turbo.json` points Turbo at a self-hosted cache and signs every artifact. The root scripts load the credentials from `.env.turbo.local` with `dotenv-cli`:

```sh
cp .env.turbo.example .env.turbo.local
```

Fill in `TURBO_TOKEN` and `TURBO_REMOTE_CACHE_SIGNATURE_KEY`. The file is gitignored, and `.worktreeinclude` copies it into new worktrees.

Without the file, every command still works with the local cache only. Turbo prints `WARNING artifact signature error` because it cannot sign artifacts. To use a different cache server, change `apiUrl`. To turn off remote caching, delete the `remoteCache` block.

## Deploy the server to Cloudflare

1. Sign in to Cloudflare. Alternatively, set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in your environment.

   ```sh
   pnpm --filter @repo/server exec wrangler login
   ```

2. Create the D1 database with the `database_name` from `apps/server/wrangler.jsonc`:

   ```sh
   pnpm --filter @repo/server exec wrangler d1 create my-app
   ```

3. Copy the `database_id` that the command prints into `apps/server/wrangler.jsonc`.
4. Build the Worker, apply the migrations to the remote database, and deploy:

   ```sh
   pnpm run deploy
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
