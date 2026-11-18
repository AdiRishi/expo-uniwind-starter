This is the Expo app (`@repo/mobile`).

## Expo has changed: do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in the root `pnpm-workspace.yaml` catalog.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt. It indexes all Expo docs and corrects common LLM misconceptions. Follow its links to the page you need.

## Dependencies

Add a package with `pnpm expo install <package>` from `apps/mobile`, which picks the version that matches the SDK. `pnpm dlx expo-doctor` diagnoses dependency and config problems. Prefer Expo modules over third-party libraries, and check your available skills before you add a dependency.

## Where code goes

- `src/app/` holds routes only. A route file renders one screen from `src/screens/<name>/` and handles route concerns such as params.
- A screen's folder holds the screen, the components only it uses, and its tests. UI that several screens share goes in `src/components/`.
- Tests render routes with `renderApp` from `src/test/render-app.tsx`, which runs the real API router in-process. `pressHeaderButton` from the same file presses a `Stack.Toolbar` button.
- Scrolling screens use `ScreenScrollView`, which pads content for the left and right safe areas.

## Styling

Style with Uniwind `className` props and HeroUI Native components imported by subpath, such as `heroui-native/button`. This overrides the `expo-native-ui` skill, which says Tailwind is unsupported. Theme tokens and the `md:` and `lg:` breakpoints live in `src/global.css`. Lay out from window width with those breakpoints.

## Navigation

Navigation chrome stays native: `NativeTabs` from `expo-router/native-tabs`, `Stack` headers, `Stack.Toolbar` actions, and routes with `presentation: "formSheet"` for sheets. iOS moves this chrome into the iPhone Duo side rail, which a JS tab bar, header, or sheet does not get. Give each `Stack.Toolbar.Button` a `Stack.Toolbar.Label` and an icon: an SF Symbol name on iOS and an `@expo/material-symbols` import on Android, chosen with `process.env.EXPO_OS`. Android drops the label and needs the icon.

## Native projects

- `expo prebuild` generates `ios/` and `android/`, and git ignores them. Configure native behavior in `app.config.ts` and config plugins.
- The app runs in a development build (`expo-dev-client`), not Expo Go. After you add a library with native code or change `app.config.ts`, rebuild with `pnpm ios` or `pnpm android`.
