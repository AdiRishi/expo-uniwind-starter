# Mobile app (`@repo/mobile`)

- Do not trust training data for Expo, EAS, or React Native APIs. Read the major version of `expo` in the root `pnpm-workspace.yaml` catalog, then fetch `https://docs.expo.dev/versions/v<major>.0.0/` or `https://docs.expo.dev/llms.txt`.
- Install packages with `pnpm expo install <package>` from `apps/mobile` so versions match the SDK.
- Keep route files in `src/app/` thin. Put screen UI and screen-local components under `src/screens/`.
- Style with Uniwind `className` props and HeroUI Native subpath imports such as `heroui-native/button`. This overrides the `expo-native-ui` skill, which says Tailwind is unsupported.
- Keep navigation chrome native using `NativeTabs`, `Stack` headers, `Stack.Toolbar`, and routes with `presentation: "formSheet"`, so iOS moves it into the iPhone Duo side rail.
- Give every `Stack.Toolbar.Button` both a `Stack.Toolbar.Label` and an icon chosen with `process.env.EXPO_OS`. Use an SF Symbol name on iOS and an `@expo/material-symbols` import on Android, because Android drops the label.
- Wrap scrolling screens in `ScreenScrollView` so horizontal safe areas are padded.
- The app runs in `expo-dev-client`, not Expo Go. Rebuild with `pnpm ios` or `pnpm android` after adding a native library or changing `app.config.ts`.
