import { defineConfig } from "nitro";

export default defineConfig({
  serverDir: "./",
  // `NITRO_PRESET` overrides this. Another host also needs its own layer in
  // `src/layers/` selected in `routes/api/trpc/[...path].ts`.
  preset: "cloudflare_module",
  compatibilityDate: "2026-11-01",
  routeRules: {
    // The app on web calls the API from another origin. The API reads no
    // cookies, so any origin may call it.
    "/api/**": { cors: true },
  },
});
