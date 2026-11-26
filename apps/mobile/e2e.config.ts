import { mobile } from "@e2e-dev/mobile";
import type { E2EConfig } from "e2e";

// Matches `apps/mobile/app.config.ts` for the default `development` variant.
// Set `E2E_RELEASE=1` and `E2E_BUNDLE_ID` to test a standalone preview or release build.
const bundleId = process.env.E2E_BUNDLE_ID ?? "com.arishi.expouniwindstarter.dev";
const isRelease = process.env.E2E_RELEASE === "1";
const metroPort = Number(process.env.RCT_METRO_PORT ?? 8081);
const metroUrl = `http://localhost:${metroPort}`;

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

export default {
  tests: "test/e2e/**/*.e2e.ts",
  assertionTimeout: 15_000,
  launchTimeout: 90_000,
  targets: [
    {
      name: "ios",
      engine: mobile({ platform: "ios" }),
      app: {
        bundleId,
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
      engine: mobile({ platform: "android" }),
      app: {
        bundleId,
        ...devServer,
      },
    },
  ],
  workers: 1,
} as const satisfies E2EConfig;
