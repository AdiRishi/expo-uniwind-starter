import { test as base, type MobilePlatform } from "@e2e-dev/mobile";
import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";

import type { TestApi } from "@repo/api/testing";

import { startTestApiServer, type TestApiServer } from "./helpers/api-server";

const execFileAsync = promisify(execFile);

const mobileRoot = resolve(import.meta.dirname, "../..");
const bundleId = process.env.E2E_BUNDLE_ID ?? "com.arishi.expouniwindstarter.dev";
const isRelease = process.env.E2E_RELEASE === "1";
const metroPort = Number(process.env.RCT_METRO_PORT ?? 8081);
const appSlug = "expo-uniwind-starter";

function getExplicitAppPath(platform: MobilePlatform): string | undefined {
  const platformPath = platform === "ios" ? process.env.E2E_IOS_APP_PATH : process.env.E2E_ANDROID_APP_PATH;
  return platformPath || process.env.E2E_APP_PATH || undefined;
}

async function isAppInstalled(platform: MobilePlatform, deviceId: string): Promise<boolean> {
  try {
    if (platform === "ios") {
      const { stdout } = await execFileAsync("xcrun", ["simctl", "get_app_container", deviceId, bundleId]);
      return stdout.trim().length > 0;
    }
    const { stdout } = await execFileAsync("adb", ["-s", deviceId, "shell", "pm", "path", bundleId]);
    return stdout.includes("package:");
  } catch {
    return false;
  }
}

/**
 * Extended `e2e` test with a worker-scoped in-memory API server, optional
 * `E2E_APP_PATH` installation (otherwise verifies the Expo dev build is
 * installed on the target device), and a per-test `api` fixture that resets
 * state, overrides, and transport faults before each test.
 * Keep E2E tests deterministic with `screen.getBy*` locators and no live LLM calls.
 */
export const test = base.extend<{ api: TestApi }, { apiServer: TestApiServer; installedApp: undefined }>({
  installedApp: [
    async ({ device }, provide) => {
      const { deviceId, deviceName, platform } = device.unstable_raw;

      if (platform === "ios") {
        // Fresh simulators show the QuickPath onboarding sheet over the first
        // keyboard presentation, which swallows the first Return key press.
        await execFileAsync("xcrun", [
          "simctl",
          "spawn",
          deviceId,
          "defaults",
          "write",
          "com.apple.keyboard.preferences",
          "DidShowContinuousPathIntroduction",
          "-bool",
          "YES",
        ]).catch(() => undefined);
      }

      const explicitAppPath = getExplicitAppPath(platform);
      if (explicitAppPath !== undefined) {
        await device.installApp(resolve(mobileRoot, explicitAppPath));
      } else if (!(await isAppInstalled(platform, deviceId))) {
        const installCmd = `pnpm ${platform} --no-bundler --device ${deviceId}`;
        throw new Error(
          `App "${bundleId}" is not installed on ${deviceName} (${deviceId}). Install it with "${installCmd}", boot a device via "pnpm dev:${platform}", or pass E2E_APP_PATH.`,
        );
      }

      await provide(undefined);
    },
    { scope: "worker", auto: true },
  ],
  apiServer: [
    async ({ device, platform }, provide) => {
      const server = await startTestApiServer();
      if (platform === "android") {
        // On Android emulators, `localhost` points to the emulator until forwarded.
        const serial = device.unstable_raw.deviceId;
        await execFileAsync("adb", ["-s", serial, "reverse", `tcp:${server.port}`, `tcp:${server.port}`]);
        if (!isRelease) {
          await execFileAsync("adb", ["-s", serial, "reverse", `tcp:${metroPort}`, `tcp:${metroPort}`]);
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
