import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      // Integration tests call the Worker that `nitro build` wrote, so they
      // cover Nitro's routing and route rules as deployed.
      main: "./.output/server/index.mjs",
      wrangler: { configPath: "./wrangler.jsonc" },
    }),
  ],
});
