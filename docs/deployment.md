# Deployment

## Store data in a database

`apps/server/routes/api/trpc/[...path].ts` passes `layerMemory` to `createFetchHandler`. In-memory data resets on restart and is not shared across Cloudflare Worker instances.

To persist data, write an Effect layer that provides every service in `ApiServices` from your database and pass it in place of `layerMemory`. Procedures and mobile code do not change. On Cloudflare, add the binding such as D1 to `apps/server/wrangler.jsonc` and run `pnpm typegen` to type it.

## Deploy the server to Cloudflare

1. Sign in to Cloudflare, or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`:

   ```sh
   pnpm --filter @repo/server exec wrangler login
   ```

2. Build and deploy the Worker:

   ```sh
   pnpm deploy:server
   ```

Wrangler prints the Worker URL, which preview and production mobile builds need.

## Build the app with EAS

Run these commands from `apps/mobile`:

```sh
pnpm dlx eas-cli@latest login
pnpm dlx eas-cli@latest init
pnpm dlx eas-cli@latest build --profile development --platform ios
```

Because `app.config.ts` is dynamic, EAS CLI cannot edit it. If `eas init` prints an `extra.eas.projectId`, add it to the object returned by `app.config.ts`.

`eas.json` defines three profiles, each setting `APP_VARIANT` to select the app name, bundle identifier, and URL scheme:

- `development`: development client for internal distribution.
- `preview`: internal release build (APK on Android).
- `production`: store build with auto-incrementing build numbers.

The app reads `EXPO_PUBLIC_API_URL` at build time and defaults to `http://localhost:3000`. Store the Worker URL in EAS before building preview or production:

```sh
pnpm dlx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://<worker-url> --environment production --visibility plaintext
```

## Continuous integration

`.github/workflows/ci.yml` runs `pnpm check`, `pnpm test`, and `pnpm build` on every pull request and push to `main`. Add `TURBO_TOKEN` and `TURBO_REMOTE_CACHE_SIGNATURE_KEY` as repository secrets to share the remote Turbo cache with CI.
