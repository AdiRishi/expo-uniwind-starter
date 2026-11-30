# Deployment

## Database

`apps/server/routes/api/trpc/[...path].ts` passes `layerDevMemory` to the API, so the server keeps its data in memory. Before you deploy, replace it with an Effect layer backed by your database. The layer must provide every service in `ApiServices`.

Add your Cloudflare bindings to `apps/server/wrangler.jsonc`, then run `pnpm typegen`.

## Server

1. Authenticate with Cloudflare. Run `pnpm --filter @repo/server exec wrangler login`, or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
2. Run `pnpm deploy:server`.

## Mobile app (EAS)

From `apps/mobile`, run the `eas-cli` commands `login`, `init`, and `build`. `eas.json` defines the `development`, `preview`, and `production` profiles. Each profile has its own bundle identifier and scheme, so you can install all three builds on one device.

`app.config.ts` is dynamic. If `eas init` prints a project ID, add it as `extra.eas.projectId` yourself.

Before a preview or production build, set `EXPO_PUBLIC_API_URL` in EAS to the URL of your deployed Worker.
