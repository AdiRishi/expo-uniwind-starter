# Expo Uniwind Starter

A mobile app starter with an Expo app styled with Uniwind and HeroUI Native, and a tRPC and Effect API hosted on Cloudflare Workers.

## Packages

- `apps/mobile`: Expo Router app with native tabs, Uniwind (Tailwind CSS 4), HeroUI Native, TanStack Query, TanStack Form, and a tRPC client.
- `apps/server`: Nitro server that deploys to Cloudflare Workers. Data stays in memory by default, so local runs need no Cloudflare account.
- `packages/api`: host-free tRPC router backed by Effect v4 services.
- `packages/contracts`: Zod schemas shared by forms in the app and procedure inputs in the API.

## Prerequisites

- Node.js matching `.node-version` and pnpm matching `packageManager` in `package.json`.
- For iOS: macOS with Xcode. Use Xcode 27.1 or later to build for iPhone Duo.
- For Android: Android Studio with an emulator or device.

## Start a new project

1. Copy the starter without git history:

   ```sh
   npx degit AdiRishi/expo-uniwind-starter my-app
   cd my-app
   git init
   ```

2. Rename the project using a kebab-case name:

   ```sh
   pnpm rename my-app
   ```

   This updates the package name, app identity, bundle identifiers, Worker name, Turbo remote cache `teamId`, and this title.

3. If you want a different reverse-domain prefix, change `BUNDLE_ID` in `apps/mobile/app.config.ts` before your first store build.
4. Replace the icons and splash image in `apps/mobile/assets/`.
5. Run `pnpm install`, then `pnpm check` and `pnpm test`.

## Run locally

1. Install dependencies:

   ```sh
   pnpm install
   ```

2. Build and install the development client and start Metro:

   ```sh
   pnpm ios       # or: pnpm android
   ```

3. In another terminal, start the API server:

   ```sh
   pnpm dev:server
   ```

   The API listens on `http://localhost:3000`.

Rebuild with `pnpm ios` or `pnpm android` (`expo run:ios` / `expo run:android`) whenever you add a native library or change `apps/mobile/app.config.ts`, or run `pnpm prebuild` for a clean native regenerate. Once the dev client is installed, start the API server in one terminal with `pnpm dev:server` and start Metro in another with `pnpm dev` (or use `pnpm ios` / `pnpm android` directly). Because these scripts invoke the Expo CLI directly, you can pass flags straight through (such as `pnpm ios --device "iPhone Duo"` or `pnpm dev --clear`).

On an Android emulator, `localhost` points to the emulator itself. Run `adb reverse tcp:3000 tcp:3000`, or copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`.

In a new git worktree, run `pnpm bootstrap` to copy gitignored env files from `.worktreeinclude`, install dependencies, and generate types. If you run a second checkout at the same time, pass free ports because `nitro dev` does not report port 3000 collisions:

```sh
PORT=3001 pnpm dev:server
RCT_METRO_PORT=8082 EXPO_PUBLIC_API_URL=http://localhost:3001 pnpm dev
```

## Commands

Run these from the repo root:

| Command                                      | What it does                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------- |
| `pnpm dev`                                   | Starts Expo Metro (`expo start`).                                           |
| `pnpm dev:server`                            | Starts the API server (`nitro dev`).                                        |
| `pnpm ios`, `pnpm android`                   | Builds, installs, and launches the native dev client (`expo run:*`).        |
| `pnpm prebuild`                              | Regenerates native `ios/` and `android/` folders (`expo prebuild --clean`). |
| `pnpm check`                                 | Runs lint, typecheck, and formatting checks.                                |
| `pnpm lint`, `pnpm typecheck`, `pnpm format` | Runs lint, typecheck, or formatter on its own.                              |
| `pnpm fix`                                   | Regenerates types, applies lint fixes, and formats files.                   |
| `pnpm test`                                  | Runs unit and integration tests (builds the Worker first).                  |
| `pnpm test:e2e:ios`, `pnpm test:e2e:android` | Runs deterministic mobile E2E tests on one platform.                        |
| `pnpm build`                                 | Builds the server Worker.                                                   |
| `pnpm deploy:server`                         | Builds and deploys the server to Cloudflare.                                |

Turbo caches `check`, `test`, and `build`. Target one package with `--filter`, such as `pnpm test --filter=@repo/mobile`.

## Remove the Tasks example

Tasks is an end-to-end example feature across all four packages. The repo passes `pnpm check`, `pnpm test`, and `pnpm build` with no feature.

1. Delete the `tasks` files and folders in `packages/contracts`, `packages/api`, and `apps/mobile` (including their tests).
2. Run `pnpm check` and remove the remaining imports and mounts in `packages/contracts/src/index.ts`, `packages/api/src/`, and `apps/mobile/src/app/(tabs)/_layout.tsx`. Leave `export {};` in `packages/contracts/src/index.ts` and `Layer.empty` for `layerMemory` and `layerDevMemory` in `packages/api/src/services.ts` until you add your first feature.
3. Run `pnpm fix`, `pnpm check`, `pnpm test`, and `pnpm build`.

Tasks is the only user of `@tanstack/react-form`, `@expo/ui`, `@expo/material-symbols`, `pressHeaderButton` in `apps/mobile/test/helpers/render-app.tsx`, and the `ReanimatedSwipeable` mock in `apps/mobile/jest.setup.ts`. Remove them if your app does not need forms, header buttons, or swipeable rows. `AdaptiveSplit`, `src/lib/hinge.ts`, `expo-hinge`, the theme tokens in `src/global.css`, and the `system.ping` procedure that Home calls stay behind for your own screens. Replace the placeholder Home screen in `apps/mobile/src/screens/home/` when you build your own.

## Deploy

- **Database:** `apps/server/routes/api/trpc/[...path].ts` uses `layerDevMemory` by default. Before deploying, replace it with an Effect layer backed by your database that provides every service in `ApiServices`. Add Cloudflare bindings to `apps/server/wrangler.jsonc` and run `pnpm typegen`.
- **Server:** Authenticate with `pnpm --filter @repo/server exec wrangler login` (or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`), then run `pnpm deploy:server`.
- **Mobile (EAS):** From `apps/mobile`, run `eas-cli` `login`, `init`, and `build` against the `development`, `preview`, or `production` profiles in `eas.json`. Because `app.config.ts` is dynamic, add `extra.eas.projectId` manually if `eas init` prints one, and set `EXPO_PUBLIC_API_URL` in EAS to your deployed Worker URL before preview or production builds.

## Coding agents and architecture

- Project instructions live in `AGENTS.md` and `apps/mobile/AGENTS.md`. For Expo's official agent plugin, skills, and MCP server setup, see [Expo AI agents](https://docs.expo.dev/agents.md).
- The `uniwind` and `heroui-native` skills are vendored in `.agents/skills/`, linked from `.claude/skills/`, and pinned in `skills-lock.json`.
- Architecture trade-offs live in [docs/adr/](docs/adr/README.md).
