import { mobile } from "@e2e-dev/mobile";
import { defineConfig } from "e2e";

// Matches `apps/mobile/app.config.ts` for the default `development` variant.
// Set `E2E_RELEASE=1` and `E2E_BUNDLE_ID` to test a standalone preview or release build.
const bundleId = process.env.E2E_BUNDLE_ID ?? "com.arishi.expouniwindstarter.dev";
const isRelease = process.env.E2E_RELEASE === "1";
const metroPort = Number(process.env.RCT_METRO_PORT ?? 8081);
const metroUrl = `http://localhost:${metroPort}`;
const iosAppPath = process.env.E2E_IOS_APP_PATH || process.env.E2E_APP_PATH || undefined;
const androidAppPath = process.env.E2E_ANDROID_APP_PATH || process.env.E2E_APP_PATH || undefined;

const devServer = isRelease
  ? {}
  : {
      command: {
        executable: "pnpm",
        args: ["exec", "expo", "start", "--port", String(metroPort)],
        reuseExisting: true,
      },
      readyUrl: `${metroUrl}/status`,
    };

export default defineConfig({
  tests: "test/e2e/**/*.e2e.ts",
  assertionTimeout: 30_000,
  launchTimeout: 90_000,
  targets: [
    {
      name: "ios",
      engine: mobile({
        platform: "ios",
        device: process.env.E2E_IOS_DEVICE,
      }),
      app: {
        bundleId,
        ...(iosAppPath === undefined ? {} : { appPath: iosAppPath }),
        ...devServer,
        ...(isRelease
          ? {}
          : {
              launchArguments: [
                "--initialUrl",
                metroUrl,
                "-EXDevMenuShowsAtLaunch",
                "NO",
                "-EXDevMenuIsOnboardingFinished",
                "YES",
                "-EXDevMenuShowFloatingActionButton",
                "NO",
              ],
            }),
      },
    },
    {
      name: "android",
      engine: mobile({
        platform: "android",
        device: process.env.E2E_ANDROID_DEVICE,
      }),
      app: {
        bundleId,
        ...(androidAppPath === undefined ? {} : { appPath: androidAppPath }),
        ...devServer,
        ...(isRelease
          ? {}
          : {
              // `expo-dev-launcher` declares ACCESS_LOCAL_NETWORK, and Android 17
              // asks for it over the app after a fresh install.
              permissions: "all",
              // `expo-dev-launcher` on Android ignores the iOS launch arguments, so
              // the launch intent carries Metro's URL and the same dev menu settings.
              launchArguments: [
                "-d",
                `exp+expo-uniwind-starter://?${new URLSearchParams({
                  __expo_url: metroUrl,
                  __expo_disable_fab: "1",
                  __expo_disable_auto_launch: "1",
                  __expo_disable_onboarding: "1",
                })}`,
              ],
            }),
      },
    },
  ],
  workers: 1,
});
