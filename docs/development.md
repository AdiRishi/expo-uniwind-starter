# Development

## Prerequisites

- Node.js matching `.node-version` and pnpm matching `packageManager` in `package.json`.
- For iOS: macOS with Xcode. Use Xcode 27.1 or later to build for iPhone Duo.
- For Android: Android Studio with an emulator or device.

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

The app runs in `expo-dev-client`, not Expo Go. Rebuild with `pnpm ios` or `pnpm android` whenever you add a native library or change `apps/mobile/app.config.ts`. Run `pnpm prebuild` to regenerate the native folders from scratch.

Once the development client is installed, `pnpm dev` starts Metro without a native build.

These scripts call the Expo CLI directly, so you can pass its flags through. For example, run `pnpm ios --device "iPhone Duo"` or `pnpm dev --clear`.

## Android emulator

On an Android emulator, `localhost` points to the emulator itself. Use one of these fixes:

- Run `adb reverse tcp:3000 tcp:3000`.
- Copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`.

## Worktrees and second checkouts

In a new git worktree, run `pnpm bootstrap`. It copies the gitignored env files that `.worktreeinclude` lists, installs dependencies, and generates types.

If you run a second checkout at the same time, pass free ports. `nitro dev` does not report that port 3000 is taken.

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

To share a Turbo remote cache, copy `.env.turbo.example` to `.env.turbo.local` and fill in the credentials. Without the file, Turbo uses the local cache only.
