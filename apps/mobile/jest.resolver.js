// Jest has no native runtime, so Reanimated and Worklets must resolve to their
// web implementations. Their resolver runs on top of the React Native resolver
// that the jest-expo preset already uses.
//
// Reanimated's resolver decides by checking whether the importing directory's
// path contains "react-native-worklets" or "react-native-reanimated". In pnpm's
// store, every package that peers on them has those names in its directory, for
// example `.pnpm/expo-modules-core@58.1.0_react-native-worklets@0.13.0/...`, so
// the check sees only the path below the store directory.
const reanimatedResolver = require("react-native-reanimated/jest/resolver");
const reactNativeResolver = require(require("jest-expo/jest-preset").resolver);

module.exports = (request, options) =>
  reanimatedResolver(request, {
    ...options,
    basedir: options.basedir.replace(/\/\.pnpm\/[^/]+\//, "/.pnpm/"),
    defaultResolver: (path, nextOptions) =>
      reactNativeResolver(path, {
        ...nextOptions,
        basedir: options.basedir,
        defaultResolver: options.defaultResolver,
      }),
  });
