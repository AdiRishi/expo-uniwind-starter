import devClientPlugin from "expo-dev-client/plugin";
import routerPlugin from "expo-router/plugin";
import splashScreenPlugin from "expo-splash-screen/plugin";
import type { ExpoConfig } from "expo/config";

// `pnpm rename` rewrites these four values. Everything else derives from them.
const APP_NAME = "expo-uniwind-starter";
const APP_SLUG = "expo-uniwind-starter";
const BUNDLE_ID = "com.arishi.expouniwindstarter";
const SCHEME = "expouniwindstarter";

// Each variant has its own bundle identifier and scheme, so development,
// preview, and store builds can be installed side by side on one device.
// eas.json sets APP_VARIANT for each build profile.
const VARIANTS = {
  development: { nameSuffix: " (Dev)", idSuffix: ".dev", schemeSuffix: "dev" },
  preview: { nameSuffix: " (Preview)", idSuffix: ".preview", schemeSuffix: "preview" },
  production: { nameSuffix: "", idSuffix: "", schemeSuffix: "" },
};

const isVariant = (name: string): name is keyof typeof VARIANTS => Object.hasOwn(VARIANTS, name);

const variantName = process.env.APP_VARIANT || "development";
if (!isVariant(variantName)) {
  throw new Error(`APP_VARIANT must be one of ${Object.keys(VARIANTS).join(", ")}. Got "${variantName}".`);
}
const variant = VARIANTS[variantName];
const bundleIdentifier = `${BUNDLE_ID}${variant.idSuffix}`;

export default (): ExpoConfig => ({
  name: `${APP_NAME}${variant.nameSuffix}`,
  slug: APP_SLUG,
  version: "1.0.0",
  orientation: "default",
  icon: "./assets/images/icon.png",
  scheme: `${SCHEME}${variant.schemeSuffix}`,
  userInterfaceStyle: "automatic",
  ios: {
    icon: "./assets/expo.icon",
    bundleIdentifier,
    supportsTablet: true,
    infoPlist: {
      // Without this, App Store Connect asks an export-compliance question
      // before every TestFlight build can be distributed.
      ITSAppUsesNonExemptEncryption: false,
    },
    privacyManifests: {
      // React Native reads and writes UserDefaults, which Apple requires apps to declare.
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
      ],
    },
  },
  android: {
    package: bundleIdentifier,
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: "single",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    routerPlugin(),
    splashScreenPlugin({
      backgroundColor: "#208AEF",
      image: "./assets/images/splash-icon.png",
      imageWidth: 76,
    }),
    // The floating tools button sits on top of header toolbar buttons. The dev
    // menu still opens with a shake, Ctrl+D, or "m" in the Metro terminal.
    devClientPlugin({ toolsButton: false }),
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
