import { test as base } from "@e2e-dev/mobile";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import type { TestApi } from "@repo/api/testing";

import { startTestApiServer, type TestApiServer } from "./helpers/api-server";

const execFileAsync = promisify(execFile);

const isRelease = process.env.E2E_RELEASE === "1";
const metroPort = Number(process.env.RCT_METRO_PORT ?? 8081);
const appSlug = "expo-uniwind-starter";

/**
 * Extended `e2e` test with a worker-scoped in-memory API server and a per-test
 * `api` fixture that resets state, overrides, and transport faults before each test.
 * Keep E2E tests deterministic with `screen.getBy*` locators and no live LLM calls.
 */
export const test = base.extend<{ api: TestApi }, { apiServer: TestApiServer }>({
  apiServer: [
    async ({ platform }, provide) => {
      const server = await startTestApiServer();
      if (platform === "android") {
        // On Android emulators, `localhost` points to the emulator until forwarded.
        await execFileAsync("adb", ["reverse", `tcp:${server.port}`, `tcp:${server.port}`]);
        if (!isRelease) {
          await execFileAsync("adb", ["reverse", `tcp:${metroPort}`, `tcp:${metroPort}`]);
        }
      }
      try {
        await provide(server);
      } finally {
        await server.close();
      }
    },
    { scope: "worker", auto: true },
  ],
  app: [
    async ({ app, device, platform }, provide) => {
      if (platform !== "android" || isRelease) {
        await provide(app);
        return;
      }

      // `expo-dev-launcher` on Android ignores `--initialUrl`; open Metro via deep link.
      const devClientUrl = `exp+${appSlug}://expo-development-client/?url=${encodeURIComponent(`http://localhost:${metroPort}`)}`;
      await provide({
        ...app,
        open: async (path) => {
          await app.open(path);
          if (path === undefined) {
            await device.openLink(devClientUrl);
          }
        },
      });
    },
    { scope: "worker" },
  ],
  api: [
    async ({ apiServer }, provide) => {
      apiServer.api.reset();
      await provide(apiServer.api);
    },
    { auto: true },
  ],
});
